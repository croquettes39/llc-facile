// Reçoit le formulaire de commande LLC Facile, enregistre la pièce d'identité
// dans le bucket privé `llcfacile-documents` et la commande dans `llcfacile.commandes`.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";

const ORIGINS = ["https://llcfacile.com", "https://www.llcfacile.com", "https://llc-facile.vercel.app"];
// [EUR, MAD, CHF] — MAD et CHF : montants indicatifs (le paiement Stripe se fait en euros)
// Basic (299 €) retirée le 4 déc. 2026 : plus proposée.
const PRIX = { ultimate: [499, 5390, 479], ultimate_launch: [699, 7590, 669], premium: [999, 10850, 959], ultimate_nm: [399, 4310, 385], launch_nm: [549, 5930, 525], premium_nm: [799, 8630, 765] } as const;
// Offre spéciale fin d'année (7 déc. 2026) : Ultimate au Nouveau-Mexique, jusqu'au 31/12/2026 inclus (heure du Maroc).
// 12 déc. 2026 : aussi Ultimate Launch (549 €) et Premium (799 €) au Nouveau-Mexique, paiement en une fois.
const FIN_NM = Date.parse("2027-01-01T00:00:00+01:00");
const FIN_PROMO: Record<string, number> = { ultimate_nm: FIN_NM, launch_nm: FIN_NM, premium_nm: FIN_NM };
const ITIN = [249, 2690, 239];
// Liens de paiement Stripe (Payment Links). Un secret STRIPE_LINK_<FORMULE>[_ITIN] peut les remplacer.
// L'option ITIN se paie avec un second lien, à part.
const LINKS: Record<string, string> = {
  STRIPE_LINK_PREMIUM: "https://buy.stripe.com/28E14p7IxeHaeiw0YW5J60D",
  STRIPE_LINK_ULTIMATE: "https://buy.stripe.com/5kQaEZ5ApdD66Q40YW5J60q",
  STRIPE_LINK_ULTIMATE_LAUNCH: "https://buy.stripe.com/9B6cN7e6VeHa0rG2305J60r",
  STRIPE_LINK_ITIN: "https://buy.stripe.com/00w00l1k96aEb6kazw5J60s",
  // Offre Nouveau-Mexique 399 € (lien donné par Angélica, remis à 399 € le 11 déc. 2026)
  STRIPE_LINK_ULTIMATE_NM: "https://buy.stripe.com/6oUaEZe6V7eI4HWazw5J60J",
  // Launch NM 549 € : lien donné par Sandra le 12 déc. 2026. Premium NM : 719 € en une fois (REMISE) ou 400 € + 399 € (ACOMPTE / solde).
  STRIPE_LINK_LAUNCH_NM: "https://buy.stripe.com/00weVfe6VbuYgqEgXU5J60K",
  // Sans lien, le client est invité à attendre le lien sur WhatsApp.
  // Paiement en 2 fois (5 déc. 2026) : acompte payé à la commande ; le solde est envoyé depuis l'admin.
  STRIPE_LINK_ULTIMATE_LAUNCH_ACOMPTE: "https://buy.stripe.com/14AcN78MB0Qk0rG4b85J60E",
  STRIPE_LINK_PREMIUM_ACOMPTE: "https://buy.stripe.com/dRmcN75Ap8iMeiwgXU5J60H",
  // -10 % en une fois (12 déc. 2026)
  STRIPE_LINK_ULTIMATE_LAUNCH_REMISE: "https://buy.stripe.com/3cIfZj6Et2YsgqE6jg5J60N",
  STRIPE_LINK_PREMIUM_REMISE: "https://buy.stripe.com/5kQ9AVd2R0Qk5M0bDA5J60O",
  STRIPE_LINK_PREMIUM_NM_REMISE: "https://buy.stripe.com/4gMaEZ6EtaqUeiwgXU5J60P",
  // Premium Nouveau-Mexique en 2 fois (12 déc. 2026) : 400 € puis 399 € (solde dans admin.js / llcfacile-suivi)
  STRIPE_LINK_PREMIUM_NM_ACOMPTE: "https://buy.stripe.com/00w6oJ5ApfLeeiwePM5J60M",
};
const DEUX_FOIS = ["ultimate_launch", "premium", "premium_nm"];
// -10 % si la formule est payée en une fois (12 déc. 2026, demandé par Sandra) ; lien Stripe STRIPE_LINK_<FORMULE>_REMISE
const REMISE: Record<string, readonly number[]> = { ultimate_launch: [629, 6830, 602], premium: [899, 9770, 863], premium_nm: [719, 7770, 689] };
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });

