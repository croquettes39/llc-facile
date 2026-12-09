// Connexions directes de « Ma compta » : Stripe, PayPal, Wise, Mercury (clés en LECTURE SEULE fournies par le client).
// Chaque service est converti en opérations { source_id, date_op, sens, montant (centimes), devise, categorie, libelle, tiers, a_verifier }.
// Les virements entre les comptes du client (versement Stripe -> banque, retrait PayPal…) sont classés « transfert » :
// ils n'entrent ni dans les recettes ni dans les dépenses de l'application.

export type Op = {
  source_id: string; date_op: string; sens: "recette" | "depense"; montant: number; devise: string;
  categorie: string; libelle: string; tiers: string | null; a_verifier: boolean;
};
export type Resultat = { ops: Op[]; complet: boolean; jusqua: string };
export class ErreurConnexion extends Error {}

const jour = (d: Date | string | number) => new Date(d).toISOString().slice(0, 10);
const cents = (v: number | string) => Math.round(Math.abs(Number(v)) * 100);
const court = (s: unknown, n = 190) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const INTERNE = /stripe|paypal|wise|transferwise|payoneer|mercury|airwallex/i;

// Classement automatique simple d'une dépense selon le nom du fournisseur
function devineDepense(nom: string): { categorie: string; a_verifier: boolean } {
  const n = nom.toLowerCase();
  if (/facebook|meta|instagram|google ?ads|tiktok|snap|pinterest|linkedin ads|twitter|x ads/.test(n)) return { categorie: "pub", a_verifier: false };
  if (/shopify|canva|adobe|notion|google|workspace|gsuite|openai|chatgpt|anthropic|zoom|slack|microsoft|office|dropbox|wix|squarespace|hostinger|godaddy|namecheap|vercel|github|figma|mailchimp|klaviyo|zapier|apple\.com|icloud/.test(n)) return { categorie: "logiciels", a_verifier: false };
  if (/fedex|ups|dhl|usps|aramex|shipbob|shippo|easyship|amana/.test(n)) return { categorie: "livraison", a_verifier: false };
  if (/upwork|fiverr|freelancer|malt/.test(n)) return { categorie: "sous_traitance", a_verifier: false };
  if (/aliexpress|alibaba|cj ?dropshipping|amazon|temu/.test(n)) return { categorie: "marchandises", a_verifier: true };
  if (/registered agent|wyoming|secretary of state|northwest|llc facile/.test(n)) return { categorie: "frais_societe", a_verifier: false };
  return { categorie: "autre_depense", a_verifier: true };
}

async function lire(r: Response) {
  const t = await r.text();
  try { return JSON.parse(t); } catch { return { brut: t.slice(0, 300) }; }
}

