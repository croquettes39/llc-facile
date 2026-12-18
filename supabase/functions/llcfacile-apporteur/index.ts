// Espace apporteur d'affaires + page client « finaliser » de LLC Facile.
//
// Apporteur (en-tête x-jeton après connexion) :
//   connexion {code, mdp} · deconnexion · tableau · inscrire {client…} · renvoyer {reference}
// Client (lien reçu par e-mail / WhatsApp, sans compte) :
//   dossier_client {r, t} · finaliser (multipart : r, t, adresse…, accepte_cgv, piece_identite facultative)
//
// Tables : llcfacile.apporteurs, apporteur_sessions, commissions, commandes (schéma llcfacile uniquement).
// Secrets : SMTP_PASS (+ SMTP_HOST, SMTP_PORT, SMTP_USER, NOTIFY_EMAIL facultatifs), STRIPE_LINK_* facultatifs.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";
import nodemailer from "npm:nodemailer@6.9.16";

const SITE = "https://llcfacile.com";
const ORIGINS = ["https://llcfacile.com", "https://www.llcfacile.com", "https://llc-facile.vercel.app"];
// [EUR, MAD, CHF] — mêmes montants que llcfacile-commande (Stripe encaisse en euros)
// basic = ancienne formule Basic (retirée le 4 déc. 2026) : gardée pour les anciens dossiers, plus proposée (OFFRES).
const PRIX = { basic: [299, 3290, 289], ultimate: [499, 5390, 479], ultimate_launch: [699, 7590, 669], premium: [999, 10850, 959] } as const;
const OFFRES = ["ultimate", "ultimate_launch", "premium"];
// -10 % si payé en une fois (12 déc. 2026) : lien STRIPE_LINK_<FORMULE>_REMISE ; montant affiché = prix remisé
const REMISE: Record<string, readonly number[]> = { ultimate_launch: [629, 6830, 602], premium: [899, 9770, 863] };
const ITIN = [249, 2690, 239];
const NOMS: Record<string, string> = { basic: "Basic", ultimate: "Ultimate", ultimate_launch: "Ultimate Launch", premium: "Premium" };
const LINKS: Record<string, string> = {
  STRIPE_LINK_BASIC: "https://buy.stripe.com/7sY6oJ2od9mQ8Yc4b85J60p",
  STRIPE_LINK_ULTIMATE: "https://buy.stripe.com/5kQaEZ5ApdD66Q40YW5J60q",
  STRIPE_LINK_ULTIMATE_LAUNCH: "https://buy.stripe.com/9B6cN7e6VeHa0rG2305J60r",
  STRIPE_LINK_PREMIUM: "https://buy.stripe.com/28E14p7IxeHaeiw0YW5J60D",
  STRIPE_LINK_ITIN: "https://buy.stripe.com/00w00l1k96aEb6kazw5J60s",
  STRIPE_LINK_ULTIMATE_LAUNCH_ACOMPTE: "https://buy.stripe.com/14AcN78MB0Qk0rG4b85J60E",
  STRIPE_LINK_PREMIUM_ACOMPTE: "https://buy.stripe.com/dRmcN75Ap8iMeiwgXU5J60H",
  // -10 % en une fois (12 déc. 2026)
  STRIPE_LINK_ULTIMATE_LAUNCH_REMISE: "https://buy.stripe.com/3cIfZj6Et2YsgqE6jg5J60N",
  STRIPE_LINK_PREMIUM_REMISE: "https://buy.stripe.com/5kQ9AVd2R0Qk5M0bDA5J60O",
};
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };
const BUCKET = "llcfacile-documents";
const FROM = Deno.env.get("SMTP_USER") ?? "contact@llcfacile.com";
const NOTIFY = Deno.env.get("NOTIFY_EMAIL") ?? "contact@llcfacile.com";
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });

