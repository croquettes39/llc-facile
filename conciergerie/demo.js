// Démo publique (/conciergerie/?demo, /conciergerie/mission?demo, /conciergerie/contrat?demo) : données inventées, gardées en mémoire, AUCUN appel au serveur.
window.DEMO = (() => {
  let LG = 'fr'; try { LG = localStorage.getItem('llcf-conc-l') || 'fr'; } catch (e) { } LG = new URLSearchParams(location.search).get('l') || LG; const X = { ar: ['الجردة والبيسين', 'الدوش مهرس وكاينة تسربة ديال الما', 'ديمو'], en: ['Garden and pool', 'The shower is broken and there is a leak', 'Demo'] }[LG] || ['Jardin et piscine', 'La douche est cassée, il y a une fuite', 'Démo'];
  const auj = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const J = (n) => new Date(Date.parse(auj + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), h = (n, t) => `${J(n)}T${t}:00Z`;
  let n = 0; const id = (p) => p + '-' + (++n), PH = '/conciergerie/demo/', ko = (message, err) => Object.assign(new Error(message), { err });
  const equipe = [['Fatima', 'Ménage', 1], ['Khadija', 'Ménage', 1], ['Youssef', 'Accueil', 1], ['Omar', 'Jardin', 1], ['Hamid', 'Réparations', 0]].map(([nom, role, acces], i) => ({ id: 'p' + i, nom, role, telephone: '060000000' + i, acces: !!acces, vu_le: acces ? h(0, '08:0' + i) : null }));
  const biens = [['Riad Zitoun', 'Médina, Marrakech', 3, 'M. Keller', 300, 0], ['Studio Guéliz', 'Guéliz, Marrakech', 1, 'Mme Dubois', 150, 1], ['Villa Palmier', 'Palmeraie, Marrakech', 5, 'M. Rossi', 800, 0], ['Appart Hivernage', 'Hivernage, Marrakech', 2, 'Mme Amrani', 275, 1]]
    .map(([nom, adresse, chambres, proprietaire, menage, m], i) => ({ id: 'b' + i, nom, adresse, chambres, proprietaire, proprietaire_tel: '0600000099', commission: 20, menage, menage_par: 'p' + m, accueil_par: 'p2', heure_arrivee: '16:00', heure_depart: '11:00', consignes: null, ical_jeton: 'demo', regles: { annulation: 'moderee', autorisation: 'EXEMPLE-' + (i + 1) } }));
  let reservations = [], taches = [];
  const tachesDe = (r) => { taches = taches.filter(t => t.reservation_id !== r.id); if (r.statut !== 'confirmee') return; const b = biens.find(x => x.id === r.bien_id); if (!b) return;
    for (const [type, jour, heure, p] of [['arrivee', r.arrivee, b.heure_arrivee, b.accueil_par], ['depart', r.depart, b.heure_depart, b.accueil_par], ['menage', r.depart, b.heure_depart, b.menage_par]]) taches.push({ id: id('t'), bien_id: b.id, reservation_id: r.id, personne_id: p || null, type, jour, heure, titre: null, fait: jour < auj, fait_le: jour < auj ? jour + 'T13:20:00Z' : null, fait_par: jour < auj ? p : null, photos: 0, envoye: jour < auj }); };
  for (const [b, source, a, d, voyageur, nb, montant, caution] of [[0, 'airbnb', -3, 0, 'Claire M.', 2, 4200, 0], [0, 'booking', 0, 4, 'Famille Weber', 4, 7000, 0], [0, 'direct', 7, 11, 'Paul R.', 4, 9800, 3000], [1, 'airbnb', -2, 0, 'Tom H.', 1, 1700, 0], [1, 'direct', 2, 6, 'Julie B.', 2, 4800, 1500], [2, 'sundarly', -4, 3, 'Famille Rossi', 7, 15000, 0], [3, 'airbnb', 1, 5, 'Marc D.', 3, 4100, 0]]) {
    const r = { id: id('r'), bien_id: 'b' + b, source, statut: 'confirmee', importee: false, arrivee: J(a), depart: J(d), voyageur, telephone: '0600000088', nb, montant, menage: biens[b].menage, caution, contrat_signe: b === 0 && caution > 0, note: null }; reservations.push(r); tachesDe(r);
  }
  const m0 = taches.find(t => t.type === 'menage' && t.jour === auj && t.bien_id === 'b0'); Object.assign(m0, { fait: true, fait_le: h(0, '13:42'), fait_par: 'p0', photos: 2, envoye: true });
  taches.push({ id: id('t'), bien_id: 'b2', reservation_id: null, personne_id: 'p3', type: 'autre', jour: auj, heure: '09:00', titre: X[0], fait: true, fait_le: h(0, '10:30'), fait_par: 'p3', photos: 1, envoye: true });
  const soucis = [{ id: 's1', bien_id: 'b1', tache_id: null, personne_id: 'p1', texte: X[1], created_at: h(0, '11:25'), regle_le: null, photos: 1 }];
  const compte = { societe: 'Atlas Clés LLC', prenom: X[2], devise: 'MAD', compta: true, telephone: '0600000000', identite: { nom: 'Atlas Clés', adresse: 'Guéliz, Marrakech', contact: 'contact@exemple.ma' } };
  const rs = reservations.find(r => r.contrat_signe), cle = (r) => ({ a: r.arrivee, d: r.depart, m: r.montant * 100, n: r.nb, c: r.caution * 100 });
  const contrats = [{ id: 'k1', type: 'sejour', reservation_id: rs.id, bien_id: null, reference: 'EXEMPLE', created_at: h(-2, '09:00'), limite: h(0, '09:00'), ouvert_le: h(-2, '10:00'), signe_le: h(-2, '10:12'), signataire: 'Paul R.', cle: cle(rs) }, { id: 'k2', type: 'mandat', reservation_id: null, bien_id: 'b0', reference: 'EXEMPLE', created_at: h(-30, '09:00'), limite: h(-23, '09:00'), ouvert_le: h(-30, '10:00'), signe_le: h(-30, '10:12'), signataire: 'M. Keller', cle: null }];
  const reversements = [], envois = [], liens = [['b0', 'airbnb'], ['b0', 'booking'], ['b1', 'airbnb'], ['b2', 'sundarly'], ['b3', 'airbnb']].map(([bien_id, source]) => ({ id: id('l'), bien_id, source, derniere_synchro: new Date(Date.now() - 12 * 6e4).toISOString(), derniere_erreur: null }));
  const T = { biens, equipe, taches: null, liens }, num = (v) => Number(String(v ?? 0).replace(/\s/g, '').replace(',', '.')) || 0, copie = (x) => JSON.parse(JSON.stringify(x));
  async function api(action, d = {}) {
    if (action === 'etat') return copie({ ok: true, ecriture: true, acces_jusqua: J(365), compte, biens, equipe, reservations: reservations.filter(r => r.statut !== 'annulee'), taches, liens, reversements, envois, soucis, contrats });
    if (action === 'synchroniser') return { ok: true, resultats: [] };
    if (action === 'photos') return { ok: true, photos: d.souci_id ? [PH + 'douche.jpg'] : taches.find(t => t.id === d.tache_id)?.type === 'menage' ? [PH + 'chambre.jpg', PH + 'salon.jpg'] : [PH + 'jardin.jpg'] };
    if (action === 'tache') { const t = taches.find(x => x.id === d.id); if ('fait' in d) { t.fait = d.fait; t.fait_le = d.fait ? new Date().toISOString() : null; t.fait_par = null; } if (d.envoye) t.envoye = true; return { ok: true }; }
    if (action === 'souci') { soucis.find(x => x.id === d.id).regle_le = new Date().toISOString(); return { ok: true }; }
    if (action === 'reverser') { const i = reversements.findIndex(x => x.bien_id === d.bien_id && x.mois === d.mois); if (d.paye && i < 0) reversements.push({ bien_id: d.bien_id, mois: d.mois }); if (!d.paye && i >= 0) reversements.splice(i, 1); return { ok: true }; }
    if (action === 'reglages') { compte.telephone = d.telephone; return { ok: true }; }
    if (action === 'identite') { compte.identite = d; return { ok: true }; }
    if (action === 'regles') { biens.find(b => b.id === d.bien_id).regles = d; return { ok: true }; }
    if (action === 'acces_creer') { const p = equipe.find(x => x.id === d.id); p.acces = true; p.vu_le = null; return { ok: true, lien: 'demo' }; }
    if (action === 'acces_couper') { equipe.find(x => x.id === d.id).acces = false; return { ok: true }; }
    if (action === 'lier_compta') { compte.compta = true; return { ok: true }; } if (action === 'delier_compta') { compte.compta = false; return { ok: true }; }
    if (action === 'envoyer_compta') { const c = reservations.filter(r => r.arrivee.startsWith(d.mois) && r.statut === 'confirmee').reduce((a, r) => a + r.montant * biens.find(b => b.id === r.bien_id).commission / 100, 0), e = envois.find(x => x.mois === d.mois); if (e) e.montant = c; else envois.push({ mois: d.mois, montant: c }); return { ok: true }; }
    if (action === 'contrat_creer') { const o = d.type === 'mandat' ? { bien_id: d.bien_id, reservation_id: null } : { reservation_id: d.reservation_id, bien_id: null }, i = contrats.findIndex(k => k.type === d.type && (d.type === 'mandat' ? k.bien_id === d.bien_id : k.reservation_id === d.reservation_id)); if (i >= 0 && contrats[i].signe_le && !d.nouveau) return { ok: true, lien: 'demo', copie: true }; if (i >= 0) contrats.splice(i, 1); contrats.unshift({ id: id('k'), type: d.type, ...o, reference: 'EXEMPLE', created_at: new Date().toISOString(), limite: J(3) + 'T12:00:00Z', ouvert_le: null, signe_le: null, cle: null }); return { ok: true, lien: 'demo' }; }
    if (action === 'supprimer') { if (d.table === 'reservations') { reservations = reservations.filter(r => r.id !== d.id); taches = taches.filter(t => t.reservation_id !== d.id); } else if (d.table === 'taches') taches = taches.filter(t => t.id !== d.id); else { const l = T[d.table], i = l.findIndex(x => x.id === d.id); if (i >= 0) l.splice(i, 1); if (d.table === 'biens') { reservations = reservations.filter(r => r.bien_id !== d.id); taches = taches.filter(t => t.bien_id !== d.id); for (const l2 of [liens, soucis]) for (let k = l2.length; k--;) if (l2[k].bien_id === d.id) l2.splice(k, 1); } } return { ok: true }; }
    if (action === 'enregistrer') {
      const v = d.data, t = d.table;
      if (t === 'equipe') { if (!v.nom) throw ko('Il manque le nom.'); const p = equipe.find(x => x.id === d.id); if (p) Object.assign(p, v); else equipe.push({ id: id('p'), ...v, acces: false, vu_le: null }); }
      if (t === 'biens') { if (!v.nom) throw ko('Il manque le nom du bien.'); const w = { ...v, commission: num(v.commission), menage: num(v.menage), chambres: num(v.chambres) || null }, b = biens.find(x => x.id === d.id); if (b) Object.assign(b, w); else biens.push({ id: id('b'), ...w, ical_jeton: 'demo', regles: {} }); }
      if (t === 'reservations') { if (!v.arrivee || !v.depart || v.depart <= v.arrivee) throw ko('Le départ doit être après l\'arrivée.'); const c = reservations.find(r => r.id !== d.id && r.bien_id === v.bien_id && r.arrivee < v.depart && r.depart > v.arrivee), f = (x) => x.split('-').reverse().join('/'); if (c && !d.forcer) throw ko(`Ce bien est déjà pris du ${f(c.arrivee)} au ${f(c.depart)}.`, 'conflit'); const w = { ...v, montant: num(v.montant), menage: num(v.menage), caution: num(v.caution), nb: num(v.nb) || null }; let r = reservations.find(x => x.id === d.id); if (r) Object.assign(r, w); else reservations.push(r = { id: id('r'), importee: false, ...w }); tachesDe(r); }
      if (t === 'taches') { const x = taches.find(y => y.id === d.id); if (!x && !v.titre) throw ko('Écrivez ce qu\'il faut faire.'); const w = { bien_id: v.bien_id || null, personne_id: v.personne_id || null, jour: v.jour, heure: v.heure || null, titre: v.titre || null }; if (x) Object.assign(x, w); else for (let k = 0; k < (v.repeter ? 12 : 1); k++) taches.push({ id: id('t'), reservation_id: null, type: 'autre', fait: false, photos: 0, envoye: false, ...w, jour: new Date(Date.parse(w.jour + 'T12:00:00Z') + k * 6048e5).toISOString().slice(0, 10) }); }
      return { ok: true, id: d.id };
    }
    throw ko('Indisponible dans la démo.');
  }
  // Espace employé : la journée de Khadija
  const mt = [{ id: 'm1', type: 'menage', titre: null, jour: auj, heure: '11:00', bien: 'Studio Guéliz', adresse: 'Guéliz, Marrakech', consignes: null, avant: '16:00', photos: 0, soucis: 0, fait: false, fait_le: null }, { id: 'm2', type: 'menage', titre: null, jour: J(5), heure: '11:00', bien: 'Appart Hivernage', adresse: 'Hivernage, Marrakech', consignes: null, avant: null, photos: 0, soucis: 0, fait: false, fait_le: null }];
  async function mission(action, d, form) {
    if (action === 'e_etat') return copie({ ok: true, ecriture: true, prenom: 'Khadija', societe: 'Atlas Clés', telephone: '0600000000', taches: mt });
    const t = mt.find(x => x.id === (form ? form.get('tache_id') : d.id));
    if (action === 'e_photo') t.photos++; if (action === 'e_souci') t.soucis++;
    if (action === 'e_fini') { if (!t.photos) throw Object.assign(new Error(), { photo: 1 }); t.fait = true; t.fait_le = new Date().toISOString(); } if (action === 'e_annuler') { t.fait = false; t.fait_le = null; }
    return { ok: true };
  }
  async function contrat(b) { const x = await (await fetch('/conciergerie/demo/contrat.json')).json(); return { ok: true, type: 'sejour', reference: 'EXEMPLE', limite: J(2) + 'T12:00:00Z', empreinte: 'demo', nom: 'Julie Bernard', signe: b.action === 'c_signer', html: b.action === 'c_signer' ? x.ss : x.s }; }
  return { api, mission, contrat };
})();
