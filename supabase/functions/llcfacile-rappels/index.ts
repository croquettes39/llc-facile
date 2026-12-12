// Alertes d'échéances des LLC créées (demandé par Sandra le 12 déc. 2026 : « une alerte un mois à l'avance »).
// Appelée une fois par jour par le cron Vercel (api/rappels.js). Pour chaque dossier qui a une date de création
// (admin -> dossier -> « Date de création de la LLC »), calcule les échéances et envoie UN e-mail à NOTIFY_EMAIL
// quand une échéance arrive dans les 30 jours. Chaque échéance n'est signalée qu'une fois (table llcfacile.rappels_envoyes),
// donc l'appeler plusieurs fois ne renvoie rien de plus.
// Échéances :
//  - déclaration fédérale : 15 avril de l'année suivante (15 mars si plusieurs associés) ; délai possible jusqu'au 15 oct. (15 sept.) s'il est demandé avant ;
//  - déclaration annuelle au Wyoming (pas pour le Nouveau-Mexique) : 1er jour du mois anniversaire, dès l'année suivant la création ;
//  - renouvellement agent enregistré + domiciliation (maintenance 290 €) : date anniversaire (Premium : la 2e année est incluse).
// Secrets : SMTP_PASS (+ facultatifs SMTP_HOST, SMTP_PORT, SMTP_USER, NOTIFY_EMAIL).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";
import nodemailer from "npm:nodemailer@6.9.16";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const FROM = Deno.env.get("SMTP_USER") ?? "contact@llcfacile.com";
const NOTIFY = Deno.env.get("NOTIFY_EMAIL") ?? "contact@llcfacile.com";
const JOURS_AVANT = 30;
const NOMS: Record<string, string> = { basic: "Basic", ultimate: "Ultimate", ultimate_launch: "Ultimate Launch", premium: "Premium", ultimate_nm: "Ultimate Nouveau-Mexique", launch_nm: "Ultimate Launch Nouveau-Mexique", premium_nm: "Premium Nouveau-Mexique" };
const MAINTENANCE = "https://buy.stripe.com/4gMeVf3sh2Ys4HWePM5J60t";

type Alerte = { reference: string; type: string; echeance: string; client: string; societe: string; formule: string; telephone: string; titre: string; quoi: string };