function cors(origin: string | null) {
  const ok = origin && (ORIGINS.includes(origin) || /^https:\/\/llc-facile-[a-z0-9-]+\.vercel\.app$/.test(origin) || origin.startsWith("http://localhost"));
  return {
    "Access-Control-Allow-Origin": ok ? origin! : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, x-jeton, apikey, authorization, x-client-info",
    "Vary": "Origin",
  };
}
const s = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const esc = (v: string) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const b64url = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const alea = (n: number) => b64url(crypto.getRandomValues(new Uint8Array(n)));
async function sha256(t: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function hashMdp(mdp: string, sel: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(mdp), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(sel), iterations: 100000 }, key, 256);
  return b64url(new Uint8Array(bits));
}
const egal = (a: string, b: string) => a.length === b.length && [...a].every((c, i) => c === b[i]);

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;
function mailer() {
  const pass = Deno.env.get("SMTP_PASS");
  if (!pass) return null;
  transport ??= nodemailer.createTransport({
    host: Deno.env.get("SMTP_HOST") ?? "mail.llcfacile.com",
    port: Number(Deno.env.get("SMTP_PORT") ?? 465), secure: true, auth: { user: FROM, pass },
  });
  return transport;
}

function lienPaiement(cle: string, ref: string, email: string) {
  const l = Deno.env.get(cle) ?? LINKS[cle] ?? null;
  return l ? `${l}${l.includes("?") ? "&" : "?"}client_reference_id=${ref}&prefilled_email=${encodeURIComponent(email)}` : null;
}
const PAGE_FIN: Record<string, string> = { fr: "/finaliser", ar: "/ar/finaliser", en: "/en/finalize" };
const lienFinaliser = (ref: string, jeton: string, langue = "fr") => `${SITE}${PAGE_FIN[langue] ?? PAGE_FIN.fr}?r=${ref}&t=${jeton}`;
const montantTxt = (c: any) => {
  const p = REMISE[c.formule] ?? PRIX[c.formule as keyof typeof PRIX];
  const eur = p[0] + (c.option_itin ? ITIN[0] : 0);
  const mad = p[1] + (c.option_itin ? ITIN[1] : 0);
  return { eur, mad, txt: c.langue === "ar" ? `${mad.toLocaleString("fr-FR")} DH (${eur} €)` : `${eur} €` };
};