// ======================================================================= STRIPE
// Clé restreinte (rk_live_…) avec la permission « Balance » en lecture.
async function stripeGet(cle: string, chemin: string) {
  const r = await fetch(`https://api.stripe.com/v1/${chemin}`, { headers: { Authorization: `Bearer ${cle}` } });
  const d = await lire(r);
  if (r.status === 401) throw new ErreurConnexion("Clé Stripe refusée : vérifiez que vous avez copié toute la clé (elle commence par rk_live_).");
  if (r.status === 403) throw new ErreurConnexion("Il manque une permission à la clé Stripe : mettez « Balance » (Solde) en « Lecture ».");
  if (!r.ok) throw new ErreurConnexion(`Stripe répond : ${court(d?.error?.message || r.statusText, 160)}`);
  return d;
}
export async function stripeTest(cle: string) {
  if (/^sk_/.test(cle)) throw new ErreurConnexion("Par sécurité, utilisez une clé restreinte en lecture seule (rk_live_…), jamais la clé secrète sk_.");
  await stripeGet(cle, "balance_transactions?limit=1");
  return { libelle: "Stripe", extra: {} };
}
export async function stripeSync(cle: string, depuis: string, fin: number): Promise<Resultat> {
  const ops: Op[] = [];
  const gte = Math.floor(new Date(depuis + "T00:00:00Z").getTime() / 1000);
  let apres = "", plus = true, dernier = depuis;
  while (plus) {
    if (Date.now() > fin) return { ops, complet: false, jusqua: dernier };
    const d = await stripeGet(cle, `balance_transactions?limit=100&created[gte]=${gte}${apres ? `&starting_after=${apres}` : ""}`);
    for (const b of d.data ?? []) {
      const date = jour(b.created * 1000), dev = String(b.currency || "usd").toUpperCase();
      const lib = court(b.description) || "";
      const t = String(b.type);
      if (t === "payout" || t === "payout_cancel" || t === "payout_failure" || t === "transfer" || t === "topup") {
        ops.push({ source_id: b.id, date_op: date, sens: b.amount < 0 ? "depense" : "recette", montant: cents(b.amount / 100), devise: dev, categorie: "transfert", libelle: "Versement Stripe vers votre banque", tiers: "Stripe", a_verifier: false });
      } else if (t === "charge" || t === "payment") {
        ops.push({ source_id: b.id, date_op: date, sens: "recette", montant: cents(b.amount / 100), devise: dev, categorie: "ventes", libelle: lib || "Paiement client (Stripe)", tiers: "Stripe", a_verifier: false });
      } else if (t === "refund" || t === "payment_refund") {
        ops.push({ source_id: b.id, date_op: date, sens: "depense", montant: cents(b.amount / 100), devise: dev, categorie: "remboursements_clients", libelle: lib || "Remboursement client (Stripe)", tiers: "Stripe", a_verifier: false });
      } else if (t === "stripe_fee" || t === "tax" || t === "application_fee" || t === "stripe_fx_fee") {
        ops.push({ source_id: b.id, date_op: date, sens: "depense", montant: cents(b.amount / 100), devise: dev, categorie: "frais_paiement", libelle: lib || "Frais Stripe", tiers: "Stripe", a_verifier: false });
      } else if (b.amount !== 0) {
        ops.push({ source_id: b.id, date_op: date, sens: b.amount > 0 ? "recette" : "depense", montant: cents(b.amount / 100), devise: dev, categorie: b.amount > 0 ? "autre_recette" : "autre_depense", libelle: lib || `Stripe (${t})`, tiers: "Stripe", a_verifier: true });
      }
      if (b.fee > 0 && t !== "stripe_fee") {
        ops.push({ source_id: `${b.id}:frais`, date_op: date, sens: "depense", montant: cents(b.fee / 100), devise: dev, categorie: "frais_paiement", libelle: "Frais Stripe", tiers: "Stripe", a_verifier: false });
      }
      if (date > dernier) dernier = date;
      apres = b.id;
    }
    plus = !!d.has_more && (d.data ?? []).length > 0;
  }
  return { ops, complet: true, jusqua: jour(Date.now()) };
}

