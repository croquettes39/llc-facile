// Application « Ma compta » de LLC Facile (llcfacile.com/compta) — réservée aux clients LLC Facile.
// Connexion par code d'accès donné par LLC Facile (créé dans l'admin). Un second code, facultatif,
// donne au comptable un accès en lecture seule (créé par le client depuis l'application).
//
// POST JSON { action, ... } (en-tête x-jeton après connexion) :
//   connexion {code} · deconnexion · etat · supprimer {id} · retirer_piece {id} · piece_url {id}
//   pieces {annee} · code_comptable · retirer_comptable
//   connexions · connexion_ajouter {fournisseur, cle, client_id?, depuis?} · connexion_retirer {id} · synchroniser {id?}
//   (Stripe, PayPal, Wise, Mercury : clés en lecture seule, chiffrées AES-GCM avec une clé dérivée de SUPABASE_SERVICE_ROLE_KEY ;
//    si cette clé est un jour changée, les clients devront reconnecter leurs comptes)
// POST multipart (x-jeton) : enregistrer (id facultatif, date_op, sens, montant, devise, categorie, libelle, tiers, note, piece)
//
// Tables : llcfacile.compta_comptes, compta_sessions, compta_operations, compta_echecs (schéma llcfacile uniquement).
// Fichiers : bucket privé llcfacile-documents, dossier compta/<compte_id>/.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";
import { ErreurConnexion, FOURNISSEURS, synchroniser, tester } from "./sync.ts";

const ORIGINS = ["https://llcfacile.com", "https://www.llcfacile.com", "https://llc-facile.vercel.app"];
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "llcfacile-documents";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };
const DEVISES = ["USD", "EUR", "MAD", "CHF"];
const MAX = 10 * 1024 * 1024;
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
const b64url = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function sha256(t: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// Codes : LLCF-XXXX-XXXX-XXXX (client) / CPTA-XXXX-XXXX-XXXX (comptable), sans 0/O ni 1/I/L.
const SANS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const tirage = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => SANS[x % SANS.length]).join("");
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");
const today = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10); // ~ heure du Maroc

const store = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_}/storage/v1/${path}`, { ...init, headers: { Authorization: `Bearer ${SRV}`, apikey: SRV, ...(init.headers ?? {}) } });
async function signe(path: string, nom?: string) {
  const r = await store(`object/sign/${BUCKET}/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }) });
  if (!r.ok) return null;
  const d = await r.json();
  return `${URL_}/storage/v1${d.signedURL}${nom ? `&download=${encodeURIComponent(nom)}` : ""}`;
}
const supprimerFichier = (path: string) =>
  store(`object/${BUCKET}`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefixes: [path] }) });


// --- Chiffrement des clés des services connectés
let _aes: CryptoKey | null = null;
async function cleAes() {
  if (_aes) return _aes;
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(SRV), "HKDF", false, ["deriveKey"]);
  _aes = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new TextEncoder().encode("llcfacile-compta-connexions"), info: new Uint8Array() },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  return _aes;
}
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const deb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function chiffrer(txt: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cleAes(), new TextEncoder().encode(txt));
  return { cle_chiffree: b64(new Uint8Array(c)), iv: b64(iv) };
}
async function dechiffrer(c: string, iv: string) {
  const d = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deb64(iv) }, await cleAes(), deb64(c));
  return new TextDecoder().decode(d);
}
const connPublic = (c: any) => ({
  id: c.id, fournisseur: c.fournisseur, libelle: c.libelle, nb_importees: c.nb_importees, derniere_erreur: c.derniere_erreur,
  derniere_synchro: c.derniere_synchro, synchro_depuis: c.synchro_depuis instanceof Date ? c.synchro_depuis.toISOString().slice(0, 10) : c.synchro_depuis,
});