// ---------------------------------------------------------------- e-mail au client
function mailClient(c: any, apporteur: { prenom: string }, lien: string) {
  const m = montantTxt(c);
  const pr = esc(c.prenom), ap = esc(apporteur.prenom), f = esc(NOMS[c.formule] + (c.option_itin ? " + ITIN" : ""));
  const L = c.langue === "en" ? {
    dir: "ltr", subject: `Your LLC file ${c.reference} – confirm and pay`,
    hello: `Hello ${pr},`, intro: `Following your call with ${ap}, your LLC Facile advisor, we have opened your file. Click the button below to check your details, add your passport and pay securely by card. We start as soon as the payment is received.`,
    rows: [["File number", c.reference], ["Package", f], ["Amount", m.txt]], btn: "Check my file and pay", sign: "The LLC Facile team",
    note: "This link is personal: do not share it. Questions? Reply to this e-mail or write to us on WhatsApp.",
  } : c.langue === "ar" ? {
    dir: "rtl", subject: `الملف ديال LLC ديالك ${c.reference} – أكد وخلص`,
    hello: `السلام ${pr}،`, intro: `من بعد المكالمة مع ${ap}، المستشار ديال LLC Facile، حلّينا ليك الملف ديالك. ورك على الزر باش تراجع المعلومات، تزيد الباسبور وتخلص بالكارط بأمان. كنبداو الخدمة غير يوصل الخلاص.`,
    rows: [["رقم الملف", c.reference], ["العرض", f], ["المبلغ", m.txt]], btn: "نراجع الملف ونخلص", sign: "فريق LLC Facile",
    note: "هاد الرابط شخصي: ما تعطيه لحتى واحد. عندك سؤال؟ جاوب على هاد الإيميل ولا كتب لينا فالواتساب.",
  } : {
    dir: "ltr", subject: `Votre dossier LLC ${c.reference} – confirmez et payez`,
    hello: `Bonjour ${pr},`, intro: `Suite à votre échange avec ${ap}, conseiller LLC Facile, nous avons ouvert votre dossier. Cliquez sur le bouton ci-dessous pour vérifier vos informations, ajouter votre passeport et payer par carte en toute sécurité. Nous commençons dès réception du paiement.`,
    rows: [["Numéro de dossier", c.reference], ["Formule", f], ["Montant", m.txt]], btn: "Vérifier mon dossier et payer", sign: "L'équipe LLC Facile",
    note: "Ce lien est personnel : ne le partagez pas. Une question ? Répondez à cet e-mail ou écrivez-nous sur WhatsApp.",
  };
  const rows = L.rows.map(([k, v]) => `<tr><td style="padding:10px 14px;color:#3B4656;font-size:14px;border-bottom:1px solid #E2DED6">${k}</td><td style="padding:10px 14px;font-weight:700;font-size:14px;border-bottom:1px solid #E2DED6;direction:ltr;unicode-bidi:isolate">${v}</td></tr>`).join("");
  const html = `<!doctype html><html dir="${L.dir}"><body style="margin:0;background:#F4F2EE;font-family:Arial,Helvetica,sans-serif;color:#0E1B2C">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F2EE;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#0B1A33;padding:22px 28px;border-bottom:4px solid #D4A63A"><span style="font-size:24px;font-weight:800;font-style:italic;color:#D4A63A">LLC</span><span style="font-size:24px;font-weight:800;font-style:italic;color:#ffffff">Facile</span><span style="font-size:16px;font-style:italic;color:#B8C2D1">.com</span></td></tr>
<tr><td style="padding:28px">
<p style="font-size:16px;margin:0 0 14px">${L.hello}</p>
<p style="font-size:15px;line-height:1.6;margin:0 0 20px">${L.intro}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E2DED6;border-radius:10px;border-collapse:separate;margin:0 0 24px">${rows}</table>
<p style="text-align:center;margin:0 0 24px"><a href="${lien}" style="display:inline-block;background:#D4A63A;color:#0B1A33;font-weight:700;font-size:16px;text-decoration:none;padding:15px 28px;border-radius:10px">${L.btn}</a></p>
<p style="font-size:13px;color:#3B4656;line-height:1.5;margin:0 0 20px">${L.note}</p>
<p style="font-size:14px;margin:0 0 4px">${L.sign}</p>
<p style="font-size:13px;color:#3B4656;margin:0;direction:ltr">WhatsApp +212 6 63 28 51 19 · +33 7 80 80 31 30 · contact@llcfacile.com</p>
</td></tr>
<tr><td style="background:#F4F2EE;padding:16px 28px;font-size:11px;color:#4A5565;line-height:1.5">LLC Facile, marque de Sovereignlife immo SARL (RC 722751, Casablanca). Service d'accompagnement administratif, sans conseil juridique ni fiscal. llcfacile.com</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: L.subject, html };
}

// Message WhatsApp prêt à envoyer par l'apporteur
function texteWa(c: any, apPrenom: string, lien: string) {
  const m = montantTxt(c);
  if (c.langue === "ar") return `السلام ${c.prenom}، معاك ${apPrenom} من LLC Facile 👋\nهاهو الرابط ديال الملف ديالك (${c.reference}) – ${NOMS[c.formule]}${c.option_itin ? " + ITIN" : ""}، ${m.txt}:\n${lien}\nراجع المعلومات، زيد الباسبور وخلص بالكارط. غير يوصل الخلاص كنبداو. صيفطنا ليك نفس الرابط فالإيميل.`;
  if (c.langue === "en") return `Hello ${c.prenom}, it's ${apPrenom} from LLC Facile 👋\nHere is the link to your file (${c.reference}) – ${NOMS[c.formule]}${c.option_itin ? " + ITIN" : ""}, ${m.txt}:\n${lien}\nCheck your details, add your passport and pay by card. We start as soon as the payment arrives. You also received this link by e-mail.`;
  return `Bonjour ${c.prenom}, c'est ${apPrenom} de LLC Facile 👋\nVoici le lien de votre dossier (${c.reference}) – formule ${NOMS[c.formule]}${c.option_itin ? " + ITIN" : ""}, ${m.txt} :\n${lien}\nVérifiez vos informations, ajoutez votre passeport et payez par carte. Nous démarrons dès réception du paiement. Vous avez aussi reçu ce lien par e-mail.`;
}

async function envoyerClient(c: any, ap: { prenom: string }) {
  const m = mailer();
  if (!m) return false;
  const { subject, html } = mailClient(c, ap, lienFinaliser(c.reference, c.jeton_client, c.langue));
  try {
    await m.sendMail({ from: `"LLC Facile" <${FROM}>`, to: c.email, replyTo: FROM, subject, html });
    return true;
  } catch (e) { console.error("e-mail client", e); return false; }
}

