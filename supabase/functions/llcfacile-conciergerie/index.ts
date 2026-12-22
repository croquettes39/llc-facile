// Application « Gestion Conciergerie » de LLC Facile (llcfacile.com/conciergerie) — réservée aux clients LLC Facile.
// verify_jwt false : authentification maison (code CONC-XXXX-XXXX-XXXX haché, sessions hachées, blocage après 8 erreurs / 15 min / IP).
// GET ?cal=<jeton du bien>&sauf=<source> : calendrier iCal du bien (dates seulement, jamais de nom de voyageur).
// POST { action, … } en-tête x-jeton : etat, enregistrer {table,id?,data}, supprimer {table,id}, tache {id,fait?,envoye?},
//   lien_ajouter {bien_id,source,url}, synchroniser, reverser {bien_id,mois,paye}, lier_compta {code}, delier_compta, envoyer_compta {mois}
//   reglages {telephone}, acces_creer {id}, acces_couper {id}, photos {tache_id | souci_id}, souci {id,regle}
//   identite {…}, regles {bien_id,…}, contrat_creer {type,reservation_id|bien_id,heures,…}, contrat_voir {id | reservation_id | bien_id}
// Signataire (sans compte) : c_voir {lien}, c_signer {lien,empreinte,nom,piece_type,piece_numero,accepte}. Textes des contrats : contrat.ts (fr, ar, en).
// Employés : POST { action: "employe_connexion", lien } puis actions e_* (voir employe.ts). Une session employé n'ouvre AUCUNE autre action.
// POST { action: "admin_*" } en-tête authorization (compte présent dans llcfacile.admins) : admin_liste, admin_creer, admin_maj, admin_code, admin_ouvrir
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";
import { analyser, echapper, urlSure } from "./ical.ts";
import { effacer, employe, signer } from "./employe.ts";
import { LANGUES, manque, PIECES, rendre, signature } from "./contrat.ts";

const ORIGINS = ["https://llcfacile.com", "https://www.llcfacile.com", "https://llc-facile.vercel.app"];
const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const DEVISES = ["MAD", "EUR", "USD", "CHF"];
const SOURCES = ["airbnb", "booking", "sundarly", "direct", "autre"];

function cors(origin: string | null) {
  const ok = origin && (ORIGINS.includes(origin) || /^https:\/\/llc-facile-[a-z0-9-]+\.vercel\.app$/.test(origin) || origin.startsWith("http://localhost"));
  return {
    "Access-Control-Allow-Origin": ok ? origin! : ORIGINS[0], "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, x-jeton, apikey, authorization, x-client-info", "Vary": "Origin",
  };
}
const s = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const sn = (v: unknown, max = 300) => s(v, max) || null;
const UUID = /^[0-9a-f-]{36}$/;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const MOIS = /^\d{4}-(0[1-9]|1[0-2])$/;
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;
const jourOk = (v: string) => JOUR.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
const cent = (v: unknown) => { const n = Math.round(Number(String(v ?? 0).replace(/\s/g, "").replace(",", ".")) * 100); return n >= 0 && n < 1e12 ? n : NaN; };
const iso = (d: any) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));
const today = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
const b64url = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function sha256(t: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const SANS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const tirage = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => SANS[x % SANS.length]).join("");
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");
async function ouvrir(id: string, duree = "30 days", personne: string | null = null) {
  const jeton = b64url(crypto.getRandomValues(new Uint8Array(32)));
  await sql`insert into llcfacile.conc_sessions (jeton_hash, compte_id, expire_le, personne_id) values (${await sha256(jeton)}, ${id}, now() + ${duree}::interval, ${personne})`;
  return jeton;
}
async function trop(ip: string) {
  const [{ n }] = await sql`select count(*)::int as n from llcfacile.conc_echecs where ip = ${ip} and at > now() - interval '15 minutes'`;
  return n >= 8;
}
async function rate(ip: string) {
  await sql`insert into llcfacile.conc_echecs (ip) values (${ip})`;
  await sql`delete from llcfacile.conc_echecs where at < now() - interval '1 day'`;
  await new Promise((r) => setTimeout(r, 700));
}

// Départ, ménage et arrivée créés tout seuls pour chaque réservation confirmée ; dates mises à jour tant que la tâche n'est pas faite.
async function taches(cid: string, ids: string[]) {
  if (!ids.length) return;
  const rs = await sql`select r.id, r.bien_id, r.statut, r.arrivee, r.depart, b.heure_arrivee, b.heure_depart, b.menage_par, b.accueil_par from llcfacile.conc_reservations r
    join llcfacile.conc_biens b on b.id = r.bien_id where r.id in ${sql(ids)} and r.compte_id = ${cid}`;
  const non = rs.filter((r: any) => r.statut !== "confirmee").map((r: any) => r.id);
  if (non.length) await sql`delete from llcfacile.conc_taches where reservation_id in ${sql(non)} and fait_le is null`;
  const l = rs.filter((r: any) => r.statut === "confirmee").flatMap((r: any) => [
    { type: "arrivee", jour: iso(r.arrivee), heure: r.heure_arrivee, personne_id: r.accueil_par },
    { type: "depart", jour: iso(r.depart), heure: r.heure_depart, personne_id: r.accueil_par },
    { type: "menage", jour: iso(r.depart), heure: r.heure_depart, personne_id: r.menage_par },
  ].map((t) => ({ ...t, compte_id: cid, bien_id: r.bien_id, reservation_id: r.id })));
  for (let i = 0; i < l.length; i += 600) await sql`insert into llcfacile.conc_taches ${sql(l.slice(i, i + 600))} on conflict (reservation_id, type) do update
    set bien_id = excluded.bien_id, jour = excluded.jour, envoye_le = case when llcfacile.conc_taches.jour = excluded.jour then llcfacile.conc_taches.envoye_le end
    where llcfacile.conc_taches.fait_le is null`;
}