// ======================================================================= MERCURY
// Jeton d'API « Read Only » (Settings -> API Tokens).
async function mercuryGet(cle: string, chemin: string) {
  const r = await fetch(`https://api.mercury.com/api/v1/${chemin}`, { headers: { Authorization: `Bearer ${cle}`, Accept: "application/json" } });
  const d = await lire(r);
  if (r.status === 401 || r.status === 403) throw new ErreurConnexion("Jeton Mercury refusé : créez un jeton « Read Only » et copiez-le en entier.");
  if (!r.ok) throw new ErreurConnexion(`Mercury répond : ${court(d?.message || d?.errors?.message || r.statusText, 160)}`);
  return d;
}
export async function mercuryTest(cle: string) {
  const d = await mercuryGet(cle, "accounts");
  const n = (d.accounts ?? []).length;
  if (!n) throw new ErreurConnexion("Aucun compte trouvé chez Mercury avec ce jeton.");
  return { libelle: `Mercury (${n} compte${n > 1 ? "s" : ""})`, extra: {} };
}
export async function mercurySync(cle: string, depuis: string, fin: number): Promise<Resultat> {
  const ops: Op[] = [];
  const comptes = (await mercuryGet(cle, "accounts")).accounts ?? [];
  for (const c of comptes) {
    let offset = 0;
    for (;;) {
      if (Date.now() > fin) return { ops, complet: false, jusqua: depuis };
      const d = await mercuryGet(cle, `account/${c.id}/transactions?start=${depuis}&limit=500&offset=${offset}`);
      const tx = d.transactions ?? [];
      for (const t of tx) {
        if (["cancelled", "failed", "reversed"].includes(String(t.status))) continue;
        const montant = Number(t.amount);
        if (!montant) continue;
        const nom = court(t.counterpartyName || t.bankDescription || "", 140);
        const date = jour(t.postedAt || t.createdAt);
        const interne = /internal/i.test(String(t.kind)) || INTERNE.test(`${t.counterpartyName ?? ""} ${t.bankDescription ?? ""}`);
        const base = { source_id: String(t.id), date_op: date, devise: "USD", tiers: nom || null, montant: cents(montant) };
        if (interne) ops.push({ ...base, sens: montant > 0 ? "recette" : "depense", categorie: "transfert", libelle: montant > 0 ? `Virement reçu de ${nom || "votre autre compte"}` : `Virement vers ${nom || "votre autre compte"}`, a_verifier: false });
        else if (montant > 0) ops.push({ ...base, sens: "recette", categorie: "autre_recette", libelle: court(t.note || t.bankDescription || `Virement reçu de ${nom}`), a_verifier: true });
        else ops.push({ ...base, sens: "depense", ...devineDepense(nom), libelle: court(t.note || nom || t.bankDescription || "Dépense Mercury") });
      }
      if (tx.length < 500) break;
      offset += 500;
    }
  }
  return { ops, complet: true, jusqua: jour(Date.now()) };
}