const iso = (d: Date) => d.toISOString().slice(0, 10);
const jour = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));
const frDate = (s: string) => new Date(s + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

Deno.serve(async () => {
  // Date du jour au Maroc
  const auj = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Casablanca" }));
  const today = jour(auj.getFullYear(), auj.getMonth(), auj.getDate());
  const horizon = new Date(today.getTime() + JOURS_AVANT * 86400000);
  const dansFenetre = (d: Date) => d >= today && d <= horizon;

  const rows = await sql`select reference, prenom, nom, telephone, formule, associes, nom_retenu, nom_societe_1, suffixe, date_creation_llc
    from llcfacile.commandes where date_creation_llc is not null and statut <> 'annulee'`;

  const alertes: Alerte[] = [];
  for (const c of rows) {
    const cr = new Date(String(c.date_creation_llc).slice(0, 10) + "T00:00:00Z");
    const f = String(c.formule);
    const nm = f.endsWith("_nm");
    const premium = f === "premium" || f === "premium_nm";
    const plusieurs = Array.isArray(c.associes) && c.associes.filter((a: any) => a && String(a.nom ?? "").trim()).length > 0;
    const base = {
      reference: c.reference, client: `${c.prenom} ${c.nom}`, telephone: c.telephone ?? "",
      societe: c.nom_retenu || `${c.nom_societe_1 ?? ""} ${c.suffixe ?? "LLC"}`.trim(), formule: NOMS[f] ?? f,
    };

    // Déclaration fédérale de chaque année depuis la création
    for (let y = cr.getUTCFullYear(); y <= today.getUTCFullYear(); y++) {
      const d = plusieurs ? jour(y + 1, 2, 15) : jour(y + 1, 3, 15);
      if (!dansFenetre(d)) continue;
      const inclus = premium && y === cr.getUTCFullYear();
      alertes.push({ ...base, type: "federale", echeance: iso(d), titre: `Déclaration fédérale ${y}`,
        quoi: (inclus ? "Incluse dans la formule Premium : à faire par LLC Facile." : "À faire si le client a payé la maintenance ; sinon lui proposer la maintenance (290 €) : " + MAINTENANCE) +
          ` Si le dossier n'est pas prêt, demander le délai (jusqu'au ${plusieurs ? "15 septembre" : "15 octobre"}) AVANT cette date. Amende de 25 000 $ si rien n'est déposé.` });
    }
    // Déclaration annuelle au Wyoming
    if (!nm) {
      for (let y = cr.getUTCFullYear() + 1; y <= today.getUTCFullYear() + 1; y++) {
        const d = jour(y, cr.getUTCMonth(), 1);
        if (!dansFenetre(d)) continue;
        const inclus = premium && y === cr.getUTCFullYear() + 1;
        alertes.push({ ...base, type: "wyoming", echeance: iso(d), titre: `Déclaration annuelle au Wyoming ${y}`,
          quoi: (inclus ? "Incluse dans la formule Premium : à faire par LLC Facile." : "Incluse dans la maintenance : vérifier que le client l'a payée.") +
            " Environ 60 $ minimum à l'État. Sans dépôt, la société est mise en défaut puis fermée." });
      }
    }
    // Renouvellement agent enregistré + domiciliation (maintenance annuelle)
    for (let n = premium ? 2 : 1; n <= today.getUTCFullYear() - cr.getUTCFullYear() + 1; n++) {
      const d = jour(cr.getUTCFullYear() + n, cr.getUTCMonth(), cr.getUTCDate());
      if (!dansFenetre(d)) continue;
      alertes.push({ ...base, type: "maintenance", echeance: iso(d), titre: `Renouvellement de l'agent et de la domiciliation (année ${n + 1})`,
        quoi: "Envoyer au client le lien de la maintenance annuelle (290 €) : " + MAINTENANCE });
    }
  }

  if (!alertes.length) return new Response(JSON.stringify({ ok: true, nouvelles: 0 }), { headers: { "content-type": "application/json" } });

  // Garder seulement celles qui n'ont jamais été envoyées
  const deja = await sql`select reference, type, echeance::text as echeance from llcfacile.rappels_envoyes
    where reference in ${sql(alertes.map((a) => a.reference))}`;
  const vu = new Set(deja.map((r: any) => `${r.reference}|${r.type}|${r.echeance}`));
  const nouvelles = alertes.filter((a) => !vu.has(`${a.reference}|${a.type}|${a.echeance}`)).sort((a, b) => a.echeance.localeCompare(b.echeance));
  if (!nouvelles.length) return new Response(JSON.stringify({ ok: true, nouvelles: 0 }), { headers: { "content-type": "application/json" } });

  const pass = Deno.env.get("SMTP_PASS");
  if (!pass) { console.error("SMTP_PASS manquant"); return new Response("smtp", { status: 500 }); }
  const m = nodemailer.createTransport({ host: Deno.env.get("SMTP_HOST") ?? "mail.llcfacile.com", port: Number(Deno.env.get("SMTP_PORT") ?? 465), secure: true, auth: { user: FROM, pass } });

  const texte = `Bonjour,\n\nÉchéances à préparer dans le mois qui vient (alerte envoyée une seule fois par échéance) :\n\n` +
    nouvelles.map((a) => `📅 ${frDate(a.echeance)} – ${a.titre}\n   ${a.societe} · ${a.client} · ${a.formule} · dossier ${a.reference}\n   WhatsApp : ${a.telephone}\n   ${a.quoi}`).join("\n\n") +
    `\n\nDossiers : https://llcfacile.com/admin\n\nLLC Facile – alertes automatiques`;
  await m.sendMail({
    from: `"LLC Facile – échéances" <${FROM}>`, to: NOTIFY,
    subject: `⏰ ${nouvelles.length} échéance${nouvelles.length > 1 ? "s" : ""} LLC dans le mois qui vient`, text: texte,
  });
  for (const a of nouvelles) {
    await sql`insert into llcfacile.rappels_envoyes (reference, type, echeance) values (${a.reference}, ${a.type}, ${a.echeance}) on conflict do nothing`;
  }
  return new Response(JSON.stringify({ ok: true, nouvelles: nouvelles.length }), { headers: { "content-type": "application/json" } });
});