async function telecharger(u0: string) {
  let u = u0;
  for (let i = 0; i < 4; i++) {
    const ok = urlSure(u);
    if (!ok) throw new Error("Ce lien n'est pas valable. Il doit commencer par https://");
    const r = await fetch(ok, { redirect: "manual", signal: AbortSignal.timeout(15000), headers: { "User-Agent": "LLCFacile-GestionConciergerie/1.0", Accept: "text/calendar, */*" } });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { await r.body?.cancel(); u = new URL(r.headers.get("location")!, ok).href; continue; }
    if (!r.ok) { await r.body?.cancel(); throw new Error(`Le site refuse ce lien (erreur ${r.status}). Copiez-le à nouveau.`); }
    const lecteur = r.body!.getReader(); const morceaux: Uint8Array[] = []; let n = 0;
    while (true) {
      const { done, value } = await lecteur.read();
      if (done) break;
      n += value.length; if (n > 3e6) { await lecteur.cancel(); throw new Error("Ce calendrier est trop gros."); }
      morceaux.push(value);
    }
    const tout = new Uint8Array(n); let p = 0; for (const m of morceaux) { tout.set(m, p); p += m.length; }
    const t = new TextDecoder().decode(tout);
    if (!/BEGIN:VCALENDAR/i.test(t) || !/END:VCALENDAR/i.test(t)) throw new Error("Ce lien n'est pas un calendrier. Copiez le lien « Exporter le calendrier » (iCal).");
    return t;
  }
  throw new Error("Ce lien renvoie trop de fois vers une autre adresse.");
}

async function synchro(l: any) {
  try {
    const evs = analyser(await telecharger(l.url), l.source);
    const auj = today();
    const [bien] = await sql`select menage_centimes from llcfacile.conc_biens where id = ${l.bien_id}`;
    const connues = (await sql`select id, lien_id, uid, arrivee, depart, statut from llcfacile.conc_reservations where bien_id = ${l.bien_id} and depart >= ${auj}`)
      .map((r: any) => ({ ...r, arrivee: iso(r.arrivee), depart: iso(r.depart) }));
    const parUid = new Map(connues.filter((r: any) => r.lien_id === l.id && r.uid).map((r: any) => [r.uid, r]));
    const ailleurs = new Set(connues.filter((r: any) => r.lien_id !== l.id && r.statut !== "annulee").map((r: any) => `${r.arrivee}|${r.depart}`));
    const vus = new Set<string>(), touchees: string[] = [], ajout: any[] = [];
    for (const e of evs) {
      if (e.depart < auj) continue;
      vus.add(e.uid);
      const ex: any = parUid.get(e.uid);
      if (ex) {
        if (ex.arrivee !== e.arrivee || ex.depart !== e.depart || ex.statut !== e.statut) {
          await sql`update llcfacile.conc_reservations set arrivee = ${e.arrivee}, depart = ${e.depart}, statut = ${e.statut}, maj_le = now() where id = ${ex.id}`;
          touchees.push(ex.id);
        }
        continue;
      }
      // Mêmes dates déjà connues par un autre site : c'est notre propre blocage qui revient, on ne le compte pas deux fois.
      if (ailleurs.has(`${e.arrivee}|${e.depart}`)) continue;
      ajout.push({ compte_id: l.compte_id, bien_id: l.bien_id, lien_id: l.id, uid: e.uid, source: l.source, statut: e.statut, arrivee: e.arrivee, depart: e.depart,
        menage_centimes: e.statut === "confirmee" ? Number(bien.menage_centimes) : 0 });
    }
    for (let i = 0; i < ajout.length; i += 500) {
      const r = await sql`insert into llcfacile.conc_reservations ${sql(ajout.slice(i, i + 500))} on conflict do nothing returning id`;
      touchees.push(...r.map((x: any) => x.id));
    }
    // Disparues du calendrier et pas encore commencées : annulées
    const dispa = connues.filter((r: any) => r.lien_id === l.id && r.uid && r.statut !== "annulee" && r.arrivee > auj && !vus.has(r.uid)).map((r: any) => r.id);
    if (dispa.length) await sql`update llcfacile.conc_reservations set statut = 'annulee', maj_le = now() where id in ${sql(dispa)}`;
    await taches(l.compte_id, [...touchees, ...dispa]);
    const nouvelles = ajout.filter((x) => x.statut === "confirmee").length;
    await sql`update llcfacile.conc_liens set derniere_synchro = now(), derniere_erreur = null where id = ${l.id}`;
    return { id: l.id, nouvelles, annulees: dispa.length };
  } catch (e) {
    const m = e instanceof Error && !(e.name === "PostgresError") && !/dns|fetch|connect|timed|network/i.test(e.message) ? e.message : "Le site ne répond pas pour le moment. Nouvel essai plus tard.";
    if (!(e instanceof Error) || e.name === "PostgresError") console.error("sync", e);
    await sql`update llcfacile.conc_liens set derniere_erreur = ${m} where id = ${l.id}`;
    return { id: l.id, nouvelles: 0, annulees: 0, erreur: m };
  }
}