// ---------------------------------------------------------------- serveur
Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  // Page client « finaliser » : envoi multipart (avec la pièce d'identité)
  if ((req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
    let f: FormData;
    try { f = await req.formData(); } catch { return json({ error: "format" }, 400); }
    return finaliser(f, json);
  }

  let b: Record<string, any>;
  try { b = await req.json(); } catch { return json({ error: "format" }, 400); }

  // ------------------------------------------------ côté client (sans compte)
  if (b.action === "dossier_client") {
    const c = await clientParJeton(s(b.r, 40), s(b.t, 80));
    if (!c) return json({ error: "lien" }, 404);
    const [ap] = c.apporteur_id ? await sql`select prenom from llcfacile.apporteurs where id = ${c.apporteur_id}` : [null];
    const m = montantTxt(c);
    return json({
      ok: true, reference: c.reference, langue: c.langue, prenom: c.prenom, nom: c.nom, email: c.email, telephone: c.telephone,
      formule: c.formule, option_itin: c.option_itin, montant_eur: m.eur, montant_mad: m.mad,
      pays_residence: c.pays_residence, ville: c.ville, adresse: c.adresse, code_postal: c.code_postal,
      date_naissance: c.date_naissance, nationalite: c.nationalite,
      nom_societe_1: c.nom_societe_1, suffixe: c.suffixe, activite: c.activite,
      piece_ok: !!c.piece_identite_path, finalise: !!c.finalise_le, paye: !!c.paye_le, itin_paye: !!c.itin_paye_le,
      annulee: c.statut === "annulee", conseiller: ap?.prenom ?? null,
      paiement: c.finalise_le && !c.paye_le && !c.acompte_paye_le ? lienPaiement(`STRIPE_LINK_${c.formule.toUpperCase()}${REMISE[c.formule] ? "_REMISE" : ""}`, c.reference, c.email) : null,
      paiement_itin: c.finalise_le && c.option_itin && !c.itin_paye_le ? lienPaiement("STRIPE_LINK_ITIN", c.reference, c.email) : null,
      paiement_acompte: c.finalise_le && !c.paye_le && !c.acompte_paye_le && ["ultimate_launch", "premium"].includes(c.formule) ? lienPaiement(`STRIPE_LINK_${c.formule.toUpperCase()}_ACOMPTE`, c.reference, c.email) : null,
      acompte_paye: !!c.acompte_paye_le,
    });
  }

  // ------------------------------------------------ connexion apporteur
  if (b.action === "connexion") {
    const code = s(b.code, 40).toUpperCase();
    const mdp = s(b.mdp, 100);
    const [a] = await sql`select * from llcfacile.apporteurs where upper(code) = ${code}`;
    if (!a || !a.mdp_hash) { await new Promise((r) => setTimeout(r, 600)); return json({ error: "identifiants" }, 401); }
    if (!a.actif) return json({ error: "inactif" }, 403);
    if (a.bloque_jusqua && new Date(a.bloque_jusqua) > new Date()) return json({ error: "bloque" }, 429);
    if (!egal(await hashMdp(mdp, a.mdp_sel), a.mdp_hash)) {
      // 5 erreurs de suite -> blocage 15 minutes
      await sql`update llcfacile.apporteurs set echecs = case when echecs + 1 >= 5 then 0 else echecs + 1 end,
        bloque_jusqua = case when echecs + 1 >= 5 then now() + interval '15 minutes' else bloque_jusqua end where id = ${a.id}`;
      return json({ error: "identifiants" }, 401);
    }
    const jeton = alea(32);
    await sql`insert into llcfacile.apporteur_sessions (jeton_hash, apporteur_id) values (${await sha256(jeton)}, ${a.id})`;
    await sql`update llcfacile.apporteurs set echecs = 0, bloque_jusqua = null, derniere_connexion = now() where id = ${a.id}`;
    await sql`delete from llcfacile.apporteur_sessions where expire_le < now()`;
    return json({ ok: true, jeton, prenom: a.prenom });
  }

  // ------------------------------------------------ actions apporteur connecté
  const jeton = req.headers.get("x-jeton") ?? "";
  const [a] = jeton ? await sql`
    select a.* from llcfacile.apporteur_sessions se join llcfacile.apporteurs a on a.id = se.apporteur_id
    where se.jeton_hash = ${await sha256(jeton)} and se.expire_le > now()` : [];
  if (!a) return json({ error: "non_connecte" }, 401);
  if (!a.actif) return json({ error: "inactif" }, 403);
  // Partenaire « cabinet » (8 déc. 2026) : un compte parent (connexion) + un code par cabinet (cabinet_parent = parent).
  // Le parent voit les clients et commissions de tous ses cabinets, avec le résultat cabinet par cabinet.
  // Centre d'appel (groupe = 'centre') : chaque téléphoniste a sa propre connexion ; le responsable voit et gère tout.
  const kids = await sql`select id, code, prenom, nom, libelle, adresse, code_postal, ville, pays, telephone, commissions, actif,
      derniere_connexion, (mdp_hash is not null) as acces
    from llcfacile.apporteurs where cabinet_parent = ${a.id} order by code`;
  const ids: string[] = [a.id, ...kids.map((k: any) => k.id)];
  const lib = (id: string) => (kids.find((k: any) => k.id === id) as any)?.libelle ?? null;
  // Manager (groupe = 'manager', 18 déc. 2026, ex. Mehdi) : ses partenaires (ex. Abdellah) ont leur propre connexion et leurs
  // propres commissions ; le manager voit leurs clients et touche sa part (lignes de type 'manager', créées par le trigger
  // llcfacile.commission_manager). Ses gains = seulement ses lignes à lui.
  const mgr = a.groupe === "manager";
  const comIds: string[] = mgr ? [a.id] : ids;

  switch (b.action) {
    case "deconnexion":
      await sql`delete from llcfacile.apporteur_sessions where jeton_hash = ${await sha256(jeton)}`;
      return json({ ok: true });

    case "tableau": {
      const clients = await sql`
        select reference, created_at, prenom, nom, telephone, email, formule, option_itin, statut, source, apporteur_id,
               finalise_le, paye_le, itin_paye_le, nom_societe_1, nom_retenu, date_creation_llc, jeton_client, langue
        from llcfacile.commandes where apporteur_id = any(${sql.array(ids)}::uuid[]) order by created_at desc limit 500`;
      const commissions = await sql`
        select co.id, co.reference, co.type, co.montant_dh, co.statut, co.client_paye_le, co.echeance, co.payee_le, co.note,
               c.prenom, c.nom, c.formule, co.apporteur_id, c.apporteur_id as client_ap
        from llcfacile.commissions co join llcfacile.commandes c on c.reference = co.reference
        where co.apporteur_id = any(${sql.array(comIds)}::uuid[]) order by co.created_at desc`;
      const comKids = mgr && kids.length ? await sql`select apporteur_id, reference, montant_dh, statut from llcfacile.commissions
        where type <> 'manager' and apporteur_id = any(${sql.array(kids.map((k: any) => k.id))}::uuid[])` : [];
      const dates = await sql`select (${a.date_debut}::date + 15 * n)::date as d from generate_series(1, 400) n
        where ${a.date_debut}::date + 15 * n >= (now() at time zone 'Africa/Casablanca')::date limit 3`;
      // Documents de l'apporteur déposés par l'admin : apporteurs/<id>/
      let documents: unknown[] = [];
      const l = await fetch(`${URL_}/storage/v1/object/list/${BUCKET}`, {
        method: "POST", headers: { Authorization: `Bearer ${SRV}`, apikey: SRV, "content-type": "application/json" },
        body: JSON.stringify({ prefix: `apporteurs/${a.id}/`, limit: 100, sortBy: { column: "created_at", order: "desc" } }),
      });
      if (l.ok) {
        const files = (await l.json()).filter((x: any) => x.id);
        documents = await Promise.all(files.map(async (x: any) => {
          const r = await fetch(`${URL_}/storage/v1/object/sign/${BUCKET}/apporteurs/${a.id}/${x.name}`, {
            method: "POST", headers: { Authorization: `Bearer ${SRV}`, apikey: SRV, "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }),
          });
          const d = r.ok ? await r.json() : null;
          return { nom: x.name, date: x.created_at, url: d ? `${URL_}/storage/v1${d.signedURL}` : null };
        }));
      }
      // Partenaire d'un manager (ex. Abdellah) : compteur des cadeaux (5 clients Launch/Premium = Ultimate offerte, 10 = Premium offerte)
      const [par] = a.cabinet_parent ? await sql`select groupe from llcfacile.apporteurs where id = ${a.cabinet_parent}` : [null];
      const partenaireDeManager = par?.groupe === "manager";
      const partenaires = mgr ? kids.map((k: any) => {
        const cl = clients.filter((c: any) => c.apporteur_id === k.id);
        const ck = comKids.filter((c: any) => c.apporteur_id === k.id);
        const refs = new Set(cl.map((c: any) => c.reference));
        const moi = commissions.filter((c: any) => c.type === "manager" && refs.has(c.reference));
        const tot = (l: any[], st: string) => l.filter((c: any) => c.statut === st).reduce((t: number, c: any) => t + c.montant_dh, 0);
        return {
          code: k.code, libelle: k.libelle || `${k.prenom} ${k.nom}`, actif: k.actif, derniere_connexion: k.derniere_connexion,
          bareme: k.commissions, clients: cl.length, payes: cl.filter((c: any) => c.paye_le && c.statut !== "annulee").length,
          lui_a_venir: tot(ck, "due"), lui_paye: tot(ck, "payee"), moi_a_venir: tot(moi, "due"), moi_paye: tot(moi, "payee"),
        };
      }) : [];
      const cabinets = mgr ? [] : kids.map((k: any) => {
        const cl = clients.filter((c: any) => c.apporteur_id === k.id);
        const co = commissions.filter((c: any) => c.apporteur_id === k.id);
        return {
          code: k.code, libelle: k.libelle, adresse: [k.adresse, [k.code_postal, k.ville].filter(Boolean).join(" "), k.pays].filter(Boolean).join(", "),
          telephone: k.telephone, commissions: k.commissions, prenom: k.prenom, actif: k.actif, acces: k.acces, derniere_connexion: k.derniere_connexion,
          clients: cl.length, payes: cl.filter((c: any) => c.paye_le && c.statut !== "annulee").length,
          a_venir: co.filter((c: any) => c.statut === "due").reduce((t: number, c: any) => t + c.montant_dh, 0),
          paye: co.filter((c: any) => c.statut === "payee").reduce((t: number, c: any) => t + c.montant_dh, 0),
        };
      });
      return json({
        ok: true,
        apporteur: { prenom: a.prenom, nom: a.nom, code: a.code, date_debut: a.date_debut, ref_contrat: a.ref_contrat, commissions: a.commissions, libelle: a.libelle, groupe: a.groupe, cadeaux: partenaireDeManager },
        clients: clients.map((c: any) => ({ ...c, cabinet: lib(c.apporteur_id), apporteur_id: undefined, lien: lienFinaliser(c.reference, c.jeton_client, c.langue), jeton_client: undefined })),
        commissions: commissions.map((c: any) => ({ ...c, cabinet: lib(mgr ? c.client_ap : c.apporteur_id), apporteur_id: undefined, client_ap: undefined })),
        cabinets, partenaires, prochaines_dates: dates.map((x: any) => x.d), documents,
      });
    }

    case "inscrire": {
      const c = b.client ?? {};
      // Compte cabinet : le client est rattaché au cabinet choisi (Tanger, Paris, Casablanca…)
      let cible: any = a;
      if (mgr && s(c.cabinet, 40)) {
        const k = kids.find((k: any) => k.actif && String(k.code).toUpperCase() === s(c.cabinet, 40).toUpperCase());
        if (k) cible = { ...a, id: k.id, code: k.code, prenom: k.prenom || a.prenom, nom: k.nom || a.nom };
      } else if (kids.length && !mgr) {
        const k = kids.find((k: any) => k.actif && String(k.code).toUpperCase() === s(c.cabinet, 40).toUpperCase());
        if (!k) return json({ error: "cabinet" }, 400);
        cible = { ...a, id: k.id, code: k.code, prenom: k.prenom || a.prenom, nom: k.nom || a.nom };
      }
      const formule = s(c.formule) as keyof typeof PRIX;
      if (!OFFRES.includes(formule)) return json({ error: "formule" }, 400);
      const requis = ["prenom", "nom", "email", "telephone", "pays_residence", "ville", "nom_societe_1", "activite"];
      const manquants = requis.filter((k) => !s(c[k]));
      if (manquants.length) return json({ error: "champs", champs: manquants }, 400);
      const email = s(c.email, 200).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "email" }, 400);
      if (c.accord !== true) return json({ error: "accord" }, 400);
      const langue = ["fr", "ar", "en"].includes(s(c.langue, 2)) ? s(c.langue, 2) : "fr";
      const itin = c.option_itin === true;
      const devise = langue === "ar" ? "MAD" : "EUR";
      const i = devise === "MAD" ? 1 : 0;
      const ref = "LLC-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + crypto.randomUUID().slice(0, 6).toUpperCase();
      const jc = alea(18);
      const row = {
        reference: ref, langue, formule, option_itin: itin, devise, montant_total: PRIX[formule][i] + (itin ? ITIN[i] : 0),
        civilite: s(c.civilite, 20) || null, prenom: s(c.prenom, 100), nom: s(c.nom, 100),
        pays_residence: s(c.pays_residence, 80), email, telephone: s(c.telephone, 40),
        adresse: s(c.adresse, 250) || null, code_postal: s(c.code_postal, 20) || null, ville: s(c.ville, 100),
        nom_societe_1: s(c.nom_societe_1, 120), nom_societe_2: s(c.nom_societe_2, 120) || null, nom_societe_3: s(c.nom_societe_3, 120) || null,
        suffixe: ["LLC", "L.L.C.", "Limited Liability Company"].includes(s(c.suffixe)) ? s(c.suffixe) : "LLC",
        activite: s(c.activite, 120), description_activite: s(c.description_activite, 1500) || null, site_web: s(c.site_web, 200) || null,
        associes: sql.json([]), accepte_cgv: false, demarrage_immediat: false,
        message: s(c.note, 2000) ? `Note de l'apporteur ${cible.code} : ${s(c.note, 2000)}` : null,
        apporteur_id: cible.id, source: "apporteur", jeton_client: jc,
        ip: req.headers.get("x-forwarded-for")?.split(",")[0] ?? null, user_agent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
      };
      try { await sql`insert into llcfacile.commandes ${sql(row)}`; } catch (e) { console.error(e); return json({ error: "base" }, 500); }
      const cmd = { ...row };
      const mail = c.envoyer_email === false ? false : await envoyerClient(cmd, cible);
      const lien = lienFinaliser(ref, jc, langue);
      const m = mailer();
      if (m) m.sendMail({
        from: `"LLC Facile – site" <${FROM}>`, to: NOTIFY,
        subject: `🤝 Nouveau client apporté ${ref} – ${cible.prenom} ${cible.nom} (${cible.code})`,
        text: `L'apporteur ${cible.prenom} ${cible.nom} (${cible.code}) vient d'inscrire un client.\n\nDossier : ${ref}\nClient : ${row.prenom} ${row.nom}\nWhatsApp : ${row.telephone}\nE-mail : ${email}\nFormule : ${NOMS[formule]}${itin ? " + ITIN" : ""}\nSociété souhaitée : ${row.nom_societe_1}\n\nLe client a reçu le lien pour finaliser et payer : ${lien}\nE-mail au client envoyé : ${mail ? "oui" : "non"}`,
      }).catch((e: unknown) => console.error("notif", e));
      const tel = s(c.telephone, 40).replace(/[^\d]/g, "").replace(/^00/, "");
      return json({ ok: true, reference: ref, lien, email_envoye: mail, message_wa: texteWa(cmd, cible.prenom, lien), tel_wa: tel });
    }

    // ------------------------------------------------ responsable : gestion de ses téléphonistes
    case "membre_nom":
    case "membre_mdp":
    case "membre_actif": {
      if (mgr) return json({ error: "membre" }, 403); // le manager ne gère pas les accès de ses partenaires
      const k: any = kids.find((k: any) => String(k.code).toUpperCase() === s(b.code, 40).toUpperCase());
      if (!k) return json({ error: "membre" }, 404);
      if (b.action === "membre_nom") {
        const pr = s(b.prenom, 80);
        if (!pr) return json({ error: "champs" }, 400);
        await sql`update llcfacile.apporteurs set prenom = ${pr}, libelle = ${pr} where id = ${k.id}`;
        return json({ ok: true });
      }
      if (b.action === "membre_actif") {
        const on = b.actif === true;
        await sql`update llcfacile.apporteurs set actif = ${on} where id = ${k.id}`;
        if (!on) await sql`delete from llcfacile.apporteur_sessions where apporteur_id = ${k.id}`;
        return json({ ok: true });
      }
      const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const mdp = [...crypto.getRandomValues(new Uint8Array(10))].map((x) => abc[x % abc.length]).join("");
      const sel = alea(16);
      await sql`update llcfacile.apporteurs set mdp_hash = ${await hashMdp(mdp, sel)}, mdp_sel = ${sel}, echecs = 0, bloque_jusqua = null where id = ${k.id}`;
      await sql`delete from llcfacile.apporteur_sessions where apporteur_id = ${k.id}`;
      return json({ ok: true, mdp });
    }

    case "renvoyer": {
      const ref = s(b.reference, 40);
      const [c] = await sql`select * from llcfacile.commandes where reference = ${ref} and apporteur_id = any(${sql.array(ids)}::uuid[])`;
      if (!c) return json({ error: "introuvable" }, 404);
      if (c.paye_le) return json({ error: "deja_paye" }, 400);
      let jc = c.jeton_client;
      if (!jc) { jc = alea(18); await sql`update llcfacile.commandes set jeton_client = ${jc} where reference = ${ref}`; }
      const cmd = { ...c, jeton_client: jc };
      const qui: any = kids.find((k: any) => k.id === c.apporteur_id) ?? a;
      const mail = await envoyerClient(cmd, qui);
      const lien = lienFinaliser(ref, jc, c.langue);
      return json({ ok: true, email_envoye: mail, lien, message_wa: texteWa(cmd, qui.prenom || a.prenom, lien), tel_wa: String(c.telephone).replace(/[^\d]/g, "").replace(/^00/, "") });
    }
  }
  return json({ error: "action" }, 400);
});