// ======================================================================= PAYPAL
// Application « Live » créée sur developer.paypal.com avec l'option « Transaction search » : Client ID + Secret.
async function paypalJeton(clientId: string, secret: string) {
  const r = await fetch("https://api-m.paypal.com/v1/oauth2/token", {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${clientId}:${secret}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const d = await lire(r);
  if (!r.ok || !d.access_token) throw new ErreurConnexion("PayPal refuse le Client ID ou le Secret : vérifiez que l'application est en mode « Live » (pas « Sandbox »).");
  return d.access_token as string;
}
async function paypalPage(jeton: string, debut: Date, fin: Date, page: number) {
  const q = `start_date=${debut.toISOString().slice(0, 19)}Z&end_date=${fin.toISOString().slice(0, 19)}Z&fields=transaction_info,payer_info&page_size=500&page=${page}`;
  const r = await fetch(`https://api-m.paypal.com/v1/reporting/transactions?${q}`, { headers: { Authorization: `Bearer ${jeton}` } });
  const d = await lire(r);
  if (r.status === 403) throw new ErreurConnexion("PayPal : l'option « Transaction search » n'est pas encore active sur votre application. Cochez-la, puis réessayez (l'activation peut prendre quelques heures).");
  if (!r.ok) throw new ErreurConnexion(`PayPal répond : ${court(d?.message || d?.name || r.statusText, 160)}`);
  return d;
}
export async function paypalTest(secret: string, extra: Record<string, string>) {
  if (!extra.client_id) throw new ErreurConnexion("Indiquez le Client ID PayPal.");
  const j = await paypalJeton(extra.client_id, secret);
  const fin = new Date(Date.now() - 3600e3), debut = new Date(fin.getTime() - 86400e3);
  await paypalPage(j, debut, fin, 1);
  return { libelle: "PayPal", extra: { client_id: extra.client_id } };
}
export async function paypalSync(secret: string, extra: Record<string, string>, depuis: string, fin: number): Promise<Resultat> {
  const ops: Op[] = [];
  const jeton = await paypalJeton(extra.client_id, secret);
  let debut = new Date(depuis + "T00:00:00Z");
  const maintenant = new Date(Date.now() - 60e3);
  while (debut < maintenant) {
    if (Date.now() > fin) return { ops, complet: false, jusqua: jour(debut) };
    const finFen = new Date(Math.min(debut.getTime() + 30 * 86400e3, maintenant.getTime()));
    let page = 1, pages = 1;
    do {
      const d = await paypalPage(jeton, debut, finFen, page);
      pages = d.total_pages || 1;
      for (const x of d.transaction_details ?? []) {
        const t = x.transaction_info ?? {};
        if (["D", "V"].includes(t.transaction_status)) continue;
        const val = Number(t.transaction_amount?.value ?? 0);
        const dev = String(t.transaction_amount?.currency_code || "USD");
        const code = String(t.transaction_event_code || "");
        const nom = court(x.payer_info?.payer_name?.alternate_full_name || x.payer_info?.email_address || "", 140) || null;
        const date = jour(t.transaction_initiation_date);
        const base = { source_id: String(t.transaction_id), date_op: date, devise: dev, montant: cents(val), tiers: nom };
        if (code.startsWith("T02")) { /* conversion de devise entre vos soldes : ignorée */ }
        else if (code.startsWith("T03") || code.startsWith("T04") || code.startsWith("T22")) {
          if (val) ops.push({ ...base, sens: val > 0 ? "recette" : "depense", categorie: "transfert", libelle: val > 0 ? "Approvisionnement du compte PayPal" : "Retrait PayPal vers votre banque", tiers: "PayPal", a_verifier: false });
        } else if (code.startsWith("T11") || code.startsWith("T12")) {
          if (val) ops.push({ ...base, sens: val > 0 ? "recette" : "depense", categorie: val > 0 ? "autre_recette" : "remboursements_clients", libelle: court(t.transaction_subject || "Remboursement / litige PayPal"), a_verifier: val > 0 });
        } else if (code.startsWith("T01")) {
          if (val) ops.push({ ...base, sens: "depense", categorie: "frais_paiement", libelle: "Frais PayPal", tiers: "PayPal", a_verifier: false });
        } else if (val > 0) {
          ops.push({ ...base, sens: "recette", categorie: code.startsWith("T00") ? "ventes" : "autre_recette", libelle: court(t.transaction_subject || t.transaction_note || (nom ? `Paiement de ${nom}` : "Paiement reçu (PayPal)")), a_verifier: !code.startsWith("T00") });
        } else if (val < 0) {
          ops.push({ ...base, sens: "depense", ...devineDepense(nom || ""), libelle: court(t.transaction_subject || t.transaction_note || (nom ? `Paiement à ${nom}` : "Paiement PayPal")) });
        }
        const frais = Number(t.fee_amount?.value ?? 0);
        if (frais < 0) ops.push({ source_id: `${t.transaction_id}:frais`, date_op: date, sens: "depense", montant: cents(frais), devise: String(t.fee_amount?.currency_code || dev), categorie: "frais_paiement", libelle: "Frais PayPal", tiers: "PayPal", a_verifier: false });
      }
      page++;
    } while (page <= pages && Date.now() < fin);
    if (page <= pages) return { ops, complet: false, jusqua: jour(debut) };
    debut = finFen;
  }
  return { ops, complet: true, jusqua: jour(Date.now()) };
}

// ======================================================================= WISE
// Jeton d'API « Lecture seule » (Paramètres -> Jetons d'API).
async function wiseGet(cle: string, chemin: string) {
  const r = await fetch(`https://api.wise.com/${chemin}`, { headers: { Authorization: `Bearer ${cle}` } });
  const d = await lire(r);
  if (r.status === 401) throw new ErreurConnexion("Jeton Wise refusé : créez un jeton « Lecture seule » et copiez-le en entier.");
  if (r.status === 403) throw new ErreurConnexion("Wise demande une validation de sécurité supplémentaire pour ce compte : la lecture automatique des relevés n'est pas possible. Contactez LLC Facile.");
  if (!r.ok) throw new ErreurConnexion(`Wise répond : ${court(d?.message || d?.errors?.[0]?.message || r.statusText, 160)}`);
  return d;
}
export async function wiseTest(cle: string) {
  const profils = await wiseGet(cle, "v2/profiles");
  if (!Array.isArray(profils) || !profils.length) throw new ErreurConnexion("Aucun profil Wise trouvé avec ce jeton.");
  const p = profils.find((x: any) => String(x.type).toUpperCase() === "BUSINESS") ?? profils[0];
  const nom = court(p.businessName || p.details?.name || p.fullName || "", 80);
  return { libelle: `Wise${nom ? ` – ${nom}` : ""}`, extra: { profile_id: String(p.id) } };
}
export async function wiseSync(cle: string, extra: Record<string, string>, depuis: string, fin: number): Promise<Resultat> {
  const ops: Op[] = [];
  const pid = extra.profile_id;
  const soldes = await wiseGet(cle, `v4/profiles/${pid}/balances?types=STANDARD`);
  const debut = new Date(depuis + "T00:00:00Z").toISOString(), finI = new Date().toISOString();
  for (const b of Array.isArray(soldes) ? soldes : []) {
    if (Date.now() > fin) return { ops, complet: false, jusqua: depuis };
    const d = await wiseGet(cle, `v1/profiles/${pid}/balance-statements/${b.id}/statement.json?currency=${b.currency}&intervalStart=${debut}&intervalEnd=${finI}&type=COMPACT`);
    for (const t of d.transactions ?? []) {
      const val = Number(t.amount?.value ?? 0);
      if (!val) continue;
      const det = t.details ?? {};
      const typ = String(det.type || "");
      if (typ === "CONVERSION") continue; // change entre vos propres soldes Wise
      const nom = court(det.senderName || det.recipient?.name || det.merchant?.name || det.description || "", 140);
      const date = jour(t.date);
      const base = { source_id: String(t.referenceNumber || `${b.id}:${t.date}:${val}`), date_op: date, devise: String(t.amount?.currency || b.currency), montant: cents(val), tiers: nom || null };
      if (INTERNE.test(nom) || typ === "MONEY_ADDED") ops.push({ ...base, sens: val > 0 ? "recette" : "depense", categorie: "transfert", libelle: val > 0 ? `Virement reçu de ${nom || "votre autre compte"}` : `Virement vers ${nom || "votre autre compte"}`, a_verifier: false });
      else if (val > 0) ops.push({ ...base, sens: "recette", categorie: "autre_recette", libelle: court(det.description || `Virement reçu de ${nom}`), a_verifier: true });
      else ops.push({ ...base, sens: "depense", ...devineDepense(nom), libelle: court(det.description || nom || "Dépense Wise") });
    }
  }
  return { ops, complet: true, jusqua: jour(Date.now()) };
}

export const FOURNISSEURS = ["stripe", "paypal", "wise", "mercury"] as const;
export async function tester(f: string, cle: string, extra: Record<string, string>) {
  if (f === "stripe") return stripeTest(cle);
  if (f === "paypal") return paypalTest(cle, extra);
  if (f === "wise") return wiseTest(cle);
  if (f === "mercury") return mercuryTest(cle);
  throw new ErreurConnexion("Service inconnu.");
}
export async function synchroniser(f: string, cle: string, extra: Record<string, string>, depuis: string, fin: number): Promise<Resultat> {
  if (f === "stripe") return stripeSync(cle, depuis, fin);
  if (f === "paypal") return paypalSync(cle, extra, depuis, fin);
  if (f === "wise") return wiseSync(cle, extra, depuis, fin);
  return mercurySync(cle, depuis, fin);
}