async function calendrier(u: URL) {
  const cal = u.searchParams.get("cal") ?? "", sauf = (u.searchParams.get("sauf") ?? "").replace(/[^a-z]/g, "");
  const [b] = /^[0-9a-f]{64}$/.test(cal) ? await sql`select b.id, b.nom, b.compte_id from llcfacile.conc_biens b join llcfacile.conc_comptes c on c.id = b.compte_id where b.ical_jeton = ${cal} and c.actif` : [];
  if (!b) return new Response("Calendrier introuvable", { status: 404 });
  const rs = await sql`select id, arrivee, depart, maj_le from llcfacile.conc_reservations where bien_id = ${b.id} and statut in ('confirmee','bloque')
    and depart >= current_date - 30 and source <> ${sauf} order by arrivee`;
  const d = (x: any) => iso(x).replace(/-/g, "");
  const txt = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LLC Facile//Gestion Conciergerie//FR", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${echapper(b.nom)}`,
    ...rs.flatMap((r: any) => ["BEGIN:VEVENT", `UID:${r.id}@llcfacile.com`, `DTSTAMP:${new Date(r.maj_le).toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
      `DTSTART;VALUE=DATE:${d(r.arrivee)}`, `DTEND;VALUE=DATE:${d(r.depart)}`, "SUMMARY:Réservé", "END:VEVENT"]), "END:VCALENDAR", ""].join("\r\n");
  // Quand un site vient lire ce calendrier, on en profite pour relire les autres calendriers du même bien (s'ils datent de plus de 30 min).
  const vieux = await sql`select l.* from llcfacile.conc_liens l where l.bien_id = ${b.id} and (derniere_synchro is null or derniere_synchro < now() - interval '30 minutes') and l.created_at < now() - interval '1 minute'`;
  if (vieux.length) (globalThis as any).EdgeRuntime?.waitUntil((async () => { for (const l of vieux) await synchro(l); })());
  return new Response(txt, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="calendrier.ics"', "Cache-Control": "no-store" } });
}

// Contrat : tant qu'il n'est pas signé, il suit la réservation et le bien ; une fois signé, le texte ne bouge plus.
const HTML_VIDE = { reference: "–", created_at: new Date(), options: {} };
async function contratVivant(k: any, c: any) {
  const [r] = k.reservation_id ? await sql`select * from llcfacile.conc_reservations where id = ${k.reservation_id} and compte_id = ${c.id}` : [];
  const bid = k.type === "sejour" ? r?.bien_id : k.bien_id;
  const [bien] = bid ? await sql`select * from llcfacile.conc_biens where id = ${bid} and compte_id = ${c.id}` : [];
  if (!bien || (k.type === "sejour" && (!r || r.statut !== "confirmee"))) return null;
  const html = rendre(k.type, c, bien, r, k, iso);
  return { html, r, bien, empreinte: await sha256(LANGUES.map((l) => html[l]).join("\n")) };
}
const cleSejour = (r: any) => r ? { a: iso(r.arrivee), d: iso(r.depart), m: Number(r.montant_centimes), n: r.nb, c: Number(r.caution_centimes) } : null;

// Commission du mois (mois d'arrivée) : % du montant reçu, par bien
const commission = async (cid: string, mois: string) => {
  const [r] = await sql`select coalesce(sum(round(r.montant_centimes * b.commission / 100)), 0)::bigint as c from llcfacile.conc_reservations r
    join llcfacile.conc_biens b on b.id = r.bien_id where r.compte_id = ${cid} and r.statut = 'confirmee' and to_char(r.arrivee, 'YYYY-MM') = ${mois}`;
  return Number(r.c);
};

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method === "GET" || req.method === "HEAD") return calendrier(new URL(req.url));
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b: Record<string, any>, form: FormData | null = null;
  try {
    if ((req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
      if (Number(req.headers.get("content-length") ?? 0) > 9e6) return json({ error: "taille", message: "Cette photo est trop lourde." }, 413);
      form = await req.formData(); b = { action: String(form.get("action") ?? "") };
    } else b = await req.json();
    if (!b || typeof b !== "object") throw 0;
  } catch { return json({ error: "format" }, 400); }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
  const action = s(b.action, 40);
  try {
    if (action.startsWith("admin_")) return await admin(req, action, b, json);

    if (action === "connexion") {
      if (await trop(ip)) return json({ error: "bloque" }, 429);
      const code = normCode(s(b.code, 60));
      const [c] = code.length >= 12 ? await sql`select id, actif from llcfacile.conc_comptes where code_hash = ${await sha256(code)}` : [];
      if (!c) { await rate(ip); return json({ error: "code" }, 401); }
      if (!c.actif) return json({ error: "inactif" }, 403);
      await sql`update llcfacile.conc_comptes set derniere_connexion = now() where id = ${c.id}`;
      await sql`delete from llcfacile.conc_sessions where expire_le < now()`;
      return json({ ok: true, jeton: await ouvrir(c.id) });
    }

    if (action === "employe_connexion") {
      if (await trop(ip)) return json({ error: "bloque" }, 429);
      const l = s(b.lien, 80);
      const [p] = l.length >= 40 ? await sql`select e.id, e.compte_id, c.actif from llcfacile.conc_equipe e join llcfacile.conc_comptes c on c.id = e.compte_id where e.acces_hash = ${await sha256(l)}` : [];
      if (!p) { await rate(ip); return json({ error: "lien", message: "Ce lien ne marche plus. Demandez-en un nouveau à votre responsable." }, 401); }
      if (!p.actif) return json({ error: "inactif" }, 403);
      return json({ ok: true, jeton: await ouvrir(p.compte_id, "180 days", p.id) });
    }

    if (action === "c_voir" || action === "c_signer") {
      if (await trop(ip)) return json({ error: "bloque" }, 429);
      const l = s(b.lien, 80);
      const [k] = l.length >= 40 ? await sql`select * from llcfacile.conc_contrats where jeton_hash = ${await sha256(l)}` : [];
      if (!k) { await rate(ip); return json({ error: "lien" }, 404); }
      const [c] = await sql`select * from llcfacile.conc_comptes where id = ${k.compte_id}`;
      const infos = { type: k.type, reference: k.reference, societe: c.identite?.nom || c.societe, limite: k.limite };
      if (k.signe_le) return json({ ok: true, ...infos, signe: true, html: JSON.parse(k.html_signe) });
      if (!c.actif || new Date(k.limite) < new Date()) return json({ error: "limite", societe: infos.societe }, 410);
      const v = await contratVivant(k, c);
      if (!v) return json({ error: "annule", societe: infos.societe }, 410);
      if (action === "c_voir") {
        if (!k.ouvert_le) await sql`update llcfacile.conc_contrats set ouvert_le = now() where id = ${k.id}`;
        return json({ ok: true, ...infos, signe: false, html: v.html, empreinte: v.empreinte, nom: k.type === "sejour" ? v.r.voyageur : v.bien.proprietaire });
      }
      const nom = s(b.nom, 120), num = s(b.piece_numero, 40), pt = s(b.piece_type, 20);
      if (b.accepte !== true || nom.length < 3 || num.length < 4 || !PIECES[pt]) return json({ error: "champs" }, 400);
      if (s(b.empreinte, 80) !== v.empreinte) return json({ error: "change" }, 409);
      const signe = { ...k, signataire: nom, piece_type: pt, piece_numero: num, signe_le: new Date(), empreinte: v.empreinte };
      const html = Object.fromEntries(LANGUES.map((x) => [x, v.html[x] + signature(x, c, signe)]));
      const [ok] = await sql`update llcfacile.conc_contrats set signe_le = ${signe.signe_le}, signataire = ${nom}, piece_type = ${pt}, piece_numero = ${num}, navigateur = ${s(req.headers.get("user-agent"), 300)}, ip = ${ip},
        empreinte = ${v.empreinte}, html_signe = ${JSON.stringify(html)}, cle = ${v.r ? sql.json(cleSejour(v.r)!) : null} where id = ${k.id} and signe_le is null returning id`;
      if (!ok) return json({ error: "change" }, 409);
      if (v.r) await sql`update llcfacile.conc_reservations set contrat_signe = true where id = ${v.r.id}`;
      return json({ ok: true, ...infos, signe: true, html });
    }

    const jeton = req.headers.get("x-jeton") ?? "";
    const jh = jeton ? await sha256(jeton) : "";
    const [c] = jeton ? await sql`select c.*, se.personne_id as session_personne from llcfacile.conc_sessions se join llcfacile.conc_comptes c on c.id = se.compte_id where se.jeton_hash = ${jh} and se.expire_le > now()` : [];
    if (!c) return json({ error: "non_connecte" }, 401);
    if (action === "deconnexion") { await sql`delete from llcfacile.conc_sessions where jeton_hash = ${jh}`; return json({ ok: true }); }
    if (!c.actif) return json({ error: "inactif" }, 403);
    const cid = c.id as string, fin = iso(c.acces_jusqua), ecriture = fin >= today();
    if (c.session_personne) return await employe(sql, c, c.session_personne, action, b, form, ecriture, iso, json);
    if (form) return json({ error: "format" }, 400);
    const aMoi = async (table: string, id: unknown) => {
      const i = s(id, 40); if (!UUID.test(i)) return null;
      const [x] = await sql`select * from ${sql("llcfacile.conc_" + table)} where id = ${i} and compte_id = ${cid}`; return x ?? null;
    };
    const refOuNul = async (table: string, id: unknown) => (await aMoi(table, id))?.id ?? null;

    if (action === "etat") {
      const soucis = await sql`select s.id, s.bien_id, s.tache_id, s.personne_id, s.texte, s.created_at, s.regle_le, (select count(*)::int from llcfacile.conc_photos f where f.souci_id = s.id) as photos
        from llcfacile.conc_soucis s where s.compte_id = ${cid} and (s.regle_le is null or s.created_at > now() - interval '30 days') order by s.created_at desc limit 200`;
      const contrats = await sql`select id, type, reservation_id, bien_id, reference, created_at, limite, ouvert_le, signe_le, signataire, cle from llcfacile.conc_contrats where compte_id = ${cid} order by created_at desc limit 1000`;
      const [biens, equipe, reservations, tch, liens, rev, env] = [
        await sql`select * from llcfacile.conc_biens where compte_id = ${cid} order by created_at`,
        await sql`select id, nom, role, telephone, (acces_hash is not null) as acces, vu_le from llcfacile.conc_equipe where compte_id = ${cid} order by nom`,
        await sql`select * from llcfacile.conc_reservations where compte_id = ${cid} and statut <> 'annulee' and depart > current_date - 400 order by arrivee limit 5000`,
        await sql`select t.*, (select count(*)::int from llcfacile.conc_photos f where f.tache_id = t.id) as photos from llcfacile.conc_taches t where compte_id = ${cid} and (jour > current_date - 8) order by jour, heure limit 3000`,
        await sql`select id, bien_id, source, derniere_synchro, derniere_erreur from llcfacile.conc_liens where compte_id = ${cid} order by created_at`,
        await sql`select bien_id, mois, paye_le from llcfacile.conc_reversements where compte_id = ${cid}`,
        await sql`select mois, montant_centimes, envoye_le from llcfacile.conc_envois where compte_id = ${cid}`,
      ];
      const n = (x: any) => Number(x) / 100;
      return json({
        ok: true, ecriture, acces_jusqua: fin, compte: { societe: c.societe, prenom: c.prenom, devise: c.devise, compta: !!c.compta_compte_id, telephone: c.telephone, identite: c.identite }, soucis, contrats,
        biens: biens.map((x: any) => ({ ...x, compte_id: undefined, created_at: undefined, commission: Number(x.commission), menage: n(x.menage_centimes), menage_centimes: undefined })),
        equipe, liens,
        reservations: reservations.map((r: any) => ({ id: r.id, bien_id: r.bien_id, source: r.source, statut: r.statut, importee: !!(r.uid && r.lien_id), arrivee: iso(r.arrivee), depart: iso(r.depart), voyageur: r.voyageur,
          telephone: r.telephone, nb: r.nb, montant: n(r.montant_centimes), menage: n(r.menage_centimes), caution: n(r.caution_centimes), contrat_signe: r.contrat_signe, note: r.note })),
        taches: tch.map((t: any) => ({ id: t.id, bien_id: t.bien_id, reservation_id: t.reservation_id, personne_id: t.personne_id, type: t.type, jour: iso(t.jour), heure: t.heure, titre: t.titre, fait: !!t.fait_le, fait_le: t.fait_le, fait_par: t.fait_par, photos: t.photos, envoye: !!t.envoye_le })),
        reversements: rev, envois: env.map((e: any) => ({ mois: e.mois, montant: n(e.montant_centimes) })),
      });
    }

    if (action === "photos") {
      const t = await aMoi("taches", b.tache_id), so = t ? null : await aMoi("soucis", b.souci_id); if (!t && !so) return json({ error: "introuvable" }, 404);
      const l = await sql`select path from llcfacile.conc_photos where compte_id = ${cid} and ${t ? sql`tache_id = ${t.id}` : sql`souci_id = ${so.id}`} order by created_at limit 60`;
      return json({ ok: true, photos: await signer(l.map((x: any) => x.path)) });
    }
    if (action === "contrat_voir") {
      const k0 = await aMoi("contrats", b.id);
      if (k0?.signe_le) return json({ ok: true, signe: true, type: k0.type, reference: k0.reference, html: JSON.parse(k0.html_signe) });
      const rid = await refOuNul("reservations", b.reservation_id), bid = await refOuNul("biens", b.bien_id);
      const k = k0 ?? (rid ? { ...HTML_VIDE, created_at: new Date(), type: "sejour", reservation_id: rid } : bid ? { ...HTML_VIDE, created_at: new Date(), type: "mandat", bien_id: bid, options: { encaissement: "conciergerie", plafond_centimes: 100000, duree: 12, preavis: 60, jour: 5 } } : null);
      const v = k && await contratVivant(k, c); if (!v) return json({ error: "introuvable", message: "Ce contrat n'existe plus." }, 404);
      return json({ ok: true, apercu: true, type: k.type, reference: k.reference, html: v.html });
    }
    if (action === "acces_couper") {
      const p = await aMoi("equipe", b.id); if (!p) return json({ error: "introuvable" }, 404);
      await sql`update llcfacile.conc_equipe set acces_hash = null where id = ${p.id}`; await sql`delete from llcfacile.conc_sessions where personne_id = ${p.id}`;
      return json({ ok: true });
    }
    if (!ecriture) return json({ error: "expire" }, 403);

    if (action === "acces_creer") {
      const p = await aMoi("equipe", b.id); if (!p) return json({ error: "introuvable" }, 404);
      const lien = b64url(crypto.getRandomValues(new Uint8Array(32)));
      await sql`update llcfacile.conc_equipe set acces_hash = ${await sha256(lien)}, acces_le = now() where id = ${p.id}`; await sql`delete from llcfacile.conc_sessions where personne_id = ${p.id}`;
      return json({ ok: true, lien });
    }
    if (action === "identite") {
      const i = { nom: s(b.nom, 150) || c.societe, adresse: s(b.adresse, 250), contact: s(b.contact, 150), immat: s(b.immat, 100) };
      await sql`update llcfacile.conc_comptes set identite = ${sql.json(i)} where id = ${cid}`; return json({ ok: true });
    }
    if (action === "regles") {
      const x = await aMoi("biens", b.bien_id); if (!x) return json({ error: "introuvable" }, 404);
      const g = { animaux: !!b.animaux, fumeurs: !!b.fumeurs, fetes: !!b.fetes, annulation: ["souple", "moderee", "stricte"].includes(b.annulation) ? b.annulation : "moderee", reglement: s(b.reglement, 2000), autorisation: s(b.autorisation, 80) };
      await sql`update llcfacile.conc_biens set regles = ${sql.json(g)} where id = ${x.id}`; return json({ ok: true });
    }
    if (action === "contrat_creer") {
      const type = b.type === "mandat" ? "mandat" : "sejour";
      const r = type === "sejour" ? await aMoi("reservations", b.reservation_id) : null, bien = await aMoi("biens", type === "sejour" ? r?.bien_id : b.bien_id);
      if (!bien || (type === "sejour" && (!r || r.statut !== "confirmee"))) return json({ error: "introuvable" }, 404);
      if (r && ["airbnb", "booking", "sundarly"].includes(r.source)) return json({ error: "source", message: "Ce contrat est réservé aux réservations directes. Les plateformes ont leurs propres règles." }, 400);
      const m = manque(type, c, bien, r); if (m.length) return json({ error: "manque", message: `Il manque : ${m.join(", ")}.` }, 400);
      const lien = b64url(crypto.getRandomValues(new Uint8Array(32))), h = Math.min(720, Math.max(1, Math.round(Number(b.heures)) || 48));
      // Déjà signé et rien n'a changé : on redonne seulement un lien vers la copie signée
      const [dj] = await sql`select id, cle from llcfacile.conc_contrats where compte_id = ${cid} and type = ${type} and signe_le is not null and ${r ? sql`reservation_id = ${r.id}` : sql`bien_id = ${bien.id}`} order by signe_le desc limit 1`;
      const cs = cleSejour(r), pareil = dj && (type === "mandat" ? !b.nouveau : cs && dj.cle && Object.entries(cs).every(([k, v]) => dj.cle[k] === v));
      if (pareil) { await sql`update llcfacile.conc_contrats set jeton_hash = ${await sha256(lien)} where id = ${dj.id}`; return json({ ok: true, lien, copie: true }); }
      const pl = cent(b.plafond), borne = (v: unknown, mi: number, ma: number, d: number) => { const n = Math.round(Number(v)); return n >= mi && n <= ma ? n : d; };
      const o = type === "mandat" ? { encaissement: b.encaissement === "proprietaire" ? "proprietaire" : "conciergerie", plafond_centimes: isNaN(pl) ? 0 : pl, duree: borne(b.duree, 1, 60, 12), preavis: borne(b.preavis, 1, 180, 60), jour: borne(b.jour, 1, 28, 5) } : {};
      await sql`delete from llcfacile.conc_contrats where compte_id = ${cid} and type = ${type} and signe_le is null and ${r ? sql`reservation_id = ${r.id}` : sql`bien_id = ${bien.id}`}`;
      await sql`insert into llcfacile.conc_contrats (compte_id, type, reservation_id, bien_id, reference, jeton_hash, options, limite)
        values (${cid}, ${type}, ${r?.id ?? null}, ${type === "mandat" ? bien.id : null}, ${(type === "mandat" ? "MAN-" : "SEJ-") + today().slice(2).replace(/-/g, "") + "-" + tirage(5)}, ${await sha256(lien)}, ${sql.json(o)}, now() + ${h} * interval '1 hour')`;
      if (r) await sql`update llcfacile.conc_reservations set contrat_signe = false where id = ${r.id}`;
      return json({ ok: true, lien });
    }
    if (action === "reglages") { await sql`update llcfacile.conc_comptes set telephone = ${sn(b.telephone, 40)} where id = ${cid}`; return json({ ok: true }); }
    if (action === "souci") {
      const x = await aMoi("soucis", b.id); if (!x) return json({ error: "introuvable" }, 404);
      await sql`update llcfacile.conc_soucis set regle_le = ${b.regle ? new Date() : null} where id = ${x.id}`; return json({ ok: true });
    }

    if (action === "enregistrer") {
      const t = s(b.table, 20), d = b.data ?? {}, id = s(b.id, 40);
      if (id && !(["biens", "equipe", "reservations", "taches"].includes(t) && await aMoi(t, id))) return json({ error: "introuvable" }, 404);
      let v: Record<string, any>;
      if (t === "equipe") {
        v = { nom: s(d.nom, 80), role: sn(d.role, 60), telephone: sn(d.telephone, 40) };
        if (!v.nom) return json({ error: "champs", message: "Il manque le nom." }, 400);
      } else if (t === "biens") {
        const com = Number(String(d.commission ?? 20).replace(",", ".")), men = cent(d.menage);
        v = { nom: s(d.nom, 80), adresse: sn(d.adresse, 200), chambres: Math.min(99, Math.max(0, parseInt(d.chambres) || 0)) || null, proprietaire: sn(d.proprietaire, 100), proprietaire_tel: sn(d.proprietaire_tel, 40),
          commission: com, menage_centimes: men, menage_par: await refOuNul("equipe", d.menage_par), accueil_par: await refOuNul("equipe", d.accueil_par),
          heure_arrivee: HEURE.test(s(d.heure_arrivee, 5)) ? s(d.heure_arrivee, 5) : "15:00", heure_depart: HEURE.test(s(d.heure_depart, 5)) ? s(d.heure_depart, 5) : "11:00", consignes: sn(d.consignes, 2000) };
        if (!v.nom) return json({ error: "champs", message: "Il manque le nom du bien." }, 400);
        if (!(com >= 0 && com <= 100) || isNaN(men)) return json({ error: "champs", message: "Vérifiez la commission et le prix du ménage." }, 400);
      } else if (t === "reservations") {
        const bien = await refOuNul("biens", d.bien_id), a = s(d.arrivee, 10), p = s(d.depart, 10);
        if (!bien) return json({ error: "champs", message: "Choisissez un bien." }, 400);
        if (!jourOk(a) || !jourOk(p) || p <= a) return json({ error: "champs", message: "Le départ doit être après l'arrivée." }, 400);
        v = { bien_id: bien, source: SOURCES.includes(s(d.source, 20)) ? s(d.source, 20) : "direct", arrivee: a, depart: p, statut: d.statut === "bloque" ? "bloque" : "confirmee",
          voyageur: sn(d.voyageur, 100), telephone: sn(d.telephone, 40), nb: Math.min(99, Math.max(0, parseInt(d.nb) || 0)) || null, montant_centimes: cent(d.montant), menage_centimes: cent(d.menage),
          caution_centimes: cent(d.caution), contrat_signe: !!d.contrat_signe, note: sn(d.note, 1000), maj_le: new Date() };
        if ([v.montant_centimes, v.menage_centimes, v.caution_centimes].some(Number.isNaN)) return json({ error: "champs", message: "Vérifiez les montants." }, 400);
        const [cf] = await sql`select voyageur, source, arrivee, depart from llcfacile.conc_reservations where bien_id = ${bien} and statut <> 'annulee' and arrivee < ${p} and depart > ${a} ${id ? sql`and id <> ${id}` : sql``} limit 1`;
        if (cf && !b.forcer) return json({ error: "conflit", message: `Ce bien est déjà pris du ${iso(cf.arrivee).split("-").reverse().join("/")} au ${iso(cf.depart).split("-").reverse().join("/")}.` }, 409);
      } else if (t === "taches") {
        const j = s(d.jour, 10); if (!jourOk(j)) return json({ error: "champs", message: "Choisissez une date." }, 400);
        v = { bien_id: await refOuNul("biens", d.bien_id), personne_id: await refOuNul("equipe", d.personne_id), jour: j, heure: HEURE.test(s(d.heure, 5)) ? s(d.heure, 5) : null, titre: sn(d.titre, 200) };
        if (!id) { v.type = d.type === "reparation" ? "reparation" : "autre"; if (!v.titre) return json({ error: "champs", message: "Écrivez ce qu'il faut faire." }, 400); }
      } else return json({ error: "table" }, 400);
      // Mission qui revient chaque semaine (jardin, piscine…) : 12 semaines créées d'un coup
      if (t === "taches" && !id && d.repeter) for (let k = 1; k < 12; k++) await sql`insert into llcfacile.conc_taches ${sql({ ...v, compte_id: cid, jour: new Date(Date.parse(v.jour) + k * 7 * 864e5).toISOString().slice(0, 10) })}`;
      const T = sql("llcfacile.conc_" + t);
      const [r] = id ? await sql`update ${T} set ${sql(v)} where id = ${id} and compte_id = ${cid} returning id` : await sql`insert into ${T} ${sql({ ...v, compte_id: cid })} returning id`;
      if (t === "reservations") await taches(cid, [r.id]);
      if (t === "biens" && id) {
        // Nouvelle personne ou nouvel horaire : appliqué aux tâches à venir
        await sql`update llcfacile.conc_taches set personne_id = case when type = 'menage' then ${v.menage_par}::uuid else ${v.accueil_par}::uuid end,
          heure = case when type = 'arrivee' then ${v.heure_arrivee} else ${v.heure_depart} end
          where bien_id = ${id} and reservation_id is not null and fait_le is null and envoye_le is null and jour >= current_date`;
      }
      return json({ ok: true, id: r.id });
    }

    if (action === "supprimer") {
      const t = s(b.table, 20);
      if (!["biens", "equipe", "reservations", "taches", "liens"].includes(t)) return json({ error: "table" }, 400);
      const x = await aMoi(t, b.id); if (!x) return json({ error: "introuvable" }, 404);
      if (t === "reservations" && x.uid && x.lien_id) return json({ error: "importee", message: "Cette réservation vient d'un site connecté : annulez-la sur ce site." }, 400);
      if (t === "liens") await sql`delete from llcfacile.conc_reservations where lien_id = ${x.id} and arrivee > current_date and montant_centimes = 0 and voyageur is null`;
      const ph = t === "biens" ? await sql`select path from llcfacile.conc_photos where tache_id in (select id from llcfacile.conc_taches where bien_id = ${x.id}) or souci_id in (select id from llcfacile.conc_soucis where bien_id = ${x.id})`
        : t === "taches" ? await sql`select path from llcfacile.conc_photos where tache_id = ${x.id}` : t === "reservations" ? await sql`select path from llcfacile.conc_photos where tache_id in (select id from llcfacile.conc_taches where reservation_id = ${x.id})` : [];
      await effacer(ph.map((p: any) => p.path));
      await sql`delete from ${sql("llcfacile.conc_" + t)} where id = ${x.id} and compte_id = ${cid}`;
      return json({ ok: true });
    }

    if (action === "tache") {
      const x = await aMoi("taches", b.id); if (!x) return json({ error: "introuvable" }, 404);
      if (typeof b.fait === "boolean") await sql`update llcfacile.conc_taches set fait_le = ${b.fait ? new Date() : null}, fait_par = null where id = ${x.id}`;
      if (b.envoye === true) await sql`update llcfacile.conc_taches set envoye_le = now() where id = ${x.id}`;
      return json({ ok: true });
    }

    if (action === "lien_ajouter") {
      const bien = await refOuNul("biens", b.bien_id), src = s(b.source, 20);
      if (!bien || !SOURCES.includes(src)) return json({ error: "champs", message: "Choisissez un bien et un site." }, 400);
      const u = s(b.url, 1000).replace(/^webcal:/i, "https:");
      if (!urlSure(u)) return json({ error: "url", message: "Ce lien n'est pas valable. Il doit commencer par https://" }, 400);
      if (u.includes("/calendrier/") && /llcfacile|llc-facile/.test(u)) return json({ error: "url", message: "C'est le lien de Gestion Conciergerie. Collez ici celui du site de réservation." }, 400);
      try { await telecharger(u); } catch (e) { return json({ error: "url", message: e instanceof Error && !/dns|fetch|connect|timed|network/i.test(e.message) ? e.message : "Ce site ne répond pas. Vérifiez le lien." }, 400); }
      const [l] = await sql`insert into llcfacile.conc_liens (compte_id, bien_id, source, url) values (${cid}, ${bien}, ${src}, ${u})
        on conflict (bien_id, source) do update set url = excluded.url, derniere_erreur = null returning *`;
      return json({ ok: true, resultat: await synchro(l) });
    }

    if (action === "synchroniser") {
      const ls = await sql`select * from llcfacile.conc_liens where compte_id = ${cid} ${b.auto ? sql`and (derniere_synchro is null or derniere_synchro < now() - interval '15 minutes')` : sql``} order by derniere_synchro nulls first`;
      const out = [], stop = Date.now() + 60_000;
      for (const l of ls) { out.push(await synchro(l)); if (Date.now() > stop) break; }
      return json({ ok: true, resultats: out });
    }

    if (action === "reverser") {
      const bien = await refOuNul("biens", b.bien_id), m = s(b.mois, 7); if (!bien || !MOIS.test(m)) return json({ error: "champs" }, 400);
      if (b.paye) await sql`insert into llcfacile.conc_reversements (bien_id, mois, compte_id) values (${bien}, ${m}, ${cid}) on conflict do nothing`;
      else await sql`delete from llcfacile.conc_reversements where bien_id = ${bien} and mois = ${m} and compte_id = ${cid}`;
      return json({ ok: true });
    }

    if (action === "lier_compta") {
      if (await trop(ip)) return json({ error: "bloque", message: "Trop d'essais. Réessayez dans 15 minutes." }, 429);
      const code = normCode(s(b.code, 60));
      const [k] = code.length >= 12 ? await sql`select id from llcfacile.compta_comptes where code_hash = ${await sha256(code)} and actif` : [];
      if (!k) { await rate(ip); return json({ error: "code", message: "Ce code Ma compta n'est pas reconnu." }, 400); }
      await sql`update llcfacile.conc_comptes set compta_compte_id = ${k.id} where id = ${cid}`;
      return json({ ok: true });
    }
    if (action === "delier_compta") { await sql`update llcfacile.conc_comptes set compta_compte_id = null where id = ${cid}`; return json({ ok: true }); }

    if (action === "envoyer_compta") {
      const m = s(b.mois, 7); if (!MOIS.test(m)) return json({ error: "champs" }, 400);
      if (!c.compta_compte_id) return json({ error: "compta", message: "Reliez d'abord Ma compta." }, 400);
      const [k] = await sql`select acces_jusqua, actif from llcfacile.compta_comptes where id = ${c.compta_compte_id}`;
      if (!k?.actif || iso(k.acces_jusqua) < today()) return json({ error: "compta", message: "Votre accès Ma compta est terminé. Contactez LLC Facile pour le renouveler." }, 400);
      const total = await commission(cid, m); if (total <= 0) return json({ error: "vide", message: "Aucune commission ce mois-ci : ajoutez les montants des réservations." }, 400);
      const [y, mm] = m.split("-").map(Number); const finMois = new Date(Date.UTC(y, mm, 0)).toISOString().slice(0, 10);
      const jour = finMois < today() ? finMois : m > today().slice(0, 7) ? `${m}-01` : today();
      await sql.begin(async (tx: any) => {
        await tx`insert into llcfacile.compta_operations (compte_id, date_op, sens, montant_centimes, devise, categorie, libelle, note, source, source_id)
          values (${c.compta_compte_id}, ${jour}, 'recette', ${total}, ${c.devise}, 'commissions', ${"Commission conciergerie " + m.split("-").reverse().join("/")}, 'Envoyé depuis Gestion Conciergerie', 'conciergerie', ${cid + ":" + m})
          on conflict (compte_id, source, source_id) where source_id is not null do update set montant_centimes = excluded.montant_centimes, date_op = excluded.date_op, maj_le = now()`;
        await tx`insert into llcfacile.conc_envois (compte_id, mois, montant_centimes) values (${cid}, ${m}, ${total})
          on conflict (compte_id, mois) do update set montant_centimes = excluded.montant_centimes, envoye_le = now()`;
      });
      return json({ ok: true, montant: total / 100 });
    }
    return json({ error: "action" }, 400);
  } catch (e) { console.error(action, e); return json({ error: "serveur", message: "Petit problème de notre côté. Réessayez dans un instant." }, 500); }
});

async function admin(req: Request, action: string, b: Record<string, any>, json: (x: unknown, st?: number) => Response) {
  const u = await fetch(`${URL_}/auth/v1/user`, { headers: { Authorization: req.headers.get("authorization") ?? "", apikey: ANON } });
  if (!u.ok) return json({ error: "non_connecte" }, 401);
  const [adm] = await sql`select 1 from llcfacile.admins where lower(email) = ${String((await u.json()).email ?? "").toLowerCase()}`;
  if (!adm) return json({ error: "acces_refuse" }, 403);
  const nouveau = async () => { const code = `CONC-${tirage(4)}-${tirage(4)}-${tirage(4)}`; return { code, hash: await sha256(normCode(code)) }; };
  if (action === "admin_liste") {
    return json({ ok: true, comptes: await sql`select c.id, c.societe, c.prenom, c.telephone, c.devise, c.code_indice, c.acces_jusqua, c.actif, c.demo, c.derniere_connexion,
      (select count(*)::int from llcfacile.conc_biens x where x.compte_id = c.id) as biens, (select count(*)::int from llcfacile.conc_reservations x where x.compte_id = c.id and x.statut = 'confirmee') as reservations
      from llcfacile.conc_comptes c order by c.created_at desc` });
  }
  if (action === "admin_creer") {
    const societe = s(b.societe, 150); if (!societe) return json({ error: "societe" }, 400);
    const { code, hash } = await nouveau();
    const [r] = await sql`insert into llcfacile.conc_comptes (societe, prenom, telephone, devise, code_hash, code_indice)
      values (${societe}, ${sn(b.prenom, 80)}, ${sn(b.telephone, 40)}, ${DEVISES.includes(b.devise) ? b.devise : "MAD"}, ${hash}, ${code.slice(-4)}) returning id, societe, prenom, telephone, acces_jusqua`;
    return json({ ok: true, compte: r, code });
  }
  const id = s(b.id, 40); if (!UUID.test(id)) return json({ error: "introuvable" }, 404);
  const [c] = await sql`select id, societe, prenom, telephone, acces_jusqua from llcfacile.conc_comptes where id = ${id}`;
  if (!c) return json({ error: "introuvable" }, 404);
  if (action === "admin_code") {
    const { code, hash } = await nouveau();
    await sql`update llcfacile.conc_comptes set code_hash = ${hash}, code_indice = ${code.slice(-4)} where id = ${id}`;
    await sql`delete from llcfacile.conc_sessions where compte_id = ${id}`;
    return json({ ok: true, compte: c, code });
  }
  if (action === "admin_ouvrir") return json({ ok: true, jeton: await ouvrir(id, "2 hours") });
  if (action === "admin_maj") {
    if (typeof b.actif === "boolean") await sql`update llcfacile.conc_comptes set actif = ${b.actif} where id = ${id}`;
    const d = s(b.acces_jusqua, 10); if (d) { if (!jourOk(d)) return json({ error: "date" }, 400); await sql`update llcfacile.conc_comptes set acces_jusqua = ${d} where id = ${id}`; }
    return json({ ok: true });
  }
  return json({ error: "action" }, 400);
}
