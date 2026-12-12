// Suivi de dossier côté client (llcfacile.com/suivi?r=<référence>&t=<jeton_client>).
// Lecture seule, sans mot de passe : le lien personnel (jeton secret) est envoyé dans l'e-mail de bienvenue
// et peut être copié depuis l'admin. Renvoie l'avancement (étapes cochées dans l'admin), les paiements,
// et des liens temporaires vers les livrables déposés dans <ref>/livrables/.
// verify_jwt = false (authentification par jeton).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "llcfacile-documents";
const ORIGINS = ["https://llcfacile.com", "https://www.llcfacile.com", "https://llc-facile.vercel.app"];
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
// Liens du solde (paiement en 2 fois) : affichés seulement quand Angélica a envoyé le lien depuis l'admin
const SOLDE: Record<string, [string, number]> = {
  ultimate_launch: ["https://buy.stripe.com/9B6fZj2odbuY8YccHE5J60G", 349],
  premium: ["https://buy.stripe.com/eVqfZj5Apcz26Q48ro5J60I", 499],
  premium_nm: ["https://buy.stripe.com/3cI8wRfaZ6aE6Q4gXU5J60L", 399],
};

function cors(origin: string | null) {
  const ok = origin && (ORIGINS.includes(origin) || /^https:\/\/llc-facile-[a-z0-9-]+\.vercel\.app$/.test(origin) || origin.startsWith("http://localhost"));
  return {
    "Access-Control-Allow-Origin": ok ? origin! : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Vary": "Origin",
  };
}
const egal = (a: string, b: string) => a.length === b.length && [...a].every((c, i) => c === b[i]);
const store = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_}/storage/v1/${path}`, { ...init, headers: { Authorization: `Bearer ${SRV}`, apikey: SRV, "content-type": "application/json", ...(init.headers ?? {}) } });

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...h, "content-type": "application/json", "cache-control": "no-store" } });
  if (req.method !== "POST") return json({ error: "méthode" }, 405);

  let b: any = {};
  try { b = await req.json(); } catch { return json({ error: "json" }, 400); }
  const ref = typeof b.r === "string" ? b.r.trim() : "";
  const t = typeof b.t === "string" ? b.t.trim() : "";
  if (!/^LLC-\d{6}-[A-Z0-9]{6}$/.test(ref) || t.length < 16 || t.length > 80) return json({ error: "lien" }, 404);

  const [c] = await sql`select * from llcfacile.commandes where reference = ${ref}`;
  if (!c || !c.jeton_client || !egal(c.jeton_client, t)) {
    await new Promise((r) => setTimeout(r, 400));
    return json({ error: "lien" }, 404);
  }

  const etapes = await sql`select cle, fait_le from llcfacile.etapes where reference = ${ref} and fait`;
  const faites: Record<string, string | null> = {};
  for (const e of etapes) faites[e.cle] = e.fait_le;

  // Livrables : liens valables 1 heure
  const docs: { nom: string; url: string }[] = [];
  try {
    const l = await store(`object/list/${BUCKET}`, { method: "POST", body: JSON.stringify({ prefix: `${ref}/livrables/`, limit: 100, sortBy: { column: "created_at", order: "asc" } }) });
    const liste = l.ok ? await l.json() : [];
    for (const f of liste.filter((f: any) => f.id)) {
      const r = await store(`object/sign/${BUCKET}/${ref}/livrables/${encodeURIComponent(f.name)}`, { method: "POST", body: JSON.stringify({ expiresIn: 3600 }) });
      if (r.ok) docs.push({ nom: f.name, url: `${URL_}/storage/v1${(await r.json()).signedURL}` });
    }
  } catch (e) { console.error("livrables", e); }

  const deuxFois = c.paiement_mode === "deux_fois" || !!c.acompte_paye_le;
  const s = SOLDE[c.formule];
  const soldeLien = deuxFois && s && c.solde_lien_envoye_le && !c.solde_paye_le && c.statut !== "annulee"
    ? `${s[0]}?client_reference_id=${encodeURIComponent(ref)}&prefilled_email=${encodeURIComponent(c.email ?? "")}` : null;

  await sql`update llcfacile.commandes set suivi_vu_le = now() where reference = ${ref}`.catch(() => {});

  return json({
    ok: true,
    reference: ref,
    prenom: c.prenom,
    langue: c.langue,
    formule: c.formule,
    option_itin: !!c.option_itin,
    statut: c.statut,
    societe: [c.nom_retenu || c.nom_societe_1, c.suffixe].filter(Boolean).join(" "),
    nom_valide: !!c.nom_retenu,
    date_creation: c.date_creation_llc,
    ein: c.ein ?? null,
    cree_le: c.created_at,
    paiement: {
      paye: !!c.paye_le,
      deux_fois: deuxFois,
      acompte_paye: !!c.acompte_paye_le,
      solde_paye: !!c.solde_paye_le,
      solde_montant: s ? s[1] : null,
      solde_lien: soldeLien,
      itin_paye: !!c.itin_paye_le,
    },
    etapes: faites,
    documents: docs,
  });
});
