// Gestion Voyages – règles communes à la démo (navigateur) et au serveur (supabase/functions/llcfacile-voyages/modele.js = COPIE EXACTE : tools/voyages/verifier.sh).
const s = (v, m = 200) => (typeof v === 'string' ? v.trim().slice(0, m) : ''), sn = (v, m) => s(v, m) || null;
const ko = (message, err = 'champs') => { throw Object.assign(new Error(message), { err }); };
export const num = (v) => { const n = Math.round(Number(String(v ?? 0).replace(/\s/g, '').replace(',', '.')) * 100) / 100; return n >= 0 && n < 1e9 ? n : ko('Vérifiez les montants.'); };
const ent = (v, max = 999) => Math.min(max, Math.max(0, parseInt(v) || 0));
const jourOk = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
const jour = (v, m) => { const j = s(v, 10); return jourOk(j) ? j : ko(m || 'Choisissez une date.'); }, jourN = (v) => { const j = s(v, 10); return jourOk(j) ? j : null; };
const heure = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(s(v, 5)) ? s(v, 5) : null);
const parmi = (v, l, d) => (l.includes(v) ? v : d);
export const SOURCES = ['direct', 'getyourguide', 'viator', 'hotel', 'autre'], LANG = ['fr', 'en', 'ar'], ETAPES = ['devis', 'confirme', 'termine', 'annule'], NATURES = ['sejour', 'vol', 'hotel', 'omra', 'autre'], PAPIERS = ['passeport', 'visa', 'assurance', 'billets'];
const minutes = (h) => (h ? +h.slice(0, 2) * 60 + +h.slice(3) : 0);
export const nbR = (r) => (r.adultes || 0) + (r.enfants || 0);
export const reste = (r) => Math.max(0, Math.round((r.montant - r.paye - (r.encaisse?.montant || 0)) * 100) / 100);
export const frais = (r) => Math.round(r.montant * (r.commission || 0)) / 100;
// tous = objets du compte par type ({ equipe: [{id,…}], … }) ; ancien = objet modifié (ou null). Renvoie les données propres, ou lève une erreur en français.
export function valider(type, d, tous, ancien, forcer) {
  const ref = (t, id) => (tous[t].some((x) => x.id === id) ? id : null), lib = (t, id) => tous[t].find((x) => x.id === id);
  if (type === 'equipe') return { nom: s(d.nom, 80) || ko('Il manque le nom.'), role: sn(d.role, 60), telephone: sn(d.telephone, 40) };
  if (type === 'vehicule') return { nom: s(d.nom, 80) || ko('Il manque le nom du véhicule.'), places: ent(d.places) || null, matricule: sn(d.matricule, 30) };
  if (type === 'excursion') return { nom: s(d.nom, 100) || ko('Il manque le nom de l\'excursion.'), lieu: sn(d.lieu, 200), heure: heure(d.heure) || '09:00', duree: Math.min(720, Math.max(0.5, Number(String(d.duree ?? 8).replace(',', '.')) || 8)), places: ent(d.places) || ko('Indiquez le nombre de places.'), adulte: num(d.adulte), enfant: num(d.enfant), consignes: sn(d.consignes, 2000) };
  if (type === 'depart') {
    const x = lib('excursion', d.excursion_id) || (ancien && ancien.excursion_id === d.excursion_id ? { nom: ancien.nom, duree: ancien.duree, lieu: ancien.lieu } : ko('Choisissez une excursion.'));
    const v = { excursion_id: d.excursion_id, nom: x.nom, duree: x.duree, lieu: x.lieu || null, jour: jour(d.jour), heure: heure(d.heure) || x.heure || '09:00', places: ent(d.places) || x.places || ko('Indiquez le nombre de places.'), guide_id: ref('equipe', d.guide_id), chauffeur_id: ref('equipe', d.chauffeur_id), vehicule_id: ref('vehicule', d.vehicule_id), note: sn(d.note, 1000), fini_le: ancien?.fini_le ?? null, fini_par: ancien?.fini_par ?? null, envoye: ancien?.jour === d.jour && ancien?.heure === d.heure && ancien?.guide_id === (d.guide_id || null) ? ancien?.envoye ?? false : false };
    if (!forcer) {
      const pris = ancien ? tous.resa.filter((r) => r.depart_id === ancien.id).reduce((a, r) => a + nbR(r), 0) : 0;
      if (pris > v.places) ko(`Il y a déjà ${pris} voyageurs inscrits.`, 'conflit');
      const veh = lib('vehicule', v.vehicule_id); if (veh?.places && veh.places < v.places) ko(`${veh.nom} a seulement ${veh.places} places.`, 'conflit');
      const abs = (j, h) => Date.parse(j) / 6e4 + minutes(h), a = abs(v.jour, v.heure), b = a + v.duree * 60;
      for (const o of tous.depart) {
        if (o.id === ancien?.id) continue; const c = abs(o.jour, o.heure), e = c + (o.duree || 8) * 60; if (c >= b || e <= a) continue;
        const gens = [v.guide_id, v.chauffeur_id].filter(Boolean).find((p) => p === o.guide_id || p === o.chauffeur_id); if (gens) ko(`${lib('equipe', gens).nom} est déjà pris au même moment : ${o.nom}.`, 'conflit');
        if (v.vehicule_id && v.vehicule_id === o.vehicule_id) ko(`${veh.nom} est déjà pris au même moment : ${o.nom}.`, 'conflit');
      }
    }
    return v;
  }
  if (type === 'resa') {
    const dep = lib('depart', d.depart_id) || ko('Choisissez un départ.'), src = parmi(d.source, SOURCES, 'direct');
    const v = { depart_id: dep.id, source: src, client: s(d.client, 100) || ko('Il manque le nom du client.'), telephone: sn(d.telephone, 40), langue: parmi(d.langue, LANG, 'fr'), adultes: ent(d.adultes, 500), enfants: ent(d.enfants, 500), montant: num(d.montant), paye: num(d.paye), commission: Math.min(100, num(d.commission)), ramassage: sn(d.ramassage, 200), heure_ramassage: heure(d.heure_ramassage), note: sn(d.note, 1000), presence: ancien?.presence ?? null, encaisse: ancien?.encaisse ?? null };
    if (!nbR(v)) ko('Indiquez le nombre de voyageurs.');
    if (v.paye > v.montant) ko('Le montant déjà payé est plus grand que le prix.');
    const pris = tous.resa.filter((r) => r.depart_id === dep.id && r.id !== ancien?.id).reduce((a, r) => a + nbR(r), 0), libre = Math.max(0, dep.places - pris);
    if (!forcer && nbR(v) > libre) ko(libre ? `Il reste seulement ${libre} places sur ce départ.` : 'Ce départ est complet.', 'conflit');
    return v;
  }
  if (type === 'dossier') {
    const dep = jourN(d.depart), ret = jourN(d.retour); if (dep && ret && ret < dep) ko('Le retour doit être après le départ.');
    return { client: s(d.client, 100) || ko('Il manque le nom du client.'), telephone: sn(d.telephone, 40), langue: parmi(d.langue, LANG, 'fr'), nature: parmi(d.nature, NATURES, 'sejour'), destination: s(d.destination, 120) || ko('Il manque la destination.'), depart: dep, retour: ret, personnes: ent(d.personnes) || 1,
      etape: parmi(d.etape, ETAPES, 'devis'), prix: num(d.prix), solde_avant: jourN(d.solde_avant), suivi_id: ref('equipe', d.suivi_id), inclus: sn(d.inclus, 2000), note: sn(d.note, 1000), relance_le: jourN(d.relance_le),
      services: (Array.isArray(d.services) ? d.services : []).slice(0, 40).map((x) => ({ libelle: s(x.libelle, 120) || ko('Il manque le nom du service.'), fournisseur: sn(x.fournisseur, 100), cout: num(x.cout), avant: jourN(x.avant), paye: !!x.paye })),
      paiements: (Array.isArray(d.paiements) ? d.paiements : []).slice(0, 60).map((x) => ({ jour: jour(x.jour), montant: num(x.montant) || ko('Indiquez le montant reçu.'), moyen: parmi(x.moyen, ['carte', 'virement', 'especes', 'autre'], 'carte') })),
      papiers: Object.fromEntries(PAPIERS.map((k) => [k, parmi(d.papiers?.[k], ['ok', 'attente', 'non'], 'non')])) };
  }
  ko('Demande inconnue.');
}
// Répéter un départ : dates suivantes (chaque jour ou chaque semaine)
export const repetitions = (j, mode, n) => Array.from({ length: Math.min(mode === 'jour' ? 60 : 26, Math.max(1, ent(n) || 1)) }, (_, k) => new Date(Date.parse(j) + k * (mode === 'jour' ? 1 : 7) * 864e5).toISOString().slice(0, 10));
// Argent d'un mois : excursions (mois du départ) après les plateformes + paiements reçus des dossiers
export function argentMois(tous, m, metier = 'deux') {
  const dm = new Map(tous.depart.filter((x) => x.jour.startsWith(m)).map((x) => [x.id, x])), rs = tous.resa.filter((r) => dm.has(r.depart_id) && r.presence !== 'absent' || dm.has(r.depart_id) && r.paye > 0);
  const ar = (n) => Math.round(n * 100) / 100, ventes = ar(rs.reduce((a, r) => a + r.montant, 0)), plateformes = ar(rs.reduce((a, r) => a + frais(r), 0)), recus = ar(tous.dossier.flatMap((d) => d.paiements).filter((p) => p.jour.startsWith(m)).reduce((a, p) => a + p.montant, 0));
  return { rs, ventes, plateformes, garde: ar(ventes - plateformes), recus, total: ar((metier === 'voyage' ? 0 : ventes - plateformes) + (metier === 'tourisme' ? 0 : recus)) };
}