function cors(origin: string | null) {
  const ok = origin && (ORIGINS.includes(origin) || /^https:\/\/llc-facile-[a-z0-9-]+\.vercel\.app$/.test(origin));
  return {
    "Access-Control-Allow-Origin": ok ? origin! : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
  };
}
const txt = (v: FormDataEntryValue | null, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let f: FormData;
  try { f = await req.formData(); } catch { return json({ error: "format" }, 400); }
  if (txt(f.get("site_url"))) return json({ ok: true, reference: "OK" }); // pot de miel anti-robots

  const formule = txt(f.get("formule")) as keyof typeof PRIX;
  if (!(formule in PRIX)) return json({ error: "formule" }, 400);
  if (FIN_PROMO[formule] && Date.now() >= FIN_PROMO[formule]) return json({ error: "formule" }, 400);
  const dv = txt(f.get("devise"));
  const devise = dv === "MAD" || dv === "CHF" ? dv : "EUR";
  const itin = txt(f.get("option_itin")) === "1";
  const deuxFois = txt(f.get("paiement_mode")) === "deux_fois" && DEUX_FOIS.includes(formule);
  const i = devise === "MAD" ? 1 : devise === "CHF" ? 2 : 0;
  const montant = (!deuxFois && REMISE[formule] ? REMISE[formule][i] : PRIX[formule][i]) + (itin ? ITIN[i] : 0);

  const requis = ["prenom", "nom", "email", "telephone", "pays_residence", "adresse", "ville", "nom_societe_1", "activite"];
  const manquants = requis.filter((k) => !txt(f.get(k)));
  if (manquants.length) return json({ error: "champs", champs: manquants }, 400);
  const email = txt(f.get("email"), 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "email" }, 400);
  if (txt(f.get("accepte_cgv")) !== "1") return json({ error: "cgv" }, 400);

  let associes: unknown[] = [];
  try {
    const a = JSON.parse(txt(f.get("associes"), 4000) || "[]");
    if (Array.isArray(a)) associes = a.slice(0, 10).map((x) => ({
      nom: String(x?.nom ?? "").slice(0, 120), part: Number(x?.part) || 0,
    }));
  } catch { /* ignoré */ }

  const ref = "LLC-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" +
    crypto.randomUUID().slice(0, 6).toUpperCase();

  let piecePath: string | null = null;
  const piece = f.get("piece_identite");
  if (piece instanceof File && piece.size > 0) {
    if (!TYPES.includes(piece.type)) return json({ error: "fichier_type" }, 400);
    if (piece.size > 10 * 1024 * 1024) return json({ error: "fichier_taille" }, 400);
    piecePath = `${ref}/piece-identite.${EXT[piece.type]}`;
    const up = await fetch(`${Deno.env.get("SUPABASE_URL")}/storage/v1/object/llcfacile-documents/${piecePath}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        "Content-Type": piece.type,
        "x-upsert": "false",
      },
      body: piece.stream(),
      // @ts-ignore: duplex requis pour envoyer un flux
      duplex: "half",
    });
    if (!up.ok) return json({ error: "upload" }, 500);
  } else {
    return json({ error: "champs", champs: ["piece_identite"] }, 400);
  }

  // Code apporteur d'affaires (facultatif) : attribue le client à l'apporteur
  const codeAp = txt(f.get("code_apporteur"), 40).toUpperCase();
  let apporteurId: string | null = null;
  let noteAp: string | null = null;
  if (codeAp) {
    const [ap] = await sql`select id from llcfacile.apporteurs where upper(code) = ${codeAp} and actif`;
    if (ap) apporteurId = ap.id; else noteAp = `Code apporteur saisi inconnu : ${codeAp}`;
  }

  const dn = txt(f.get("date_naissance"), 10);
  try {
    await sql`insert into llcfacile.commandes ${sql({
      reference: ref, langue: txt(f.get("langue"), 2) || "fr", formule, option_itin: itin, devise, montant_total: montant,
      civilite: txt(f.get("civilite"), 20) || null, prenom: txt(f.get("prenom"), 100), nom: txt(f.get("nom"), 100),
      date_naissance: /^\d{4}-\d{2}-\d{2}$/.test(dn) ? dn : null, nationalite: txt(f.get("nationalite"), 80) || null,
      pays_residence: txt(f.get("pays_residence"), 80), email, telephone: txt(f.get("telephone"), 40),
      adresse: txt(f.get("adresse"), 250), code_postal: txt(f.get("code_postal"), 20) || null, ville: txt(f.get("ville"), 100),
      nom_societe_1: txt(f.get("nom_societe_1"), 120), nom_societe_2: txt(f.get("nom_societe_2"), 120) || null,
      nom_societe_3: txt(f.get("nom_societe_3"), 120) || null, suffixe: txt(f.get("suffixe"), 10) || "LLC",
      activite: txt(f.get("activite"), 120), description_activite: txt(f.get("description_activite"), 1500) || null,
      site_web: txt(f.get("site_web"), 200) || null, associes: sql.json(associes),
      piece_identite_path: piecePath, accepte_cgv: true, demarrage_immediat: txt(f.get("demarrage_immediat")) === "1",
      message: txt(f.get("message"), 2000) || null,
      apporteur_id: apporteurId, source: apporteurId ? "site_code" : "site", paiement_mode: deuxFois ? "deux_fois" : "unique", notes_internes: noteAp, finalise_le: new Date(),
      ip: req.headers.get("x-forwarded-for")?.split(",")[0] ?? null, user_agent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
    })}`;
  } catch (e) {
    console.error(e);
    return json({ error: "base" }, 500);
  }

  // Liens de paiement Stripe : la formule, puis l'option ITIN à part si elle est cochée.
  // Les liens encaissent en euros (le prix en dirhams est indicatif, cf. CGV).
  const lienDe = (cle: string) => {
    const l = Deno.env.get(cle) ?? LINKS[cle] ?? null;
    return l ? `${l}${l.includes("?") ? "&" : "?"}client_reference_id=${ref}&prefilled_email=${encodeURIComponent(email)}` : null;
  };
  const paiement = lienDe(`STRIPE_LINK_${formule.toUpperCase()}${deuxFois ? "_ACOMPTE" : REMISE[formule] ? "_REMISE" : ""}`);
  const paiement_itin = itin ? lienDe("STRIPE_LINK_ITIN") : null;

  return json({ ok: true, reference: ref, montant, devise, paiement, paiement_itin, paiement_mode: deuxFois ? "deux_fois" : "unique" });
});
