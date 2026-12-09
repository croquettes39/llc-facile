// API du panel admin LLC Facile (llcfacile.com/admin).
// Accès : utilisateur Supabase Auth connecté ET dont l'e-mail figure dans llcfacile.admins.
// POST JSON { action, ... }
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const BUCKET = "llcfacile-documents";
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
const refOk = (r: string) => /^LLC-\d{6}-[A-Z0-9]{6}$/.test(r);
// --- Apporteurs : code, mot de passe ---
const b64url = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hashMdp(mdp: string, sel: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(mdp), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(sel), iterations: 100000 }, key, 256);
  return b64url(new Uint8Array(bits));
}
const SANS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans 0/O, 1/I/L
const tirage = (n: number, alpha = SANS) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => alpha[x % alpha.length]).join("");
const nouveauMdp = () => tirage(4, "abcdefghjkmnpqrstuvwxyz") + "-" + tirage(4, "23456789");
async function poserMdp(id: string) {
  const mdp = nouveauMdp();
  const sel = b64url(crypto.getRandomValues(new Uint8Array(16)));
  await sql`update llcfacile.apporteurs set mdp_hash = ${await hashMdp(mdp, sel)}, mdp_sel = ${sel}, echecs = 0, bloque_jusqua = null where id = ${id}`;
  await sql`delete from llcfacile.apporteur_sessions where apporteur_id = ${id}`;
  return mdp;
}
// --- Application « Ma compta » : codes d'accès des clients ---
async function sha256(t: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const codeCompta = () => `LLCF-${tirage(4)}-${tirage(4)}-${tirage(4)}`;
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");
const DEVISES = ["USD", "EUR", "MAD", "CHF"];
const AP_CHAMPS = ["civilite", "prenom", "nom", "telephone", "email", "cin", "lieu_naissance", "nationalite", "adresse", "code_postal", "ville", "pays", "statut_juridique", "if_ice", "mode_paiement", "rib", "notes"];
function champsAp(b: Record<string, any>) {
  const o: Record<string, unknown> = {};
  for (const k of AP_CHAMPS) if (b[k] !== undefined) o[k] = s(b[k], k === "notes" ? 4000 : 250) || null;
  for (const k of ["date_naissance", "date_debut"]) if (b[k] !== undefined) o[k] = /^\d{4}-\d{2}-\d{2}$/.test(s(b[k], 10)) ? s(b[k], 10) : null;
  if (b.actif !== undefined) o.actif = !!b.actif;
  if (b.commissions && typeof b.commissions === "object") {
    const c: Record<string, number> = {};
    for (const k of ["ultimate", "ultimate_launch", "premium", "itin"]) c[k] = Math.max(0, Math.round(Number(b.commissions[k]) || 0));
    o.commissions = sql.json(c);
  }
  return o;
}

const store = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_}/storage/v1/${path}`, { ...init, headers: { Authorization: `Bearer ${SRV}`, apikey: SRV, "content-type": "application/json", ...(init.headers ?? {}) } });

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });

  // Qui est connecté ?
  const auth = req.headers.get("authorization") ?? "";
  const u = await fetch(`${URL_}/auth/v1/user`, { headers: { Authorization: auth, apikey: ANON } });
  if (!u.ok) return json({ error: "non_connecte" }, 401);
  const user = await u.json();
  const email = String(user.email ?? "").toLowerCase();
  const [adm] = await sql`select email from llcfacile.admins where lower(email) = ${email}`;
  if (!adm) return json({ error: "acces_refuse" }, 403);

  let b: Record<string, any>;
  try { b = await req.json(); } catch { return json({ error: "format" }, 400); }
  const ref = s(b.reference, 40);

  switch (b.action) {
    case "moi":
      return json({ ok: true, email });

    case "liste": {
      const rows = await sql`
        select c.reference, c.created_at, c.statut, c.formule, c.option_itin, c.prenom, c.nom, c.pays_residence, c.email, c.telephone,
               c.nom_societe_1, c.nom_retenu, c.paye_le, c.itin_paye_le, c.paiement_mode, c.acompte_paye_le, c.solde_paye_le, c.montant_total, c.devise, c.langue, c.demarrage_immediat,
               c.source, c.finalise_le, (select a.code from llcfacile.apporteurs a where a.id = c.apporteur_id) as apporteur_code,
               (select count(*) from llcfacile.etapes e where e.reference = c.reference and e.fait) as etapes_faites,
               (select max(e.maj_le) from llcfacile.etapes e where e.reference = c.reference) as derniere_action
        from llcfacile.commandes c order by c.created_at desc limit 500`;
      const [m] = await sql`select count(*)::int as n from llcfacile.messages where not traite`;
      return json({ ok: true, commandes: rows, messages_non_traites: m.n });
    }

    case "dossier": {
      if (!refOk(ref)) return json({ error: "reference" }, 400);
      const [c] = await sql`select * from llcfacile.commandes where reference = ${ref}`;
      if (!c) return json({ error: "introuvable" }, 404);
      const etapes = await sql`select cle, fait, fait_le, note, maj_par, maj_le from llcfacile.etapes where reference = ${ref}`;
      const paiements = await sql`select created_at, montant_centimes, devise, type, email from llcfacile.paiements where reference = ${ref} order by created_at`;
      const l = await store(`object/list/${BUCKET}`, { method: "POST", body: JSON.stringify({ prefix: `${ref}/`, limit: 100 }) });
      const top = l.ok ? await l.json() : [];
      const l2 = await store(`object/list/${BUCKET}`, { method: "POST", body: JSON.stringify({ prefix: `${ref}/livrables/`, limit: 100 }) });
      const liv = l2.ok ? await l2.json() : [];
      const fichiers = [
        ...top.filter((f: any) => f.id).map((f: any) => ({ path: `${ref}/${f.name}`, nom: f.name, taille: f.metadata?.size ?? null, type: "client" })),
        ...liv.filter((f: any) => f.id).map((f: any) => ({ path: `${ref}/livrables/${f.name}`, nom: f.name, taille: f.metadata?.size ?? null, type: "livrable" })),
      ];
      const [apporteur] = c.apporteur_id ? await sql`select id, code, prenom, nom, telephone from llcfacile.apporteurs where id = ${c.apporteur_id}` : [null];
      const apporteurs = await sql`select id, code, prenom, nom from llcfacile.apporteurs order by prenom`;
      const commissions = await sql`select id, type, montant_dh, statut, echeance, payee_le from llcfacile.commissions where reference = ${ref}`;
      return json({ ok: true, commande: c, etapes, paiements, fichiers, apporteur, apporteurs, commissions });
    }

    case "etape": {
      if (!refOk(ref)) return json({ error: "reference" }, 400);
      const cle = s(b.cle, 60);
      if (!/^[a-z0-9_]+$/.test(cle)) return json({ error: "cle" }, 400);
      const fait = !!b.fait;
      const note = b.note === undefined ? null : s(b.note, 2000);
      await sql`
        insert into llcfacile.etapes (reference, cle, fait, fait_le, note, maj_par, maj_le)
        values (${ref}, ${cle}, ${fait}, ${fait ? sql`now()` : null}, ${note}, ${email}, now())
        on conflict (reference, cle) do update set
          fait = excluded.fait,
          fait_le = case when excluded.fait and not llcfacile.etapes.fait then now() when not excluded.fait then null else llcfacile.etapes.fait_le end,
          note = coalesce(${note}, llcfacile.etapes.note),
          maj_par = excluded.maj_par, maj_le = now()`;
      return json({ ok: true });
    }

    case "maj": {
      if (!refOk(ref)) return json({ error: "reference" }, 400);
      const champs: Record<string, unknown> = {};
      if (b.statut !== undefined) {
        if (!["nouvelle", "acompte", "payee", "en_cours", "terminee", "annulee"].includes(b.statut)) return json({ error: "statut" }, 400);
        champs.statut = b.statut;
      }
      if (b.notes_internes !== undefined) champs.notes_internes = s(b.notes_internes, 8000) || null;
      if (b.nom_retenu !== undefined) champs.nom_retenu = s(b.nom_retenu, 160) || null;
      if (b.ein !== undefined) champs.ein = s(b.ein, 20) || null;
      if (b.date_creation_llc !== undefined) champs.date_creation_llc = /^\d{4}-\d{2}-\d{2}$/.test(s(b.date_creation_llc, 10)) ? s(b.date_creation_llc, 10) : null;
      if (!Object.keys(champs).length) return json({ error: "rien" }, 400);
      await sql`update llcfacile.commandes set ${sql(champs)} where reference = ${ref}`;
      if (champs.statut === "annulee") await sql`update llcfacile.commissions set statut = 'annulee', note = coalesce(note || ' · ', '') || 'Commande annulée' where reference = ${ref} and statut = 'due'`;
      return json({ ok: true });
    }

    // Paiement en 2 fois : lien du solde envoyé, ou solde payé autrement (marqué à la main)
    case "solde_envoye": {
      if (!refOk(ref)) return json({ error: "reference" }, 400);
      await sql`update llcfacile.commandes set solde_lien_envoye_le = now() where reference = ${ref}`;
      return json({ ok: true });
    }
    case "solde_paye": {
      if (!refOk(ref)) return json({ error: "reference" }, 400);
      const [c] = await sql`update llcfacile.commandes set solde_paye_le = coalesce(solde_paye_le, now()), paye_le = coalesce(paye_le, now()),
        statut = case when statut in ('nouvelle', 'acompte') then 'payee' else statut end
        where reference = ${ref} returning apporteur_id, formule`;
      if (!c) return json({ error: "introuvable" }, 404);
      if (c.apporteur_id) {
        const [ap] = await sql`select id, commissions, date_debut from llcfacile.apporteurs where id = ${c.apporteur_id}`;
        if (ap) await sql`insert into llcfacile.commissions (apporteur_id, reference, type, montant_dh, client_paye_le, echeance)
          values (${ap.id}, ${ref}, 'formule', ${Number(ap.commissions?.[c.formule] ?? 0)}, now(), llcfacile.prochaine_echeance(${ap.date_debut}::date, now()))
          on conflict (reference, type) do nothing`;
      }
      return json({ ok: true });
    }

    case "lien_fichier": {
      const path = s(b.path, 300);
      if (!refOk(path.split("/")[0]) || path.includes("..")) return json({ error: "chemin" }, 400);
      const r = await store(`object/sign/${BUCKET}/${path}`, { method: "POST", body: JSON.stringify({ expiresIn: 300 }) });
      const d = await r.json();
      if (!r.ok) return json({ error: "lien" }, 500);
      return json({ ok: true, url: `${URL_}/storage/v1${d.signedURL}` });
    }

    case "depot_fichier": {
      if (!refOk(ref)) return json({ error: "reference" }, 400);
      const nom = s(b.nom, 120).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-");
      if (!nom || !/\.(pdf|jpg|jpeg|png|webp|docx?)$/i.test(nom)) return json({ error: "nom" }, 400);
      const path = `${ref}/livrables/${nom}`;
      const r = await store(`object/upload/sign/${BUCKET}/${path}`, { method: "POST", headers: { "x-upsert": "true" }, body: "{}" });
      const d = await r.json();
      if (!r.ok) return json({ error: "depot" }, 500);
      return json({ ok: true, url: `${URL_}/storage/v1${d.url}`, path });
    }

    case "messages": {
      const rows = await sql`select id, created_at, langue, nom, email, telephone, sujet, message, traite from llcfacile.messages order by created_at desc limit 200`;
      return json({ ok: true, messages: rows });
    }

    case "message_traite": {
      const id = s(b.id, 40);
      await sql`update llcfacile.messages set traite = ${!!b.traite} where id = ${id}`;
      return json({ ok: true });
    }

    case "chat": {
      const rows = await sql`select created_at, session, langue, question, reponse from llcfacile.chat order by created_at desc limit 200`;
      return json({ ok: true, chat: rows });
    }

    // ---------------- Apporteurs d'affaires ----------------
    case "ap_liste": {
      const rows = await sql`
        select a.id, a.code, a.actif, a.prenom, a.nom, a.telephone, a.email, a.date_debut, a.ref_contrat, a.commissions, a.derniere_connexion,
               (a.mdp_hash is not null) as a_mdp,
               (select count(*)::int from llcfacile.commandes c where c.apporteur_id = a.id) as clients,
               (select count(*)::int from llcfacile.commandes c where c.apporteur_id = a.id and c.paye_le is not null) as payes,
               (select coalesce(sum(montant_dh), 0)::int from llcfacile.commissions co where co.apporteur_id = a.id and co.statut = 'due') as du_dh,
               (select coalesce(sum(montant_dh), 0)::int from llcfacile.commissions co where co.apporteur_id = a.id and co.statut = 'due' and co.echeance <= (now() at time zone 'Africa/Casablanca')::date) as a_verser_dh,
               (select coalesce(sum(montant_dh), 0)::int from llcfacile.commissions co where co.apporteur_id = a.id and co.statut = 'payee') as paye_dh
        from llcfacile.apporteurs a order by a.actif desc, a.created_at desc`;
      return json({ ok: true, apporteurs: rows });
    }

    case "ap_creer": {
      const o = champsAp(b);
      if (!o.prenom || !o.nom) return json({ error: "nom" }, 400);
      const base = String(o.prenom).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 8) || "AP";
      const annee = new Date().getFullYear();
      const [{ n }] = await sql`select count(*)::int + 1 as n from llcfacile.apporteurs where ref_contrat like ${"AA-" + annee + "-%"}`;
      let row: any = null;
      for (let i = 0; i < 5 && !row; i++) {
        try {
          [row] = await sql`insert into llcfacile.apporteurs ${sql({ ...o, code: `${base}-${tirage(4)}`, ref_contrat: `AA-${annee}-${String(n + i).padStart(3, "0")}` })} returning *`;
        } catch (e) { if (i === 4) { console.error(e); return json({ error: "base" }, 500); } }
      }
      const mdp = await poserMdp(row.id);
      return json({ ok: true, id: row.id, code: row.code, ref_contrat: row.ref_contrat, mdp });
    }

    case "ap_detail": {
      const id = s(b.id, 40);
      const [a] = await sql`select * from llcfacile.apporteurs where id = ${id}`;
      if (!a) return json({ error: "introuvable" }, 404);
      delete a.mdp_hash; delete a.mdp_sel;
      const clients = await sql`select reference, created_at, prenom, nom, formule, option_itin, statut, source, finalise_le, paye_le, itin_paye_le
        from llcfacile.commandes where apporteur_id = ${id} order by created_at desc`;
      const commissions = await sql`select co.*, c.prenom, c.nom, c.formule from llcfacile.commissions co
        join llcfacile.commandes c on c.reference = co.reference where co.apporteur_id = ${id} order by co.echeance nulls last, co.created_at`;
      const l = await store(`object/list/${BUCKET}`, { method: "POST", body: JSON.stringify({ prefix: `apporteurs/${id}/`, limit: 100 }) });
      const docs = (l.ok ? await l.json() : []).filter((f: any) => f.id).map((f: any) => ({ path: `apporteurs/${id}/${f.name}`, nom: f.name, date: f.created_at }));
      const dates = await sql`select (${a.date_debut}::date + 15 * n)::date as d from generate_series(1, 400) n
        where ${a.date_debut}::date + 15 * n >= (now() at time zone 'Africa/Casablanca')::date - 45 limit 6`;
      return json({ ok: true, apporteur: a, clients, commissions, documents: docs, dates: dates.map((x: any) => x.d) });
    }

    case "ap_maj": {
      const id = s(b.id, 40);
      const o = champsAp(b);
      if (!Object.keys(o).length) return json({ error: "rien" }, 400);
      await sql`update llcfacile.apporteurs set ${sql(o)} where id = ${id}`;
      if (o.actif === false) await sql`delete from llcfacile.apporteur_sessions where apporteur_id = ${id}`;
      return json({ ok: true });
    }

    case "ap_mdp": {
      const id = s(b.id, 40);
      const [a] = await sql`select id from llcfacile.apporteurs where id = ${id}`;
      if (!a) return json({ error: "introuvable" }, 404);
      return json({ ok: true, mdp: await poserMdp(id) });
    }

    case "ap_doc_depot": {
      const id = s(b.id, 40);
      const nom = s(b.nom, 120).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-");
      if (!/^[0-9a-f-]{36}$/.test(id) || !nom || !/\.(pdf|jpg|jpeg|png|docx?|xlsx)$/i.test(nom)) return json({ error: "nom" }, 400);
      const path = `apporteurs/${id}/${nom}`;
      const r = await store(`object/upload/sign/${BUCKET}/${path}`, { method: "POST", headers: { "x-upsert": "true" }, body: "{}" });
      const d = await r.json();
      if (!r.ok) return json({ error: "depot" }, 500);
      return json({ ok: true, url: `${URL_}/storage/v1${d.url}`, path });
    }

    case "ap_doc_lien": {
      const path = s(b.path, 300);
      if (!/^apporteurs\/[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/.test(path)) return json({ error: "chemin" }, 400);
      const r = await store(`object/sign/${BUCKET}/${path}`, { method: "POST", body: JSON.stringify({ expiresIn: 300 }) });
      const d = await r.json();
      if (!r.ok) return json({ error: "lien" }, 500);
      return json({ ok: true, url: `${URL_}/storage/v1${d.signedURL}` });
    }

    case "ap_doc_suppr": {
      const path = s(b.path, 300);
      if (!/^apporteurs\/[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/.test(path)) return json({ error: "chemin" }, 400);
      await store(`object/${BUCKET}`, { method: "DELETE", body: JSON.stringify({ prefixes: [path] }) });
      return json({ ok: true });
    }

    // ---------------- Candidatures (formulaire « Devenir apporteur ») ----------------
    case "cand_liste": {
      const rows = await sql`select id, created_at, statut, prenom, nom, telephone, email, ville, pays, disponibilite, apporteur_id
        from llcfacile.candidatures order by (statut = 'nouvelle') desc, created_at desc limit 300`;
      return json({ ok: true, candidatures: rows });
    }

    case "cand_detail": {
      const id = s(b.id, 40);
      if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "id" }, 400);
      const [c] = await sql`select * from llcfacile.candidatures where id = ${id}`;
      if (!c) return json({ error: "introuvable" }, 404);
      const liens: Record<string, string> = {};
      for (const k of ["piece_recto_path", "piece_verso_path"]) {
        if (!c[k]) continue;
        const r = await store(`object/sign/${BUCKET}/${c[k]}`, { method: "POST", body: JSON.stringify({ expiresIn: 600 }) });
        if (r.ok) liens[k] = `${URL_}/storage/v1${(await r.json()).signedURL}`;
      }
      return json({ ok: true, candidature: c, liens });
    }

    case "cand_maj": {
      const id = s(b.id, 40);
      const o: Record<string, unknown> = {};
      if (b.statut !== undefined) {
        if (!["nouvelle", "acceptee", "refusee"].includes(b.statut)) return json({ error: "statut" }, 400);
        o.statut = b.statut;
      }
      if (b.notes !== undefined) o.notes = s(b.notes, 4000) || null;
      if (!Object.keys(o).length) return json({ error: "rien" }, 400);
      await sql`update llcfacile.candidatures set ${sql(o)} where id = ${id}`;
      return json({ ok: true });
    }

    case "cand_accepter": {
      // Crée l'apporteur à partir de la candidature, copie la pièce d'identité dans sa fiche, renvoie code + mot de passe
      const id = s(b.id, 40);
      const [c] = await sql`select * from llcfacile.candidatures where id = ${id}`;
      if (!c) return json({ error: "introuvable" }, 404);
      if (c.apporteur_id) return json({ error: "deja", apporteur_id: c.apporteur_id }, 409);
      const debut = /^\d{4}-\d{2}-\d{2}$/.test(s(b.date_debut, 10)) ? s(b.date_debut, 10) : new Date().toISOString().slice(0, 10);
      const o: Record<string, unknown> = {
        civilite: c.civilite, prenom: c.prenom, nom: c.nom, telephone: c.telephone, email: c.email,
        cin: [c.type_piece, c.numero_piece].filter(Boolean).join(" n° ") || null, date_naissance: c.date_naissance, lieu_naissance: c.lieu_naissance,
        nationalite: c.nationalite, adresse: c.adresse, code_postal: c.code_postal, ville: c.ville, pays: c.pays,
        statut_juridique: c.statut_juridique, if_ice: c.if_ice, mode_paiement: c.mode_paiement, rib: c.rib, date_debut: debut,
        notes: `Candidature du ${new Date(c.created_at).toLocaleDateString("fr-FR")}.` + (c.experience ? ` Expérience : ${c.experience}` : "") + (c.disponibilite ? ` Disponibilité : ${c.disponibilite}` : ""),
        commissions: sql.json({ ultimate: 1700, ultimate_launch: 2600, premium: 3800, itin: 0 }),
      };
      const base = String(c.prenom).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 8) || "AP";
      const annee = new Date().getFullYear();
      const [{ n }] = await sql`select count(*)::int + 1 as n from llcfacile.apporteurs where ref_contrat like ${"AA-" + annee + "-%"}`;
      let row: any = null;
      for (let i = 0; i < 5 && !row; i++) {
        try {
          [row] = await sql`insert into llcfacile.apporteurs ${sql({ ...o, code: `${base}-${tirage(4)}`, ref_contrat: `AA-${annee}-${String(n + i).padStart(3, "0")}` })} returning *`;
        } catch (e) { if (i === 4) { console.error(e); return json({ error: "base" }, 500); } }
      }
      for (const k of ["piece_recto_path", "piece_verso_path"]) {
        if (!c[k]) continue;
        const nom = String(c[k]).split("/").pop();
        await store(`object/copy`, { method: "POST", body: JSON.stringify({ bucketId: BUCKET, sourceKey: c[k], destinationKey: `apporteurs/${row.id}/${nom}` }) });
      }
      await sql`update llcfacile.candidatures set statut = 'acceptee', apporteur_id = ${row.id} where id = ${id}`;
      const mdp = await poserMdp(row.id);
      return json({ ok: true, id: row.id, code: row.code, ref_contrat: row.ref_contrat, mdp });
    }

    case "com_maj": {
      const id = Number(b.id);
      const o: Record<string, unknown> = {};
      if (b.statut !== undefined) {
        if (!["due", "payee", "annulee"].includes(b.statut)) return json({ error: "statut" }, 400);
        o.statut = b.statut; o.payee_le = b.statut === "payee" ? new Date() : null;
      }
      if (b.montant_dh !== undefined) o.montant_dh = Math.max(0, Math.round(Number(b.montant_dh) || 0));
      if (b.mode !== undefined) o.mode = s(b.mode, 60) || null;
      if (b.note !== undefined) o.note = s(b.note, 500) || null;
      if (b.echeance !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(s(b.echeance, 10))) o.echeance = s(b.echeance, 10);
      if (!Object.keys(o).length) return json({ error: "rien" }, 400);
      await sql`update llcfacile.commissions set ${sql(o)} where id = ${id}`;
      return json({ ok: true });
    }

    case "attribuer": {
      if (!refOk(ref)) return json({ error: "reference" }, 400);
      const apId = s(b.apporteur_id, 40) || null;
      await sql`update llcfacile.commandes set apporteur_id = ${apId} where reference = ${ref}`;
      if (apId) {
        // si le client a déjà payé : créer la commission manquante
        const [c] = await sql`select formule, paye_le, itin_paye_le from llcfacile.commandes where reference = ${ref}`;
        const [a] = await sql`select * from llcfacile.apporteurs where id = ${apId}`;
        for (const [type, quand] of [["formule", c.paye_le], ["itin", c.itin_paye_le]] as const) {
          if (!quand) continue;
          await sql`insert into llcfacile.commissions (apporteur_id, reference, type, montant_dh, client_paye_le, echeance)
            values (${apId}, ${ref}, ${type}, ${Number(a.commissions?.[type === "itin" ? "itin" : c.formule] ?? 0)}, ${quand}, llcfacile.prochaine_echeance(${a.date_debut}::date, ${quand}))
            on conflict (reference, type) do update set apporteur_id = excluded.apporteur_id, montant_dh = excluded.montant_dh, echeance = excluded.echeance`;
        }
      } else {
        await sql`update llcfacile.commissions set statut = 'annulee', note = 'Apporteur retiré' where reference = ${ref} and statut = 'due'`;
      }
      return json({ ok: true });
    }

    case "stats": {
      const jours = [1, 7, 30, 90].includes(Number(b.jours)) ? Number(b.jours) : 7;
      const TZ = "Africa/Casablanca";
      // Début de période : minuit (heure du Maroc) il y a jours-1 jours
      const [{ debut, debut_prec }] = await sql`
        select (date_trunc('day', now() at time zone ${TZ}) - make_interval(days => ${jours - 1}::int)) at time zone ${TZ} as debut,
               (date_trunc('day', now() at time zone ${TZ}) - make_interval(days => ${2 * jours - 1}::int)) at time zone ${TZ} as debut_prec`;
      const en_ligne = await sql`select page, langue, pays, appareil, source, debut, vu_le from llcfacile.presence
        where vu_le > now() - interval '70 seconds' order by debut`;
      const tot = async (a: Date, z: Date | null) => (await sql`
        select count(*)::int as pages_vues, count(distinct visiteur)::int as visiteurs, count(distinct session)::int as visites
        from llcfacile.visites where created_at >= ${a} ${z ? sql`and created_at < ${z}` : sql``}`)[0];
      const total = await tot(debut, null);
      const precedent = await tot(debut_prec, debut);
      const [{ rebond }] = await sql`select coalesce(round(100.0 * count(*) filter (where n = 1) / nullif(count(*), 0)), 0)::int as rebond
        from (select session, count(*) n from llcfacile.visites where created_at >= ${debut} group by session) x`;
      const serie = jours === 1
        ? await sql`select to_char(date_trunc('hour', created_at at time zone ${TZ}), 'HH24"h"') as x,
              count(distinct visiteur)::int as visiteurs, count(*)::int as pages_vues
            from llcfacile.visites where created_at >= ${debut} group by 1 order by 1`
        : await sql`select to_char(d, 'YYYY-MM-DD') as x, coalesce(v.visiteurs, 0)::int as visiteurs, coalesce(v.pages_vues, 0)::int as pages_vues
            from generate_series((${debut}::timestamptz at time zone ${TZ})::date, (now() at time zone ${TZ})::date, interval '1 day') d
            left join (select (created_at at time zone ${TZ})::date as j, count(distinct visiteur) visiteurs, count(*) pages_vues
                       from llcfacile.visites where created_at >= ${debut} group by 1) v on v.j = d::date order by d`;
      const top = (col: string) => sql`select ${sql(col)} as k, count(distinct visiteur)::int as visiteurs, count(*)::int as pages_vues
        from llcfacile.visites where created_at >= ${debut} group by 1 order by 2 desc, 3 desc limit 10`;
      const [pages, sources, pays, langues, appareils, navigateurs] = await Promise.all(
        ["page", "source", "pays", "langue", "appareil", "navigateur"].map(top));
      const [cmd] = await sql`select count(*)::int as commandes,
          count(*) filter (where paye_le is not null)::int as payees
        from llcfacile.commandes where created_at >= ${debut}`;
      const [enc] = await sql`select coalesce(sum(montant_centimes), 0)::int as centimes, count(*)::int as paiements
        from llcfacile.paiements where created_at >= ${debut}`;
      const [autres] = await sql`select
          (select count(*)::int from llcfacile.messages where created_at >= ${debut}) as messages,
          (select count(*)::int from llcfacile.chat where created_at >= ${debut}) as questions_lea,
          (select count(distinct visiteur)::int from llcfacile.visites where created_at >= ${debut} and page ~ '/(commander|order)$') as visiteurs_commande`;
      // Bannières partenaires : vues (visibles à moitié) et clics, par bannière et par appareil
      const bannieres = await sql`select banniere,
          count(*) filter (where type = 'vue')::int as vues,
          count(*) filter (where type = 'clic')::int as clics,
          count(distinct visiteur) filter (where type = 'clic')::int as cliqueurs,
          count(*) filter (where type = 'clic' and appareil = 'Ordinateur')::int as clics_pc,
          count(*) filter (where type = 'clic' and appareil <> 'Ordinateur')::int as clics_mobile
        from llcfacile.banniere_events where created_at >= ${debut} group by 1 order by 3 desc, 2 desc`;
      return json({ ok: true, jours, debut, en_ligne, total, precedent, rebond, serie, pages, sources, pays, langues, appareils, navigateurs, bannieres,
        conversions: { ...cmd, ...autres, encaisse_centimes: enc.centimes, paiements: enc.paiements } });
    }

    // ------------------------------------------------ Application « Ma compta »
    case "compta_liste": {
      const comptes = await sql`select c.id, c.created_at, c.reference, c.societe, c.prenom, c.nom, c.email, c.telephone, c.devise,
          c.code_indice, (c.code_comptable_hash is not null) as comptable, c.acces_jusqua, c.actif, c.notes, c.derniere_connexion,
          (select count(*)::int from llcfacile.compta_operations o where o.compte_id = c.id) as operations,
          (select count(*)::int from llcfacile.compta_operations o where o.compte_id = c.id and o.piece_path is not null) as pieces,
          (select max(o.created_at) from llcfacile.compta_operations o where o.compte_id = c.id) as derniere_saisie
        from llcfacile.compta_comptes c order by c.created_at desc`;
      const sans = await sql`select reference, prenom, nom, nom_retenu, nom_societe_1, suffixe, email, telephone, formule
        from llcfacile.commandes c where (paye_le is not null or acompte_paye_le is not null) and statut <> 'annulee'
          and not exists (select 1 from llcfacile.compta_comptes x where x.reference = c.reference)
        order by created_at desc limit 300`;
      return json({ ok: true, comptes, sans_acces: sans });
    }
    case "compta_creer": {
      let societe = s(b.societe, 150), prenom = s(b.prenom, 80) || null, nom = s(b.nom, 80) || null, mail = s(b.email, 150) || null, tel = s(b.telephone, 40) || null;
      let reference: string | null = null;
      if (ref) {
        if (!refOk(ref)) return json({ error: "reference" }, 400);
        const [c] = await sql`select * from llcfacile.commandes where reference = ${ref}`;
        if (!c) return json({ error: "introuvable" }, 404);
        const [deja] = await sql`select id from llcfacile.compta_comptes where reference = ${ref}`;
        if (deja) return json({ error: "deja" }, 409);
        reference = ref;
        societe ||= [c.nom_retenu || c.nom_societe_1, c.suffixe].filter(Boolean).join(" ");
        prenom ??= c.prenom; nom ??= c.nom; mail ??= c.email; tel ??= c.telephone;
      }
      if (!societe) return json({ error: "societe" }, 400);
      const devise = DEVISES.includes(s(b.devise, 3)) ? s(b.devise, 3) : "USD";
      const code = codeCompta();
      const [r] = await sql`insert into llcfacile.compta_comptes (reference, societe, prenom, nom, email, telephone, devise, code_hash, code_indice)
        values (${reference}, ${societe}, ${prenom}, ${nom}, ${mail}, ${tel}, ${devise}, ${await sha256(normCode(code))}, ${code.slice(-4)}) returning id, acces_jusqua`;
      return json({ ok: true, id: r.id, code, acces_jusqua: r.acces_jusqua });
    }
    case "compta_maj": {
      const id = s(b.id, 40);
      const o: Record<string, unknown> = {};
      if (b.societe !== undefined) o.societe = s(b.societe, 150) || null;
      if (b.notes !== undefined) o.notes = s(b.notes, 2000) || null;
      if (b.telephone !== undefined) o.telephone = s(b.telephone, 40) || null;
      if (b.actif !== undefined) o.actif = !!b.actif;
      if (b.acces_jusqua !== undefined) { const d = s(b.acces_jusqua, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: "date" }, 400); o.acces_jusqua = d; }
      if (b.devise !== undefined && DEVISES.includes(s(b.devise, 3))) o.devise = s(b.devise, 3);
      if (!Object.keys(o).length || o.societe === null) return json({ error: "champs" }, 400);
      await sql`update llcfacile.compta_comptes set ${sql(o)} where id = ${id}`;
      if (o.actif === false) await sql`delete from llcfacile.compta_sessions where compte_id = ${id}`;
      return json({ ok: true });
    }
    case "compta_code": {
      const id = s(b.id, 40);
      const code = codeCompta();
      const r = await sql`update llcfacile.compta_comptes set code_hash = ${await sha256(normCode(code))}, code_indice = ${code.slice(-4)} where id = ${id} returning id`;
      if (!r.length) return json({ error: "introuvable" }, 404);
      await sql`delete from llcfacile.compta_sessions where compte_id = ${id} and role = 'client'`;
      return json({ ok: true, code });
    }
    case "compta_ouvrir": {
      // Ouvre l'application du client depuis l'admin (session client de 2 h, sans code)
      const id = s(b.id, 40);
      if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "introuvable" }, 404);
      const [c] = await sql`select id from llcfacile.compta_comptes where id = ${id}`;
      if (!c) return json({ error: "introuvable" }, 404);
      const jeton = b64url(crypto.getRandomValues(new Uint8Array(32)));
      await sql`insert into llcfacile.compta_sessions (jeton_hash, compte_id, role, expire_le) values (${await sha256(jeton)}, ${id}, 'client', now() + interval '2 hours')`;
      return json({ ok: true, jeton });
    }
  }
  return json({ error: "action" }, 400);
});