async function clientParJeton(ref: string, t: string) {
  if (!/^LLC-\d{6}-[A-Z0-9]{6}$/.test(ref) || t.length < 16) return null;
  const [c] = await sql`select * from llcfacile.commandes where reference = ${ref}`;
  if (!c || !c.jeton_client || !egal(c.jeton_client, t)) return null;
  return c;
}

async function finaliser(f: FormData, json: (b: unknown, s?: number) => Response) {
  const t = (k: string, max = 300) => s(f.get(k), max);
  const c = await clientParJeton(t("r", 40), t("t", 80));
  if (!c) return json({ error: "lien" }, 404);
  if (c.statut === "annulee") return json({ error: "annulee" }, 400);
  if (c.paye_le) return json({ error: "deja_paye" }, 400);
  if (t("accepte_cgv") !== "1") return json({ error: "cgv" }, 400);
  const adresse = t("adresse", 250), ville = t("ville", 100);
  const manquants = [!adresse && "adresse", !ville && "ville"].filter(Boolean);
  if (manquants.length) return json({ error: "champs", champs: manquants }, 400);

  let piecePath: string | null = c.piece_identite_path;
  const piece = f.get("piece_identite");
  if (piece instanceof File && piece.size > 0) {
    if (!TYPES.includes(piece.type)) return json({ error: "fichier_type" }, 400);
    if (piece.size > 10 * 1024 * 1024) return json({ error: "fichier_taille" }, 400);
    piecePath = `${c.reference}/piece-identite.${EXT[piece.type]}`;
    const up = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${piecePath}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${SRV}`, "Content-Type": piece.type, "x-upsert": "true" },
      body: piece.stream(),
      // @ts-ignore: duplex requis pour envoyer un flux
      duplex: "half",
    });
    if (!up.ok) return json({ error: "upload" }, 500);
  }
  const dn = t("date_naissance", 10);
  await sql`update llcfacile.commandes set ${sql({
    adresse, ville, code_postal: t("code_postal", 20) || null,
    date_naissance: /^\d{4}-\d{2}-\d{2}$/.test(dn) ? dn : c.date_naissance,
    nationalite: t("nationalite", 80) || c.nationalite,
    piece_identite_path: piecePath, accepte_cgv: true, demarrage_immediat: t("demarrage_immediat") === "1",
    finalise_le: new Date(),
  })} where reference = ${c.reference}`;
  return json({
    ok: true,
    paiement: lienPaiement(`STRIPE_LINK_${c.formule.toUpperCase()}${REMISE[c.formule] ? "_REMISE" : ""}`, c.reference, c.email),
    paiement_itin: c.option_itin && !c.itin_paye_le ? lienPaiement("STRIPE_LINK_ITIN", c.reference, c.email) : null,
    paiement_acompte: ["ultimate_launch", "premium"].includes(c.formule) && !c.acompte_paye_le ? lienPaiement(`STRIPE_LINK_${c.formule.toUpperCase()}_ACOMPTE`, c.reference, c.email) : null,
    piece_ok: !!piecePath,
  });
}
