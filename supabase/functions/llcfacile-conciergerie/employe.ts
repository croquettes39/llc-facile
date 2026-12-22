// Espace employé (ménage, accueil, jardin, réparations) : seulement SES missions, sans aucun montant ni coordonnées de voyageur ou de propriétaire.
// JSON : e_etat, e_fini {id}, e_annuler {id}. Multipart : e_photo (tache_id, photo) et e_souci (tache_id, texte, photo facultative).
const URL_ = Deno.env.get("SUPABASE_URL")!, SRV = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, BUCKET = "llcfacile-documents";
const UUID = /^[0-9a-f-]{36}$/;
const store = (path: string, init: RequestInit = {}) => fetch(`${URL_}/storage/v1/${path}`, { ...init, headers: { Authorization: `Bearer ${SRV}`, apikey: SRV, ...(init.headers ?? {}) } });
export async function signer(paths: string[]) {
  if (!paths.length) return [];
  const r = await store(`object/sign/${BUCKET}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 3600, paths }) });
  if (!r.ok) { console.error("signer", await r.text()); return []; }
  return (await r.json()).filter((x: any) => x.signedURL).map((x: any) => `${URL_}/storage/v1${x.signedURL}`);
}
export const effacer = (paths: string[]) => paths.length ? store(`object/${BUCKET}`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefixes: paths }) }) : null;
async function deposer(cid: string, f: File) {
  if (f.size > 8 * 1024 * 1024) return null;
  const o = new Uint8Array(await f.arrayBuffer());
  if (!(o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff)) return null; // JPEG uniquement (l'application convertit)
  const path = `conciergerie/${cid}/${crypto.randomUUID()}.jpg`;
  const r = await store(`object/${BUCKET}/${path}`, { method: "POST", headers: { "content-type": "image/jpeg", "x-upsert": "false" }, body: o });
  if (!r.ok) { console.error("photo", await r.text()); return null; }
  return path;
}
export async function employe(sql: any, c: any, pid: string, action: string, b: Record<string, any>, form: FormData | null, ecriture: boolean, iso: (d: any) => string, json: (x: unknown, s?: number) => Response) {
  const cid = c.id;
  if (action === "e_etat") {
    const [p] = await sql`update llcfacile.conc_equipe set vu_le = now() where id = ${pid} returning nom`;
    const l = await sql`select t.id, t.type, t.titre, t.jour, t.heure, t.fait_le, b.nom as bien, b.adresse, b.consignes,
        case when t.type = 'arrivee' then r.voyageur end as voyageur, case when t.type = 'arrivee' then r.nb end as nb,
        case when t.type = 'menage' and exists (select 1 from llcfacile.conc_taches a where a.bien_id = t.bien_id and a.type = 'arrivee' and a.jour = t.jour) then b.heure_arrivee end as avant,
        (select count(*)::int from llcfacile.conc_photos f where f.tache_id = t.id) as photos, (select count(*)::int from llcfacile.conc_soucis s where s.tache_id = t.id) as soucis
      from llcfacile.conc_taches t left join llcfacile.conc_biens b on b.id = t.bien_id left join llcfacile.conc_reservations r on r.id = t.reservation_id
      where t.compte_id = ${cid} and t.personne_id = ${pid} and t.jour between current_date - 3 and current_date + 30 order by t.jour, t.heure nulls last limit 300`;
    return json({ ok: true, employe: true, ecriture, prenom: p.nom, societe: c.societe, telephone: c.telephone,
      taches: l.map((t: any) => ({ ...t, jour: iso(t.jour), fait: !!t.fait_le, fait_le: t.fait_le })) });
  }
  if (!ecriture) return json({ error: "expire", message: "L'application est en pause. Prévenez votre responsable." }, 403);
  const id = String((form ? form.get("tache_id") : b.id) ?? "");
  const [t] = UUID.test(id) ? await sql`select * from llcfacile.conc_taches where id = ${id} and compte_id = ${cid} and personne_id = ${pid} and jour between current_date - 7 and current_date + 30` : [];
  if (!t) return json({ error: "introuvable", message: "Cette mission n'est plus dans votre liste." }, 404);
  if (action === "e_photo" || action === "e_souci") {
    if (!form) return json({ error: "format" }, 400);
    const [{ n }] = await sql`select count(*)::int as n from llcfacile.conc_photos where compte_id = ${cid} and personne_id = ${pid} and created_at > now() - interval '1 day'`;
    if (n >= 150) return json({ error: "trop", message: "Trop de photos aujourd'hui." }, 429);
    const f = form.get("photo"), texte = String(form.get("texte") ?? "").trim().slice(0, 1000);
    let path: string | null = null;
    if (f instanceof File && f.size) { path = await deposer(cid, f); if (!path) return json({ error: "photo", message: "La photo n'est pas passée. Réessayez." }, 400); }
    if (action === "e_photo") {
      if (!path) return json({ error: "photo", message: "Ajoutez une photo." }, 400);
      await sql`insert into llcfacile.conc_photos (compte_id, tache_id, personne_id, path) values (${cid}, ${t.id}, ${pid}, ${path})`;
      return json({ ok: true });
    }
    if (!path && !texte) return json({ error: "champs", message: "Ajoutez une photo ou écrivez le problème." }, 400);
    const [s] = await sql`insert into llcfacile.conc_soucis (compte_id, bien_id, tache_id, personne_id, texte) values (${cid}, ${t.bien_id}, ${t.id}, ${pid}, ${texte || null}) returning id`;
    if (path) await sql`insert into llcfacile.conc_photos (compte_id, souci_id, personne_id, path) values (${cid}, ${s.id}, ${pid}, ${path})`;
    return json({ ok: true });
  }
  if (action === "e_fini") {
    const [{ n }] = await sql`select count(*)::int as n from llcfacile.conc_photos where tache_id = ${t.id}`;
    if (!n && !["arrivee", "depart"].includes(t.type)) return json({ error: "photo", message: "Ajoutez au moins une photo avant de terminer." }, 400);
    await sql`update llcfacile.conc_taches set fait_le = coalesce(fait_le, now()), fait_par = ${pid} where id = ${t.id}`;
    return json({ ok: true });
  }
  if (action === "e_annuler") { await sql`update llcfacile.conc_taches set fait_le = null, fait_par = null where id = ${t.id} and fait_par = ${pid}`; return json({ ok: true }); }
  return json({ error: "action" }, 400);
}
