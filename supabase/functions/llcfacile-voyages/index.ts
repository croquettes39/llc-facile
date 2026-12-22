// Application « Gestion Voyages » de LLC Facile (llcfacile.com/voyages) — agences touristiques et agences de voyage, réservée aux clients LLC Facile.
// verify_jwt false : authentification maison (code VOYA-XXXX-XXXX-XXXX haché, sessions hachées, blocage après 8 erreurs / 15 min / IP).
// POST { action, … } en-tête x-jeton. Responsable : etat, enregistrer {type,id?,data,forcer?,repeter?,fois?}, supprimer {id}, fini {id,fini}, envoye {id}, presence {id,presence}, recu {id},
//   reglages, acces_creer {id}, acces_couper {id}, photos {id}, souci {id,regle}, lier_compta {code}, delier_compta, envoyer_compta {mois}
// Guides et chauffeurs : employe_connexion {lien}, puis e_etat, e_presence, e_encaisse, e_fini, e_annuler, e_souci (multipart). Une session d'employé n'ouvre AUCUNE autre action.
// Admin (compte présent dans llcfacile.admins) : admin_liste, admin_creer, admin_maj, admin_code, admin_ouvrir
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";
import { argentMois, repetitions, reste, valider } from "./modele.js";

const ORIGINS = ["https://llcfacile.com", "https://www.llcfacile.com", "https://llc-facile.vercel.app"];
const URL_ = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, BUCKET = "llcfacile-documents";
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const TYPES = ["equipe", "vehicule", "excursion", "depart", "resa", "dossier"], METIERS = ["tourisme", "voyage", "deux"], DEVISES = ["MAD", "EUR", "USD", "CHF"];
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && (ORIGINS.includes(o) || /^https:\/\/llc-facile-[a-z0-9-]+\.vercel\.app$/.test(o)) ? o : ORIGINS[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, x-jeton, apikey, authorization, x-client-info", Vary: "Origin",
});
const s = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : ""), sn = (v: unknown, max = 300) => s(v, max) || null;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, MOIS = /^\d{4}-(0[1-9]|1[0-2])$/;
const iso = (d: any) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10)), today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca" }).format(new Date());
const plus = (j: string, n: number) => new Date(Date.parse(j) + n * 864e5).toISOString().slice(0, 10);
const b64url = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const sha256 = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const SANS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", tirage = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => SANS[x % SANS.length]).join("");
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");
async function ouvrir(id: string, duree = "30 days", personne: string | null = null) {
  const jeton = b64url(); await sql`insert into llcfacile.voy_sessions (jeton_hash, compte_id, expire_le, personne_id) values (${await sha256(jeton)}, ${id}, now() + ${duree}::interval, ${personne})`; return jeton;
}
const trop = async (ip: string) => (await sql`select count(*)::int as n from llcfacile.voy_echecs where ip = ${ip} and at > now() - interval '15 minutes'`)[0].n >= 8;
async function rate(ip: string) { await sql`insert into llcfacile.voy_echecs (ip) values (${ip})`; await sql`delete from llcfacile.voy_echecs where at < now() - interval '1 day'`; await new Promise((r) => setTimeout(r, 700)); }
const store = (path: string, init: RequestInit = {}) => fetch(`${URL_}/storage/v1/${path}`, { ...init, headers: { Authorization: `Bearer ${SRV}`, apikey: SRV, ...(init.headers ?? {}) } });
async function signer(paths: string[]) {
  if (!paths.length) return [];
  const r = await store(`object/sign/${BUCKET}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 3600, paths }) });
  if (!r.ok) { console.error("signer", await r.text()); return []; }
  return (await r.json()).filter((x: any) => x.signedURL).map((x: any) => `${URL_}/storage/v1${x.signedURL}`);
}
const effacer = (paths: string[]) => paths.length ? store(`object/${BUCKET}`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefixes: paths }) }) : null;
async function deposer(cid: string, f: File) {
  if (f.size > 8 * 1024 * 1024) return null;
  const o = new Uint8Array(await f.arrayBuffer()); if (!(o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff)) return null;
  const path = `voyages/${cid}/${crypto.randomUUID()}.jpg`, r = await store(`object/${BUCKET}/${path}`, { method: "POST", headers: { "content-type": "image/jpeg", "x-upsert": "false" }, body: o });
  if (!r.ok) { console.error("photo", await r.text()); return null; } return path;
}
// Tous les objets du compte, rangés par type (les départs de plus de 400 jours restent en base mais ne sont plus envoyés)
async function objets(q: any, cid: string) {
  const l = await q`select id, type, data, cree_le from llcfacile.voy_objets o where compte_id = ${cid} and case type when 'depart' then data->>'jour' > ${plus(today(), -400)}
    when 'resa' then exists (select 1 from llcfacile.voy_objets d where d.id = o.parent_id and d.data->>'jour' > ${plus(today(), -400)}) else true end order by cree_le, id`;
  const t: any = { equipe: [], vehicule: [], excursion: [], depart: [], resa: [], dossier: [], souci: [] };
  for (const x of l) t[x.type].push({ ...x.data, id: x.id, cree_le: x.cree_le }); return t;
}
const sans = (o: any) => { const { id: _i, cree_le: _c, ...d } = o; return d; };

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b: Record<string, any>, form: FormData | null = null;
  try {
    if (Number(req.headers.get("content-length") ?? 0) > 9e6) return json({ error: "taille", message: "Cette photo est trop lourde." }, 413);
    if ((req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) { form = await req.formData(); b = { action: String(form.get("action") ?? "") }; } else b = await req.json();
    if (!b || typeof b !== "object") throw 0;
  } catch { return json({ error: "format" }, 400); }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?", action = s(b.action, 40);
  try {
    if (action.startsWith("admin_")) return await admin(req, action, b, json);
    if (action === "connexion") {
      if (await trop(ip)) return json({ error: "bloque" }, 429);
      const code = normCode(s(b.code, 60)), [c] = code.length >= 12 ? await sql`select id, actif from llcfacile.voy_comptes where code_hash = ${await sha256(code)}` : [];
      if (!c) { await rate(ip); return json({ error: "code" }, 401); }
      if (!c.actif) return json({ error: "inactif" }, 403);
      await sql`update llcfacile.voy_comptes set derniere_connexion = now() where id = ${c.id}`; await sql`delete from llcfacile.voy_sessions where expire_le < now()`;
      return json({ ok: true, jeton: await ouvrir(c.id) });
    }
    if (action === "employe_connexion") {
      if (await trop(ip)) return json({ error: "bloque" }, 429);
      const l = s(b.lien, 80), [p] = l.length >= 40 ? await sql`select a.personne_id, o.compte_id, c.actif from llcfacile.voy_acces a join llcfacile.voy_objets o on o.id = a.personne_id join llcfacile.voy_comptes c on c.id = o.compte_id where a.lien_hash = ${await sha256(l)}` : [];
      if (!p) { await rate(ip); return json({ error: "lien" }, 401); }
      if (!p.actif) return json({ error: "inactif" }, 403);
      return json({ ok: true, jeton: await ouvrir(p.compte_id, "180 days", p.personne_id) });
    }
    const jeton = req.headers.get("x-jeton") ?? "", jh = jeton ? await sha256(jeton) : "";
    const [c] = jeton ? await sql`select c.*, se.personne_id as pid from llcfacile.voy_sessions se join llcfacile.voy_comptes c on c.id = se.compte_id where se.jeton_hash = ${jh} and se.expire_le > now()` : [];
    if (!c) return json({ error: "non_connecte" }, 401);
    if (action === "deconnexion") { await sql`delete from llcfacile.voy_sessions where jeton_hash = ${jh}`; return json({ ok: true }); }
    if (!c.actif) return json({ error: "inactif" }, 403);
    const cid = c.id as string, ecriture = iso(c.acces_jusqua) >= today();
    if (c.pid) return await employe(c, c.pid, action, b, form, ecriture, json);
    if (form) return json({ error: "format" }, 400);
    const aMoi = async (id: unknown, type?: string) => { const i = s(id, 40); if (!UUID.test(i)) return null; const [x] = await sql`select id, type, data from llcfacile.voy_objets where id = ${i} and compte_id = ${cid} ${type ? sql`and type = ${type}` : sql``}`; return x ?? null; };

    if (action === "etat") {
      const t = await objets(sql, cid), ac = new Map((await sql`select a.personne_id, a.vu_le from llcfacile.voy_acces a join llcfacile.voy_objets o on o.id = a.personne_id where o.compte_id = ${cid}`).map((x: any) => [x.personne_id, x]));
      return json({ ok: true, ecriture, acces_jusqua: iso(c.acces_jusqua), compte: { societe: c.societe, prenom: c.prenom, devise: c.devise, telephone: c.telephone, metier: c.metier, licence: c.licence, contact: c.contact, compta: !!c.compta_compte_id, envois: c.envois },
        ...t, equipe: t.equipe.map((p: any) => ({ ...p, acces: ac.has(p.id), vu_le: (ac.get(p.id) as any)?.vu_le ?? null })), souci: t.souci.map((x: any) => ({ ...x, photos: (x.photos ?? []).length })) });
    }
    if (action === "photos") { const x = await aMoi(b.id, "souci"); return x ? json({ ok: true, photos: await signer(x.data.photos ?? []) }) : json({ error: "introuvable" }, 404); }
    if (action === "acces_couper") {
      const p = await aMoi(b.id, "equipe"); if (!p) return json({ error: "introuvable" }, 404);
      await sql`delete from llcfacile.voy_acces where personne_id = ${p.id}`; await sql`delete from llcfacile.voy_sessions where personne_id = ${p.id}`; return json({ ok: true });
    }
    if (!ecriture) return json({ error: "expire" }, 403);
    if (action === "acces_creer") {
      const p = await aMoi(b.id, "equipe"); if (!p) return json({ error: "introuvable" }, 404);
      const lien = b64url(); await sql`delete from llcfacile.voy_sessions where personne_id = ${p.id}`;
      await sql`insert into llcfacile.voy_acces (personne_id, lien_hash) values (${p.id}, ${await sha256(lien)}) on conflict (personne_id) do update set lien_hash = excluded.lien_hash, vu_le = null`;
      return json({ ok: true, lien });
    }
    if (action === "reglages") {
      await sql`update llcfacile.voy_comptes set telephone = ${sn(b.telephone, 40)}, contact = ${sn(b.contact, 150)}, licence = ${sn(b.licence, 60)}, metier = ${METIERS.includes(b.metier) ? b.metier : c.metier} where id = ${cid}`; return json({ ok: true });
    }
    if (action === "enregistrer") {
      const type = s(b.type, 20), id = s(b.id, 40); if (!TYPES.includes(type)) return json({ error: "type" }, 400);
      return await sql.begin(async (tx: any) => {
        await tx`select pg_advisory_xact_lock(hashtext(${cid}))`; // deux personnes ne peuvent pas prendre la dernière place en même temps
        const t = await objets(tx, cid), anc = id ? t[type].find((x: any) => x.id === id) : null; if (id && !anc) return json({ error: "introuvable", message: "Cet élément n'existe plus." }, 404);
        if (!id && Object.values(t).reduce((a: number, l: any) => a + l.length, 0) > 20000) return json({ error: "trop", message: "Votre espace est plein. Contactez LLC Facile." }, 400);
        const v = valider(type, b.data ?? {}, t, anc, !!b.forcer), ids: string[] = [];
        if (id) { await tx`update llcfacile.voy_objets set data = ${tx.json(v)}, parent_id = ${type === "resa" ? v.depart_id : null}, maj_le = now() where id = ${id}`; ids.push(id); }
        else {
          const js = type === "depart" && ["jour", "semaine"].includes(b.repeter) ? repetitions(v.jour, b.repeter, b.fois) : [null];
          for (const j of js) { const w = j ? valider(type, { ...b.data, jour: j }, t, null, !!b.forcer) : v; const [r] = await tx`insert into llcfacile.voy_objets (compte_id, type, parent_id, data) values (${cid}, ${type}, ${type === "resa" ? v.depart_id : null}, ${tx.json(w)}) returning id`; ids.push(r.id); }
        }
        return json({ ok: true, id: ids[0], ids });
      });
    }
    if (action === "supprimer") {
      const x = await aMoi(b.id); if (!x) return json({ error: "introuvable" }, 404);
      if (x.type === "excursion") { const [f] = await sql`select 1 from llcfacile.voy_objets where compte_id = ${cid} and type = 'depart' and data->>'excursion_id' = ${x.id} and data->>'jour' >= ${today()} limit 1`; if (f) return json({ error: "utilise", message: "Supprimez d'abord les prochains départs de cette excursion." }, 400); }
      const ph = x.type === "depart" ? (await sql`select data from llcfacile.voy_objets where parent_id = ${x.id} and type = 'souci'`).flatMap((o: any) => o.data.photos ?? []) : x.data.photos ?? [];
      await sql`delete from llcfacile.voy_objets where id = ${x.id}`; await effacer(ph); return json({ ok: true });
    }
    const maj = (id: string, d: any) => sql`update llcfacile.voy_objets set data = data || ${sql.json(d)}, maj_le = now() where id = ${id}`;
    if (action === "fini" || action === "envoye") {
      const x = await aMoi(b.id, "depart"); if (!x) return json({ error: "introuvable" }, 404);
      await maj(x.id, action === "envoye" ? { envoye: true } : { fini_le: b.fini ? new Date().toISOString() : null, fini_par: null }); return json({ ok: true });
    }
    if (action === "presence") { const x = await aMoi(b.id, "resa"); if (!x) return json({ error: "introuvable" }, 404); await maj(x.id, { presence: ["venu", "absent"].includes(b.presence) ? b.presence : null }); return json({ ok: true }); }
    if (action === "recu") { const x = await aMoi(b.id, "resa"); if (!x?.data.encaisse) return json({ error: "introuvable" }, 404); await maj(x.id, { encaisse: { ...x.data.encaisse, recu_le: new Date().toISOString() } }); return json({ ok: true }); }
    if (action === "souci") { const x = await aMoi(b.id, "souci"); if (!x) return json({ error: "introuvable" }, 404); await maj(x.id, { regle_le: b.regle ? new Date().toISOString() : null }); return json({ ok: true }); }
    if (action === "lier_compta") {
      if (await trop(ip)) return json({ error: "bloque", message: "Trop d'essais. Réessayez dans 15 minutes." }, 429);
      const code = normCode(s(b.code, 60)), [k] = code.length >= 12 ? await sql`select id from llcfacile.compta_comptes where code_hash = ${await sha256(code)} and actif` : [];
      if (!k) { await rate(ip); return json({ error: "code", message: "Ce code Ma compta n'est pas reconnu." }, 400); }
      await sql`update llcfacile.voy_comptes set compta_compte_id = ${k.id} where id = ${cid}`; return json({ ok: true });
    }
    if (action === "delier_compta") { await sql`update llcfacile.voy_comptes set compta_compte_id = null where id = ${cid}`; return json({ ok: true }); }
    if (action === "envoyer_compta") {
      const m = s(b.mois, 7); if (!MOIS.test(m)) return json({ error: "champs" }, 400);
      const [k] = c.compta_compte_id ? await sql`select acces_jusqua, actif from llcfacile.compta_comptes where id = ${c.compta_compte_id}` : [];
      if (!k) return json({ error: "compta", message: "Reliez d'abord Ma compta." }, 400);
      if (!k.actif || iso(k.acces_jusqua) < today()) return json({ error: "compta", message: "Votre accès Ma compta est terminé. Contactez LLC Facile pour le renouveler." }, 400);
      const { total } = argentMois(await objets(sql, cid), m, c.metier); if (total <= 0) return json({ error: "vide", message: "Aucune recette ce mois-ci." }, 400);
      const [y, mm] = m.split("-").map(Number), fin = new Date(Date.UTC(y, mm, 0)).toISOString().slice(0, 10), jour = fin < today() ? fin : m > today().slice(0, 7) ? `${m}-01` : today();
      await sql.begin(async (tx: any) => {
        await tx`insert into llcfacile.compta_operations (compte_id, date_op, sens, montant_centimes, devise, categorie, libelle, note, source, source_id)
          values (${c.compta_compte_id}, ${jour}, 'recette', ${Math.round(total * 100)}, ${c.devise}, 'services', ${"Voyages et excursions " + m.split("-").reverse().join("/")}, 'Envoyé depuis Gestion Voyages, après les commissions des plateformes', 'voyages', ${cid + ":" + m})
          on conflict (compte_id, source, source_id) where source_id is not null do update set montant_centimes = excluded.montant_centimes, date_op = excluded.date_op, maj_le = now()`;
        await tx`update llcfacile.voy_comptes set envois = envois || ${tx.json({ [m]: total })} where id = ${cid}`;
      });
      return json({ ok: true, montant: total });
    }
    return json({ error: "action" }, 400);
  } catch (e: any) {
    if (e?.err) return json({ error: e.err, message: e.message }, e.err === "conflit" ? 409 : 400);
    console.error(action, e); return json({ error: "serveur", message: "Petit problème de notre côté. Réessayez dans un instant." }, 500);
  }
});

// Guide ou chauffeur : seulement SES départs (3 jours avant, 30 après). Il voit les clients à prendre et ce qui reste à encaisser, jamais les prix, les commissions ni les dossiers.
async function employe(c: any, pid: string, action: string, b: Record<string, any>, form: FormData | null, ecriture: boolean, json: (x: unknown, st?: number) => Response) {
  const cid = c.id, t = await objets(sql, cid), moi = t.equipe.find((p: any) => p.id === pid), a = today();
  const miens = t.depart.filter((d: any) => (d.guide_id === pid || d.chauffeur_id === pid) && d.jour >= plus(a, -3) && d.jour <= plus(a, 30));
  if (action === "e_etat") {
    await sql`update llcfacile.voy_acces set vu_le = now() where personne_id = ${pid}`;
    const nom = (l: any[], id: string) => l.find((x) => x.id === id)?.nom ?? null;
    return json({ ok: true, ecriture, prenom: moi?.nom ?? "", societe: c.societe, telephone: c.telephone, devise: c.devise, departs: miens.sort((x: any, y: any) => (x.jour + x.heure).localeCompare(y.jour + y.heure)).map((d: any) => ({
      id: d.id, nom: d.nom, lieu: d.lieu, jour: d.jour, heure: d.heure, note: d.note, consignes: t.excursion.find((x: any) => x.id === d.excursion_id)?.consignes ?? null, guide: nom(t.equipe, d.guide_id), chauffeur: nom(t.equipe, d.chauffeur_id), vehicule: nom(t.vehicule, d.vehicule_id), fini_le: d.fini_le,
      soucis: t.souci.filter((x: any) => x.depart_id === d.id).length,
      clients: t.resa.filter((r: any) => r.depart_id === d.id).sort((x: any, y: any) => (x.heure_ramassage ?? "99").localeCompare(y.heure_ramassage ?? "99")).map((r: any) => ({ id: r.id, client: r.client, telephone: r.telephone, langue: r.langue, adultes: r.adultes, enfants: r.enfants, ramassage: r.ramassage, heure: r.heure_ramassage, note: r.note, presence: r.presence, reste: reste(r), encaisse: r.encaisse?.montant ?? 0 })) })) });
  }
  if (!ecriture) return json({ error: "expire" }, 403);
  const id = String((form ? form.get("id") : b.id) ?? ""), introuvable = () => json({ error: "introuvable" }, 404), maj = (i: string, d: any) => sql`update llcfacile.voy_objets set data = data || ${sql.json(d)}, maj_le = now() where id = ${i} and compte_id = ${cid}`;
  if (action === "e_presence" || action === "e_encaisse") {
    const r = t.resa.find((x: any) => x.id === id && miens.some((d: any) => d.id === x.depart_id)); if (!r) return introuvable();
    if (action === "e_presence") await maj(r.id, { presence: ["venu", "absent"].includes(b.presence) ? b.presence : null });
    else if (b.annuler) { if (!r.encaisse || r.encaisse.par !== pid || r.encaisse.recu_le) return json({ error: "deja" }, 400); await maj(r.id, { encaisse: null }); }
    else { const n = reste(r); if (n > 0 && !r.encaisse) await maj(r.id, { encaisse: { montant: n, par: pid, le: new Date().toISOString() }, presence: "venu" }); }
    return json({ ok: true });
  }
  const d = miens.find((x: any) => x.id === id); if (!d) return introuvable();
  if (action === "e_fini") { await maj(d.id, { fini_le: d.fini_le ?? new Date().toISOString(), fini_par: pid }); return json({ ok: true }); }
  if (action === "e_annuler") { await maj(d.id, { fini_le: null, fini_par: null }); return json({ ok: true }); }
  if (action === "e_souci" && form) {
    if (t.souci.filter((x: any) => x.personne_id === pid && Date.parse(x.cree_le) > Date.now() - 864e5).length >= 40) return json({ error: "trop" }, 429);
    const f = form.get("photo"), texte = String(form.get("texte") ?? "").trim().slice(0, 1000); let path: string | null = null;
    if (f instanceof File && f.size) { path = await deposer(cid, f); if (!path) return json({ error: "photo" }, 400); }
    if (!path && !texte) return json({ error: "champs" }, 400);
    await sql`insert into llcfacile.voy_objets (compte_id, type, parent_id, data) values (${cid}, 'souci', ${d.id}, ${sql.json({ depart_id: d.id, personne_id: pid, texte: texte || null, photos: path ? [path] : [], regle_le: null })})`;
    return json({ ok: true });
  }
  return json({ error: "action" }, 400);
}

async function admin(req: Request, action: string, b: Record<string, any>, json: (x: unknown, st?: number) => Response) {
  const u = await fetch(`${URL_}/auth/v1/user`, { headers: { Authorization: req.headers.get("authorization") ?? "", apikey: ANON } });
  if (!u.ok) return json({ error: "non_connecte" }, 401);
  const [adm] = await sql`select 1 from llcfacile.admins where lower(email) = ${String((await u.json()).email ?? "").toLowerCase()}`; if (!adm) return json({ error: "acces_refuse" }, 403);
  const nouveau = async () => { const code = `VOYA-${tirage(4)}-${tirage(4)}-${tirage(4)}`; return { code, hash: await sha256(normCode(code)) }; };
  if (action === "admin_liste") return json({ ok: true, comptes: await sql`select c.id, c.societe, c.prenom, c.telephone, c.devise, c.metier, c.code_indice, c.acces_jusqua, c.actif, c.derniere_connexion,
    (select count(*)::int from llcfacile.voy_objets o where o.compte_id = c.id and o.type = 'depart') as departs, (select count(*)::int from llcfacile.voy_objets o where o.compte_id = c.id and o.type = 'resa') as resas, (select count(*)::int from llcfacile.voy_objets o where o.compte_id = c.id and o.type = 'dossier') as dossiers from llcfacile.voy_comptes c order by c.created_at desc` });
  if (action === "admin_creer") {
    const societe = s(b.societe, 150); if (!societe) return json({ error: "societe" }, 400); const { code, hash } = await nouveau();
    const [r] = await sql`insert into llcfacile.voy_comptes (societe, prenom, telephone, devise, metier, code_hash, code_indice) values (${societe}, ${sn(b.prenom, 80)}, ${sn(b.telephone, 40)}, ${DEVISES.includes(b.devise) ? b.devise : "MAD"}, ${METIERS.includes(b.metier) ? b.metier : "tourisme"}, ${hash}, ${code.slice(-4)}) returning id, societe, prenom, telephone, acces_jusqua`;
    return json({ ok: true, compte: r, code });
  }
  const id = s(b.id, 40), [c] = UUID.test(id) ? await sql`select id, societe, prenom, telephone, acces_jusqua from llcfacile.voy_comptes where id = ${id}` : []; if (!c) return json({ error: "introuvable" }, 404);
  if (action === "admin_code") {
    const { code, hash } = await nouveau(); await sql`update llcfacile.voy_comptes set code_hash = ${hash}, code_indice = ${code.slice(-4)} where id = ${id}`;
    await sql`delete from llcfacile.voy_sessions where compte_id = ${id} and personne_id is null`; return json({ ok: true, compte: c, code });
  }
  if (action === "admin_ouvrir") return json({ ok: true, jeton: await ouvrir(id, "2 hours") });
  if (action === "admin_maj") {
    if (typeof b.actif === "boolean") await sql`update llcfacile.voy_comptes set actif = ${b.actif} where id = ${id}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s(b.acces_jusqua, 10))) await sql`update llcfacile.voy_comptes set acces_jusqua = ${s(b.acces_jusqua, 10)} where id = ${id}`; return json({ ok: true });
  }
  return json({ error: "action" }, 400);
}
