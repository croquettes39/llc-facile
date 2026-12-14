// Vente payée en espèces (14 déc. 2026, demandé par Sandra : formulaire réservé à l'admin, onglet « Vente cash »).
// Accès : utilisateur Supabase Auth connecté ET dont l'e-mail figure dans llcfacile.admins (comme llcfacile-admin).
// POST JSON { action: "cash_creer", ... } -> crée le dossier comme une commande du site, marqué payé (ou acompte) en espèces, sans Stripe.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const ORIGINS = ["https://llcfacile.com", "https://www.llcfacile.com", "https://llc-facile.vercel.app"];
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });

function cors(origin: string | null) {
  const ok = origin && (ORIGINS.includes(origin) || /^https:\/\/llc-facile-[a-z0-9-]+\.vercel\.app$/.test(origin) || origin.startsWith("http://localhost"));
  return {
    "Access-Control-Allow-Origin": ok ? origin! : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Vary": "Origin",
  };
}
const s = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const SANS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const tirage = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => SANS[x % SANS.length]).join("");
const FORMULES = ["ultimate", "ultimate_launch", "premium", "ultimate_nm", "launch_nm", "premium_nm"];

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });

  const u = await fetch(`${URL_}/auth/v1/user`, { headers: { Authorization: req.headers.get("authorization") ?? "", apikey: ANON } });
  if (!u.ok) return json({ error: "non_connecte" }, 401);
  const email = String((await u.json()).email ?? "").toLowerCase();
  const [adm] = await sql`select email from llcfacile.admins where lower(email) = ${email}`;
  if (!adm) return json({ error: "acces_refuse" }, 403);

  let b: Record<string, any>;
  try { b = await req.json(); } catch { return json({ error: "format" }, 400); }
  if (b.action !== "cash_creer") return json({ error: "action" }, 400);

  const formule = s(b.formule, 20);
  if (!FORMULES.includes(formule)) return json({ error: "formule" }, 400);
  const prenom = s(b.prenom, 100), nom = s(b.nom, 100), tel = s(b.telephone, 40), soc = s(b.nom_societe_1, 120);
  if (!prenom || !nom || !tel || !soc) return json({ error: "champs" }, 400);
  const devise = ["EUR", "MAD", "CHF", "USD"].includes(s(b.devise, 3)) ? s(b.devise, 3) : "EUR";
  const total = Math.max(0, Math.round(Number(b.montant_total) || 0));
  const recu = Math.max(0, Math.round(Number(b.montant_recu) || 0));
  if (!total || !recu) return json({ error: "montant" }, 400);
  const jour = /^\d{4}-\d{2}-\d{2}$/.test(s(b.date_paiement, 10)) ? s(b.date_paiement, 10) : new Date().toISOString().slice(0, 10);
  const quand = new Date(`${jour}T12:00:00+01:00`);
  const complet = recu >= total;
  const apId = /^[0-9a-f-]{36}$/.test(s(b.apporteur_id, 40)) ? s(b.apporteur_id, 40) : null;
  const dn = s(b.date_naissance, 10);
  const par = s(b.recu_par, 80);
  const note = [`Paiement en espèces : ${recu} ${devise} reçus le ${jour.split("-").reverse().join("/")}${par ? ` par ${par}` : ""}${complet ? "" : ` (acompte, reste ${total - recu} ${devise})`}. Enregistré par ${email}.`,
    s(b.notes, 2000)].filter(Boolean).join("\n");
  const reference = "LLC-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + tirage(6);
  try {
    await sql`insert into llcfacile.commandes ${sql({
      reference, langue: ["fr", "ar", "en"].includes(s(b.langue, 2)) ? s(b.langue, 2) : "fr", formule, option_itin: !!b.option_itin, devise, montant_total: total,
      civilite: s(b.civilite, 20) || null, prenom, nom, date_naissance: /^\d{4}-\d{2}-\d{2}$/.test(dn) ? dn : null,
      nationalite: s(b.nationalite, 80) || null, pays_residence: s(b.pays_residence, 80) || "Maroc", email: s(b.email, 150).toLowerCase(), telephone: tel,
      adresse: s(b.adresse, 250) || null, code_postal: s(b.code_postal, 20) || null, ville: s(b.ville, 100),
      nom_societe_1: soc, nom_societe_2: s(b.nom_societe_2, 120) || null, nom_societe_3: s(b.nom_societe_3, 120) || null,
      suffixe: ["LLC", "L.L.C.", "Limited Liability Company"].includes(s(b.suffixe, 30)) ? s(b.suffixe, 30) : "LLC",
      activite: s(b.activite, 120), description_activite: s(b.description_activite, 1500) || null, associes: sql.json([]),
      accepte_cgv: !!b.accepte_cgv, demarrage_immediat: false, apporteur_id: apId, source: "cash",
      paiement_mode: complet ? "unique" : "deux_fois", statut: complet ? "payee" : "acompte",
      paye_le: complet ? quand : null, acompte_paye_le: complet ? null : quand, acompte_centimes: complet ? null : recu * 100,
      notes_internes: note, finalise_le: new Date(),
    })}`;
  } catch (e) { console.error(e); return json({ error: "base" }, 500); }
  // Commission de l'apporteur : créée quand la formule est payée en entier (comme pour Stripe ; le solde se marque ensuite dans le dossier)
  if (complet && apId) {
    const [ap] = await sql`select id, commissions, date_debut from llcfacile.apporteurs where id = ${apId}`;
    if (ap) await sql`insert into llcfacile.commissions (apporteur_id, reference, type, montant_dh, client_paye_le, echeance)
      values (${ap.id}, ${reference}, 'formule', ${Number(ap.commissions?.[formule] ?? 0)}, ${quand}, llcfacile.prochaine_echeance(${ap.date_debut}::date, ${quand}))
      on conflict (reference, type) do nothing`;
  }
  return json({ ok: true, reference, complet });
});