const opPublic = (o: any) => ({
  id: o.id, date_op: o.date_op instanceof Date ? o.date_op.toISOString().slice(0, 10) : String(o.date_op).slice(0, 10),
  sens: o.sens, montant: Number(o.montant_centimes) / 100, devise: o.devise, categorie: o.categorie, libelle: o.libelle,
  tiers: o.tiers, note: o.note, piece: !!o.piece_path, piece_nom: o.piece_nom, piece_type: o.piece_type, maj_le: o.maj_le,
  source: o.source, a_verifier: !!o.a_verifier,
});

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const multipart = (req.headers.get("content-type") ?? "").startsWith("multipart/form-data");

  let b: Record<string, any> = {};
  let form: FormData | null = null;
  try {
    if (multipart) { form = await req.formData(); b = { action: "enregistrer" }; }
    else b = await req.json();
  } catch { return json({ error: "format" }, 400); }

  // ------------------------------------------------ connexion par code
  if (b.action === "connexion") {
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "?";
    const [{ n }] = await sql`select count(*)::int as n from llcfacile.compta_echecs where ip = ${ip} and at > now() - interval '15 minutes'`;
    if (n >= 8) return json({ error: "bloque" }, 429);
    const code = normCode(s(b.code, 60));
    const hash = code.length >= 12 ? await sha256(code) : "-";
    const [c] = await sql`select * from llcfacile.compta_comptes where code_hash = ${hash} or code_comptable_hash = ${hash}`;
    if (!c) {
      await sql`insert into llcfacile.compta_echecs (ip) values (${ip})`;
      await sql`delete from llcfacile.compta_echecs where at < now() - interval '1 day'`;
      await new Promise((r) => setTimeout(r, 700));
      return json({ error: "code" }, 401);
    }
    if (!c.actif) return json({ error: "inactif" }, 403);
    const role = c.code_hash === hash ? "client" : "comptable";
    const jeton = b64url(crypto.getRandomValues(new Uint8Array(32)));
    await sql`insert into llcfacile.compta_sessions (jeton_hash, compte_id, role) values (${await sha256(jeton)}, ${c.id}, ${role})`;
    if (role === "client") await sql`update llcfacile.compta_comptes set derniere_connexion = now() where id = ${c.id}`;
    await sql`delete from llcfacile.compta_sessions where expire_le < now()`;
    return json({ ok: true, jeton, role });
  }

  // ------------------------------------------------ session
  const jeton = req.headers.get("x-jeton") ?? (form ? s(form.get("jeton"), 100) : "");
  const [se] = jeton ? await sql`
    select se.role, c.* from llcfacile.compta_sessions se join llcfacile.compta_comptes c on c.id = se.compte_id
    where se.jeton_hash = ${await sha256(jeton)} and se.expire_le > now()` : [];
  if (!se) return json({ error: "non_connecte" }, 401);
  if (!se.actif) return json({ error: "inactif" }, 403);
  const acces = se.acces_jusqua instanceof Date ? se.acces_jusqua.toISOString().slice(0, 10) : String(se.acces_jusqua).slice(0, 10);
  const expire = acces < today();
  const ecriture = se.role === "client" && !expire;
  const cid = se.id as string;
  const opDe = async (id: string) => {
    if (!/^[0-9a-f-]{36}$/.test(id)) return null;
    const [o] = await sql`select * from llcfacile.compta_operations where id = ${id} and compte_id = ${cid}`;
    return o ?? null;
  };

  switch (b.action) {
    case "deconnexion":
      await sql`delete from llcfacile.compta_sessions where jeton_hash = ${await sha256(jeton)}`;
      return json({ ok: true });

    case "etat": {
      const ops = await sql`select * from llcfacile.compta_operations where compte_id = ${cid} order by date_op desc, created_at desc limit 5000`;
      return json({
        ok: true, role: se.role, ecriture, expire, acces_jusqua: acces,
        compte: { societe: se.societe, prenom: se.prenom, devise: se.devise, reference: se.reference, comptable: !!se.code_comptable_hash, comptable_indice: se.code_comptable_indice },
        operations: ops.map(opPublic),
        connexions: (await sql`select * from llcfacile.compta_connexions where compte_id = ${cid} order by cree_le`).map(connPublic),
      });
    }

    case "enregistrer": {
      if (!ecriture) return json({ error: expire ? "expire" : "lecture" }, 403);
      const f = form!;
      const g = (k: string, m = 300) => s(f.get(k), m);
      const id = g("id", 40);
      const date_op = g("date_op", 10);
      const sens = g("sens", 10);
      const montant = Math.round(Number(g("montant", 20).replace(",", ".")) * 100);
      const devise = DEVISES.includes(g("devise", 3)) ? g("devise", 3) : se.devise;
      const categorie = g("categorie", 60), libelle = g("libelle", 200), tiers = g("tiers", 150) || null, note = g("note", 1000) || null;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date_op) || !["recette", "depense"].includes(sens) || !(montant > 0) || montant > 1e12 || !categorie || !libelle)
        return json({ error: "champs" }, 400);
      let ancien: any = null;
      if (id) { ancien = await opDe(id); if (!ancien) return json({ error: "introuvable" }, 404); }

      // Pièce jointe (facture, reçu…)
      let piece: { path: string; nom: string; type: string } | null = null;
      const fichier = f.get("piece");
      if (fichier instanceof File && fichier.size > 0) {
        if (!TYPES[fichier.type]) return json({ error: "type" }, 400);
        if (fichier.size > MAX) return json({ error: "taille" }, 400);
        const nom = (fichier.name || `piece.${TYPES[fichier.type]}`).replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(-80);
        const path = `compta/${cid}/${date_op.slice(0, 4)}/${crypto.randomUUID()}.${TYPES[fichier.type]}`;
        const up = await store(`object/${BUCKET}/${path}`, { method: "POST", headers: { "content-type": fichier.type, "x-upsert": "false" }, body: await fichier.arrayBuffer() });
        if (!up.ok) { console.error("upload", await up.text()); return json({ error: "upload" }, 500); }
        piece = { path, nom, type: fichier.type };
      }

      let o: any;
      if (ancien) {
        [o] = await sql`update llcfacile.compta_operations set date_op = ${date_op}, sens = ${sens}, montant_centimes = ${montant}, devise = ${devise},
          categorie = ${categorie}, libelle = ${libelle}, tiers = ${tiers}, note = ${note}, a_verifier = false, maj_le = now()
          ${piece ? sql`, piece_path = ${piece.path}, piece_nom = ${piece.nom}, piece_type = ${piece.type}` : sql``}
          where id = ${ancien.id} returning *`;
        if (piece && ancien.piece_path) await supprimerFichier(ancien.piece_path);
      } else {
        [o] = await sql`insert into llcfacile.compta_operations (compte_id, date_op, sens, montant_centimes, devise, categorie, libelle, tiers, note, piece_path, piece_nom, piece_type)
          values (${cid}, ${date_op}, ${sens}, ${montant}, ${devise}, ${categorie}, ${libelle}, ${tiers}, ${note}, ${piece?.path ?? null}, ${piece?.nom ?? null}, ${piece?.type ?? null}) returning *`;
      }
      return json({ ok: true, operation: opPublic(o) });
    }

    case "supprimer": {
      if (!ecriture) return json({ error: "lecture" }, 403);
      const o = await opDe(s(b.id, 40));
      if (!o) return json({ error: "introuvable" }, 404);
      await sql`delete from llcfacile.compta_operations where id = ${o.id}`;
      if (o.piece_path) await supprimerFichier(o.piece_path);
      return json({ ok: true });
    }

    case "retirer_piece": {
      if (!ecriture) return json({ error: "lecture" }, 403);
      const o = await opDe(s(b.id, 40));
      if (!o) return json({ error: "introuvable" }, 404);
      if (o.piece_path) await supprimerFichier(o.piece_path);
      await sql`update llcfacile.compta_operations set piece_path = null, piece_nom = null, piece_type = null, maj_le = now() where id = ${o.id}`;
      return json({ ok: true });
    }

    case "piece_url": {
      const o = await opDe(s(b.id, 40));
      if (!o?.piece_path) return json({ error: "introuvable" }, 404);
      return json({ ok: true, url: await signe(o.piece_path, b.telecharger ? o.piece_nom : undefined), type: o.piece_type, nom: o.piece_nom });
    }

    case "pieces": {
      // Liens de toutes les pièces d'une année (pour le dossier du comptable, assemblé dans le navigateur)
      const annee = Number(b.annee) || new Date().getFullYear();
      const ops = await sql`select id, piece_path from llcfacile.compta_operations
        where compte_id = ${cid} and piece_path is not null and extract(year from date_op) = ${annee}`;
      const out: { id: string; url: string | null }[] = [];
      for (let i = 0; i < ops.length; i += 10) {
        out.push(...await Promise.all(ops.slice(i, i + 10).map(async (o: any) => ({ id: o.id, url: await signe(o.piece_path) }))));
      }
      return json({ ok: true, pieces: out });
    }

    case "code_comptable": {
      if (se.role !== "client") return json({ error: "lecture" }, 403);
      const code = `CPTA-${tirage(4)}-${tirage(4)}-${tirage(4)}`;
      await sql`update llcfacile.compta_comptes set code_comptable_hash = ${await sha256(normCode(code))}, code_comptable_indice = ${code.slice(-4)} where id = ${cid}`;
      await sql`delete from llcfacile.compta_sessions where compte_id = ${cid} and role = 'comptable'`;
      return json({ ok: true, code });
    }

    case "retirer_comptable": {
      if (se.role !== "client") return json({ error: "lecture" }, 403);
      await sql`update llcfacile.compta_comptes set code_comptable_hash = null, code_comptable_indice = null where id = ${cid}`;
      await sql`delete from llcfacile.compta_sessions where compte_id = ${cid} and role = 'comptable'`;
      return json({ ok: true });
    }

    // ------------------------------------------------ comptes connectés (Stripe, PayPal, Wise, Mercury)
    case "connexions": {
      const l = await sql`select * from llcfacile.compta_connexions where compte_id = ${cid} order by cree_le`;
      return json({ ok: true, connexions: l.map(connPublic) });
    }

    case "connexion_ajouter": {
      if (!ecriture) return json({ error: expire ? "expire" : "lecture" }, 403);
      const f = s(b.fournisseur, 10);
      if (!(FOURNISSEURS as readonly string[]).includes(f)) return json({ error: "fournisseur" }, 400);
      const cle = s(b.cle, 400).replace(/\s+/g, "");
      if (cle.length < 10) return json({ error: "message", message: "Collez la clé complète." }, 400);
      const depuis = /^\d{4}-\d{2}-\d{2}$/.test(s(b.depuis, 10)) ? s(b.depuis, 10) : `${new Date().getFullYear()}-01-01`;
      let info: { libelle: string; extra: Record<string, string> };
      try {
        info = await tester(f, cle, { client_id: s(b.client_id, 200).replace(/\s+/g, "") });
      } catch (e) {
        if (e instanceof ErreurConnexion) return json({ error: "message", message: e.message }, 400);
        console.error("test", f, e); return json({ error: "message", message: "Le service ne répond pas pour le moment. Réessayez dans quelques minutes." }, 502);
      }
      const ch = await chiffrer(cle);
      const [c] = await sql`insert into llcfacile.compta_connexions (compte_id, fournisseur, libelle, cle_chiffree, iv, extra, synchro_depuis)
        values (${cid}, ${f}, ${info.libelle}, ${ch.cle_chiffree}, ${ch.iv}, ${sql.json(info.extra)}, ${depuis})
        on conflict (compte_id, fournisseur) do update set libelle = excluded.libelle, cle_chiffree = excluded.cle_chiffree, iv = excluded.iv,
          extra = excluded.extra, synchro_depuis = least(llcfacile.compta_connexions.synchro_depuis, excluded.synchro_depuis), derniere_erreur = null
        returning *`;
      return json({ ok: true, connexion: connPublic(c) });
    }

    case "connexion_retirer": {
      if (se.role !== "client") return json({ error: "lecture" }, 403);
      const id = s(b.id, 40);
      if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "introuvable" }, 404);
      await sql`delete from llcfacile.compta_connexions where id = ${id} and compte_id = ${cid}`;
      return json({ ok: true });
    }

    case "synchroniser": {
      if (!ecriture) return json({ error: expire ? "expire" : "lecture" }, 403);
      const id = s(b.id, 40);
      const liste = await sql`select * from llcfacile.compta_connexions where compte_id = ${cid} ${/^[0-9a-f-]{36}$/.test(id) ? sql`and id = ${id}` : sql``} order by cree_le`;
      const fin = Date.now() + 90_000;
      const res: any[] = [];
      for (const c of liste) {
        const depuis = c.synchro_depuis instanceof Date ? c.synchro_depuis.toISOString().slice(0, 10) : String(c.synchro_depuis || `${new Date().getFullYear()}-01-01`);
        try {
          const cle = await dechiffrer(c.cle_chiffree, c.iv);
          const r = await synchroniser(c.fournisseur, cle, c.extra ?? {}, depuis, Math.min(fin, Date.now() + 45_000));
          let ajoutees = 0;
          for (let i = 0; i < r.ops.length; i += 200) {
            const lot = r.ops.slice(i, i + 200).filter((o) => o.montant > 0).map((o) => ({
              compte_id: cid, date_op: o.date_op, sens: o.sens, montant_centimes: o.montant, devise: o.devise, categorie: o.categorie,
              libelle: o.libelle || "Opération importée", tiers: o.tiers, note: null, source: c.fournisseur, source_id: o.source_id, a_verifier: o.a_verifier,
            }));
            if (!lot.length) continue;
            const ins = await sql`insert into llcfacile.compta_operations ${sql(lot)}
              on conflict (compte_id, source, source_id) where source_id is not null do nothing returning id`;
            ajoutees += ins.length;
          }
          // Prochaine synchro : on relit les 5 derniers jours (paiements en attente qui changent)
          const prochain = r.complet ? new Date(Date.now() - 5 * 86400e3).toISOString().slice(0, 10) : r.jusqua;
          await sql`update llcfacile.compta_connexions set nb_importees = nb_importees + ${ajoutees}, derniere_erreur = null,
            synchro_depuis = ${prochain}, derniere_synchro = ${r.complet ? sql`now()` : sql`derniere_synchro`} where id = ${c.id}`;
          res.push({ id: c.id, fournisseur: c.fournisseur, ajoutees, complet: r.complet });
        } catch (e) {
          const m = e instanceof ErreurConnexion ? e.message : "Le service ne répond pas pour le moment. Nouvel essai à la prochaine ouverture.";
          if (!(e instanceof ErreurConnexion)) console.error("sync", c.fournisseur, e);
          await sql`update llcfacile.compta_connexions set derniere_erreur = ${m} where id = ${c.id}`;
          res.push({ id: c.id, fournisseur: c.fournisseur, ajoutees: 0, complet: true, erreur: m });
        }
        if (Date.now() > fin) break;
      }
      const ln = await sql`select * from llcfacile.compta_connexions where compte_id = ${cid} order by cree_le`;
      return json({ ok: true, resultats: res, connexions: ln.map(connPublic) });
    }
  }
  return json({ error: "action" }, 400);
});
