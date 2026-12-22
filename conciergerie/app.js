// Gestion Conciergerie – LLC Facile (llcfacile.com/conciergerie). Fonction serveur : llcfacile-conciergerie.
(() => {
  const API = 'https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-conciergerie';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'llcf-conc'; let mem = null;
  const store = { get() { try { return localStorage.getItem(KEY) || mem; } catch (e) { return mem; } }, set(v) { mem = v; try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) { } } };
  const SRC = { airbnb: 'Airbnb', booking: 'Booking', sundarly: 'Sundarly', direct: 'Votre site', autre: 'Autre site' };
  const TAUX = 0.186; // estimation : 15,5 % de frais de service + TVA 20 %
  // Langue : le code écrit en français, langues.js traduit tout ce qui s'affiche
  const DEMO = new URLSearchParams(location.search).has('demo'), KL = 'llcf-conc-l';
  let L = 'fr'; try { L = localStorage.getItem(KL) || L; } catch (e) { } { const q = new URLSearchParams(location.search).get('l'); if (q) L = q; } if (!['fr', 'ar', 'en'].includes(L)) L = 'fr';
  const LG = window.LANGUES, MOIS = LG.MOIS[L], JOURS = LG.JOURS[L];
  document.documentElement.lang = L; document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
  if (L !== 'fr') { const tout = (l) => l.forEach(m => m.type === 'childList' ? m.addedNodes.forEach(x => LG.noeud(x, L)) : LG.noeud(m.target, L)); LG.noeud(document.body, L); new MutationObserver(tout).observe(document.body, { childList: true, subtree: true, characterData: true }); }
  document.querySelectorAll('.langs button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.l === L); b.addEventListener('click', () => { try { localStorage.setItem(KL, b.dataset.l); } catch (e) { } const u = new URL(location.href); if (u.searchParams.has('l') || DEMO) u.searchParams.set('l', b.dataset.l); if (u.href === location.href) location.reload(); else location.replace(u.href), u.search === location.search && location.reload(); }); });
  const D = (j) => new Date(j + 'T12:00:00Z'), plus = (j, n) => new Date(+D(j) + n * 864e5).toISOString().slice(0, 10);
  const auj = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const court = (j) => `${D(j).getUTCDate()} ${MOIS[D(j).getUTCMonth()]}`, long = (j) => `${JOURS[D(j).getUTCDay()]} ${court(j)}`;
  const djma = (j) => j.split('-').reverse().join('/'), maj = (t) => t[0].toUpperCase() + t.slice(1), pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
  const nomMois = (m) => `${MOIS[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
  const argent = (n) => `${(Math.round(n * 100) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 })} ${{ MAD: 'DH', EUR: '€', USD: '$', CHF: 'CHF' }[S.compte.devise]}`;
  const tel = (t) => { let n = String(t || '').replace(/[^\d+]/g, ''); if (n.startsWith('+')) n = n.slice(1); else if (n.startsWith('00')) n = n.slice(2); else if (n.startsWith('0')) n = '212' + n.slice(1); return n; };
  const wa = (t, m) => `https://wa.me/${tel(t)}?text=${encodeURIComponent(m)}`;
  let S = null, jour = auj(), debut = lundi(auj()), mois = auj().slice(0, 7);
  function lundi(j) { return plus(j, -((D(j).getUTCDay() + 6) % 7)); }
  const bien = (id) => S.biens.find(b => b.id === id), pers = (id) => S.equipe.find(p => p.id === id), resa = (id) => S.reservations.find(r => r.id === id);
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3500); };
  const COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', ENVOI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>';

  async function api(action, data = {}) {
    if (DEMO) return window.DEMO.api(action, data);
    let r; try { r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', 'x-jeton': store.get() || '' }, body: JSON.stringify({ action, ...data }) }); }
    catch (e) { throw new Error('Pas de connexion internet. Réessayez.'); }
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && action !== 'connexion') { store.set(null); connexion(); }
    if (!r.ok) throw Object.assign(new Error(d.message || { expire: 'Votre accès est terminé : vous pouvez consulter, mais plus modifier. Contactez LLC Facile pour le renouveler.', non_connecte: 'Reconnectez-vous avec votre code.', inactif: 'Cet accès est désactivé. Contactez LLC Facile.' }[d.error] || 'Petit problème. Réessayez.'), { err: d.error });
    return d;
  }
  async function charger() { S = await api('etat'); $('#login').hidden = true; $('#app').hidden = false; $('#soc').textContent = S.compte.societe; rendre(); }
  async function faire(fn, msg) { try { const r = await fn(); await charger(); if (msg) toast(msg); return r; } catch (e) { toast(e.message); throw e; } }
  const essai = (fn, msg) => faire(fn, msg).catch(() => { });

  // ---------- Connexion
  function connexion() { $('#app').hidden = true; $('#login').hidden = false; if ($('#dlg').open) $('#dlg').close(); }
  $('#code').addEventListener('input', (e) => { const r = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16); e.target.value = r.match(/.{1,4}/g)?.join('-') ?? ''; });
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const b = $('button', e.target), er = $('#login-err'); er.hidden = true; b.disabled = true;
    try { const r = await api('connexion', { code: $('#code').value }); store.set(r.jeton); await charger(); $('#code').value = ''; synchro(true); }
    catch (x) { er.textContent = { code: 'Ce code n\'est pas reconnu. Vérifiez-le et réessayez.', bloque: 'Trop d\'essais. Réessayez dans 15 minutes.' }[x.err] || x.message; er.hidden = false; }
    b.disabled = false;
  });
  $('#sortir').addEventListener('click', async () => { try { await api('deconnexion'); } catch (e) { } store.set(null); connexion(); });

  async function synchro(auto) {
    if (!S?.liens.length || !S.ecriture) return;
    try { const r = await api('synchroniser', { auto }); const n = r.resultats.reduce((a, x) => a + x.nouvelles, 0), er = r.resultats.filter(x => x.erreur).length;
      if (r.resultats.length && !$('#dlg').open) await charger();
      if (n) toast(pl(n, 'nouvelle') + ' ' + (n > 1 ? 'réservations' : 'réservation')); else if (!auto) toast(er ? 'Un site ne répond pas. Voir « Sites connectés ».' : 'Tout est à jour'); } catch (e) { if (!auto) toast(e.message); }
  }

  // ---------- Fenêtres de saisie
  function fenetre(titre, corps, onOk, o = {}) {
    const f = $('#dlg-f');
    f.innerHTML = `<h2 id="dlg-t">${esc(titre)}</h2>${corps}<div class="err" role="alert" hidden></div><button class="btn gold block" type="submit">${esc(o.ok || 'Enregistrer')}</button><button class="btn block" type="button" data-fermer>Annuler</button>${o.suppr ? '<button class="lien rouge" type="button" data-suppr>Supprimer</button>' : ''}`;
    let forcer = false;
    const er = $('.err', f), dire = (m) => { er.textContent = m; er.hidden = false; er.scrollIntoView({ block: 'nearest' }); };
    f.onsubmit = async (e) => {
      e.preventDefault(); const b = $('[type=submit]', f); if (b.disabled) return; b.disabled = true; er.hidden = true;
      const v = {}; $$('[name]', f).forEach(i => { v[i.name] = i.type === 'checkbox' ? i.checked : i.value; });
      try { await onOk(v, forcer); $('#dlg').close(); await charger(); toast(o.msg || 'Enregistré'); }
      catch (x) { dire(x.message + (x.err === 'conflit' ? ' Appuyez encore sur le bouton pour enregistrer quand même.' : '')); forcer = x.err === 'conflit'; }
      b.disabled = false;
    };
    f.oninput = () => { forcer = false; };
    f.onclick = async (e) => {
      if (e.target.closest('[data-fermer]')) $('#dlg').close();
      const s = e.target.closest('[data-suppr]');
      if (s) { if (!s.dataset.sur) { s.dataset.sur = 1; s.textContent = o.avert || 'Appuyez encore une fois pour supprimer'; return; } try { await o.suppr(); $('#dlg').close(); await charger(); toast('Supprimé'); } catch (x) { dire(x.message); } }
    };
    $('#dlg').showModal();
  }
  const ch = (n, l, v = '', t = 'text', x = '', aide = '') => `<div class="ch"><label for="c-${n}">${l}</label><input id="c-${n}" name="${n}" type="${t}" value="${esc(v ?? '')}" ${x}>${aide ? `<small>${aide}</small>` : ''}</div>`;
  const sel = (n, l, opts, v, aide = '') => `<div class="ch"><label for="c-${n}">${l}</label><select id="c-${n}" name="${n}">${opts.map(([k, t]) => `<option value="${esc(k)}" ${k === (v ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${aide ? `<small>${aide}</small>` : ''}</div>`;
  const duo = (...a) => `<div class="duo">${a.join('')}</div>`;
  const optBiens = () => S.biens.map(b => [b.id, b.nom]), optEq = () => [['', 'Personne pour le moment'], ...S.equipe.map(p => [p.id, p.nom])];
  const NUM = 'inputmode="decimal"';
  const enr = (table, id, extra) => (data, forcer) => api('enregistrer', { table, id, data: { ...extra, ...data }, forcer });
  const sup = (table, id) => id && (() => api('supprimer', { table, id }));

  function fBien(b) {
    fenetre(b ? b.nom : 'Ajouter un bien', ch('nom', 'Nom du bien', b?.nom, 'text', 'maxlength="80" placeholder="Ex. Riad Zitoun"') + ch('adresse', 'Quartier ou adresse', b?.adresse)
      + duo(ch('proprietaire', 'Propriétaire', b?.proprietaire), ch('proprietaire_tel', 'Son WhatsApp', b?.proprietaire_tel, 'tel')) + duo(ch('commission', 'Votre commission (%)', b?.commission ?? 20, 'text', NUM), ch('menage', 'Prix du ménage', b?.menage ?? 0, 'text', NUM))
      + `<details ${b ? '' : ''}><summary>Plus de détails</summary>${duo(sel('menage_par', 'Ménage fait par', optEq(), b?.menage_par), sel('accueil_par', 'Accueil fait par', optEq(), b?.accueil_par))}${duo(ch('heure_arrivee', 'Heure d\'arrivée', b?.heure_arrivee || '15:00', 'time'), ch('heure_depart', 'Heure de départ', b?.heure_depart || '11:00', 'time'))}${ch('chambres', 'Chambres', b?.chambres, 'text', 'inputmode="numeric"')}<div class="ch"><label for="c-consignes">Consignes pour l'équipe</label><textarea id="c-consignes" name="consignes" maxlength="2000">${esc(b?.consignes)}</textarea><small>Envoyées avec chaque mission sur WhatsApp. N'y mettez pas de code d'entrée ou d'alarme.</small></div></details>`,
      enr('biens', b?.id), { suppr: sup('biens', b?.id), avert: 'Ses réservations seront aussi effacées. Appuyez encore pour confirmer' });
  }
  function fPers(p) { fenetre(p ? p.nom : 'Ajouter une personne', ch('nom', 'Nom', p?.nom, 'text', 'maxlength="80"') + ch('role', 'Son travail', p?.role, 'text', 'placeholder="Ex. Ménage, accueil, réparations"') + ch('telephone', 'WhatsApp', p?.telephone, 'tel', 'placeholder="06…"'), enr('equipe', p?.id), { suppr: sup('equipe', p?.id) }); }
  function fResa(r, pre = {}) {
    if (!S.biens.length) return fBien();
    const x = r || pre, b = bien(x.bien_id) || S.biens[0], imp = r?.importee;
    fenetre(r ? (r.statut === 'bloque' ? 'Dates fermées' : 'Réservation') : 'Nouvelle réservation',
      (imp ? `<p class="petit">Cette réservation vient de ${esc(SRC[r.source])}. Les dates se changent sur ce site. Ajoutez ici le voyageur et le montant.</p><input type="hidden" name="bien_id" value="${r.bien_id}"><input type="hidden" name="arrivee" value="${r.arrivee}"><input type="hidden" name="depart" value="${r.depart}"><input type="hidden" name="source" value="${r.source}"><p><b>${esc(b.nom)}</b><br>${court(r.arrivee)} au ${court(r.depart)}</p>`
        : sel('bien_id', 'Bien', optBiens(), b.id) + duo(ch('arrivee', 'Arrivée', x.arrivee || jour, 'date'), ch('depart', 'Départ', x.depart || plus(x.arrivee || jour, 2), 'date')) + sel('source', 'Vient de', [['direct', 'En direct (votre site, WhatsApp…)'], ['airbnb', 'Airbnb'], ['booking', 'Booking'], ['sundarly', 'Sundarly'], ['autre', 'Autre site']], x.source || 'direct'))
      + duo(ch('voyageur', 'Voyageur', x.voyageur), ch('telephone', 'Son WhatsApp', x.telephone, 'tel')) + duo(ch('montant', 'Montant reçu', x.montant || '', 'text', NUM, 'Après les frais de la plateforme'), ch('menage', 'Dont ménage', r ? x.menage : b.menage, 'text', NUM))
      + `<details ${r && (r.caution || r.contrat_signe || r.note || r.nb) ? 'open' : ''}><summary>Contrat, caution et notes</summary>${duo(ch('nb', 'Voyageurs', x.nb, 'text', 'inputmode="numeric"'), ch('caution', 'Caution', x.caution || '', 'text', NUM))}<label class="coche"><input type="checkbox" name="contrat_signe" ${x.contrat_signe ? 'checked' : ''}>Contrat signé</label><div class="ch"><label for="c-note">Notes</label><textarea id="c-note" name="note" maxlength="1000">${esc(x.note)}</textarea></div></details>`
      + (direct(r) ? `<button class="btn" type="button" data-ctr>Contrat : ${esc(etatC(contratDe(r), r)[1].toLowerCase())}</button>` : '') + (imp ? '' : `<label class="coche"><input type="checkbox" name="bloque" ${x.statut === 'bloque' ? 'checked' : ''}>Fermer seulement ces dates (pas de voyageur)</label>`),
      (v, forcer) => enr('reservations', r?.id, { statut: imp ? r.statut : v.bloque ? 'bloque' : 'confirmee' })(v, forcer || imp), { suppr: imp ? null : sup('reservations', r?.id) });
    $('[data-ctr]')?.addEventListener('click', () => { $('#dlg').close(); fContrat('sejour', resa(r.id)); });
    if (!r && !imp) $('#c-bien_id')?.addEventListener('change', (e) => { $('#c-menage').value = bien(e.target.value).menage; });
  }
  function fTache(t, pre = {}) {
    const auto = t?.reservation_id;
    fenetre(t ? nomT(t) : 'Ajouter une mission', (auto ? `<p>${esc(bien(t.bien_id)?.nom)}</p><input type="hidden" name="bien_id" value="${t.bien_id}"><input type="hidden" name="jour" value="${t.jour}">` : ch('titre', 'Que faut-il faire ?', t?.titre ?? pre.titre, 'text', 'maxlength="200" placeholder="Ex. Réparer le robinet"') + sel('bien_id', 'Bien', [['', 'Aucun'], ...optBiens()], t?.bien_id ?? pre.bien_id))
      + sel('personne_id', 'Qui s\'en occupe ?', optEq(), t?.personne_id) + (auto ? ch('heure', 'Heure', t.heure, 'time') : duo(ch('jour', 'Jour', t?.jour || jour, 'date'), ch('heure', 'Heure', t?.heure, 'time')) + (t ? '' : '<label class="coche"><input type="checkbox" name="repeter">Répéter chaque semaine (12 semaines)</label>')), enr('taches', t?.id, auto ? { titre: t.titre } : {}), { suppr: auto ? null : sup('taches', t?.id) });
  }
  const nomT = (t) => t.titre || { arrivee: 'Arrivée', depart: 'Départ', menage: 'Ménage', reparation: 'Réparation', autre: 'Mission' }[t.type];
  function message(t) {
    const p = pers(t.personne_id), b = bien(t.bien_id), r = resa(t.reservation_id), X = { fr: ['Bonjour', 'à', 'Adresse :', 'Voyageur :', 'pers.', 'Merci !', 'Vos missions et vos photos :'], ar: ['السلام', 'مع', 'العنوان:', 'الضيف:', 'د الناس', 'شكرا!', 'المهمات والتصاور ديالك:'], en: ['Hello', 'at', 'Address:', 'Guest:', 'guests', 'Thank you!', 'Your tasks and photos:'] }[L];
    return `${X[0]} ${p.nom},\n\n${LG.t(nomT(t), L)}${b ? ' : ' + b.nom : ''}\n${maj(long(t.jour))}${t.heure ? ` ${X[1]} ${t.heure}` : ''}${b?.adresse ? `\n${X[2]} ${b.adresse}` : ''}${t.type === 'arrivee' && r?.voyageur ? `\n${X[3]} ${r.voyageur}${r.nb ? ` (${r.nb} ${X[4]})` : ''}` : ''}${b?.consignes ? '\n\n' + b.consignes : ''}\n\n${X[5]} ${S.compte.societe}${p.acces ? `\n\n${X[6]} https://llcfacile.com/conciergerie/mission` : ''}`;
  }
  const tri = (a, b) => (a.jour + (a.heure || '99') + ['depart', 'menage', 'arrivee'].indexOf(a.type)).localeCompare(b.jour + (b.heure || '99') + ['depart', 'menage', 'arrivee'].indexOf(b.type));
  const ligneT = (t, avecJour) => { const p = pers(t.personne_id); return `<div class="tache ${t.fait ? 'ok' : ''}"><span class="h">${t.heure || ''}</span><button type="button" class="q" data-tache="${t.id}"><b>${esc(nomT(t))}</b><span>${avecJour ? esc(court(t.jour)) + ' · ' : ''}${esc([bien(t.bien_id)?.nom, p?.nom].filter(Boolean).join(' · ') || 'À attribuer')}</span>${t.fait && t.fait_par ? `<span class="${tardif(t) ? 'etat-non' : 'etat-ok'}">Fini à ${hm(t.fait_le)}, ${tardif(t) ? 'en retard' : 'dans les délais'}</span>` : ''}</button>${t.photos ? `<button type="button" class="rond ph" data-photos="${t.id}" aria-label="Voir ${pl(t.photos, 'photo')}">${PHOTO}<i>${t.photos}</i></button>` : ''}${p?.telephone && !t.fait && !t.photos ? `<a class="rond wa ${t.envoye ? 'fait' : ''}" href="${esc(wa(p.telephone, message(t)))}" target="_blank" rel="noopener" data-envoi="${t.id}" aria-label="${t.envoye ? 'Renvoyer' : 'Envoyer'} la mission à ${esc(p.nom)} sur WhatsApp">${ENVOI}</a>` : ''}<button type="button" class="rond" data-fait="${t.id}" aria-pressed="${t.fait}" aria-label="${esc(nomT(t) + ', ' + (bien(t.bien_id)?.nom || ''))} terminé">${COCHE}</button></div>`; };

  const PHOTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/></svg>';
  const loc = (d, o) => new Intl.DateTimeFormat(o.j ? 'en-CA' : 'fr-FR', { timeZone: 'Africa/Casablanca', ...(o.j ? { year: 'numeric', month: '2-digit', day: '2-digit' } : { hour: '2-digit', minute: '2-digit' }) }).format(new Date(d));
  const hm = (d) => loc(d, {}), jl = (d) => loc(d, { j: 1 });
  // Délai d'un ménage : l'heure d'arrivée du voyageur suivant, s'il arrive le même jour ; sinon la fin de la journée.
  function tardif(t) { const j = jl(t.fait_le); if (j !== t.jour) return j > t.jour; return t.type === 'menage' && S.taches.some(x => x.bien_id === t.bien_id && x.type === 'arrivee' && x.jour === t.jour) && hm(t.fait_le) > bien(t.bien_id).heure_arrivee; }
  const carteS = (x) => `<section class="carte alerte"><div class="ligne"><h3>Problème : ${esc(bien(x.bien_id)?.nom || 'mission')}</h3><span class="petit">${court(jl(x.created_at))} ${hm(x.created_at)}</span></div><p>${esc(x.texte || 'Voir la photo')}</p><p class="petit">Signalé par ${esc(pers(x.personne_id)?.nom || 'un employé')}</p><div class="boutons">${x.photos ? `<button class="btn" data-sphotos="${x.id}">Voir la photo</button>` : ''}<button class="btn" data-srep="${x.id}">Envoyer un réparateur</button><button class="btn vert" data-regle="${x.id}">C'est réglé</button></div></section>`;
  async function photos(q, titre) {
    const f = $('#dlg-f'); f.onsubmit = (e) => e.preventDefault(); f.oninput = null; f.innerHTML = `<h2 id="dlg-t">${esc(titre)}</h2><p>Chargement…</p>`; f.onclick = (e) => { if (e.target.closest('[data-fermer]')) $('#dlg').close(); }; $('#dlg').showModal();
    try { const r = await api('photos', q); f.innerHTML = `<h2 id="dlg-t">${esc(titre)}</h2>${r.photos.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img class="vue-ph" src="${esc(u)}" alt="Photo ${i + 1}"></a>`).join('') || '<p>Aucune photo.</p>'}<button class="btn block" type="button" data-fermer>Fermer</button>`; }
    catch (e) { f.innerHTML = `<h2 id="dlg-t">${esc(titre)}</h2><p>${esc(e.message)}</p><button class="btn block" type="button" data-fermer>Fermer</button>`; }
  }
  async function acces(p) {
    let r; try { r = await api('acces_creer', { id: p.id }); await charger(); } catch (e) { return toast(e.message); }
    const u = `https://llcfacile.com/conciergerie/mission${DEMO ? '?demo' : ''}#e=${r.lien}`, m = `Bonjour ${p.nom},\n\nVoici votre accès personnel à vos missions. Ouvrez ce lien sur votre téléphone :\n${u}\n\nVous y verrez vos missions. Prenez une photo quand c'est fini, ou s'il y a un problème.\n\nالسلام ${p.nom}، هادا الرابط ديالك باش تشوف المهمات ديالك وتصيفط التصاور. ما تعطيه لحتى واحد.\n\nThis is your personal link to see your tasks and send photos. Do not share it.\n\n${S.compte.societe}`;
    const f = $('#dlg-f'); f.onsubmit = (e) => e.preventDefault(); f.oninput = null;
    f.innerHTML = `<h2 id="dlg-t">Accès de ${esc(p.nom)}</h2><p>${esc(p.nom)} verra seulement ses missions : pas les montants, ni les propriétaires.</p>${p.telephone ? `<a class="btn gold block" target="_blank" rel="noopener" href="${esc(wa(p.telephone, m))}">Envoyer sur WhatsApp</a>` : ''}<div class="copie"><input readonly id="lacc" value="${esc(u)}" aria-label="Lien personnel"><button type="button" class="btn" id="cacc">Copier</button></div><p class="petit">Ce lien est personnel. L'ancien lien ne marche plus.</p><button class="btn block" type="button" data-fermer>Fermer</button>`;
    f.onclick = async (e) => { if (e.target.closest('[data-fermer]')) $('#dlg').close(); if (e.target.id === 'cacc') { try { await navigator.clipboard.writeText(u); } catch (x) { $('#lacc').select(); document.execCommand('copy'); } e.target.textContent = 'Copié'; } };
    $('#dlg').showModal();
  }

  // ---------- Contrats (remplis tout seuls, signés en ligne, 3 langues)
  const direct = (r) => r && ['direct', 'autre'].includes(r.source) && r.statut === 'confirmee';
  const contratDe = (r) => S.contrats.find(k => k.type === 'sejour' && k.reservation_id === r.id), mandatDe = (b) => S.contrats.find(k => k.type === 'mandat' && k.bien_id === b.id);
  function etatC(k, r) {
    if (!k) return ['non', 'Pas encore envoyé'];
    if (k.signe_le) { const c = k.cle; if (r && c && (c.a !== r.arrivee || c.d !== r.depart || c.m !== Math.round(r.montant * 100) || c.n !== r.nb || c.c !== Math.round(r.caution * 100))) return ['refaire', 'Réservation changée : à refaire signer']; return ['ok', `Signé le ${court(jl(k.signe_le))} à ${hm(k.signe_le)}`]; }
    if (new Date(k.limite) < new Date()) return ['non', 'Délai passé, pas signé'];
    return ['attente', k.ouvert_le ? 'Ouvert, pas encore signé' : 'Envoyé, pas encore ouvert'];
  }
  function fContrat(type, o) {
    const r = type === 'sejour' ? o : null, b = r ? bien(r.bien_id) : o, k = r ? contratDe(r) : mandatDe(b), [et, txt] = etatC(k, r), f = $('#dlg-f'), qui = r ? r.voyageur : b.proprietaire, num = r ? r.telephone : b.proprietaire_tel, ok = et === 'ok';
    f.oninput = null;
    f.innerHTML = `<h2 id="dlg-t">${r ? 'Contrat de séjour' : 'Mandat du propriétaire'}</h2><p><b>${esc(b.nom)}</b><br>${esc(qui || 'Nom à compléter')}${r ? `, ${court(r.arrivee)} au ${court(r.depart)}` : ''}</p><p class="${ok ? 'etat-ok' : 'etat-non'}">${esc(txt)}</p>
      <p class="petit">Le contrat se remplit tout seul, en français, darija et anglais. ${r ? 'Le voyageur' : 'Le propriétaire'} indique sa pièce d'identité, coche et confirme pour signer.</p>
      ${!ok && !b.regles?.autorisation ? '<p class="petit"><b>À compléter :</b> le numéro d\'autorisation du logement, dans « Règles ».</p>' : ''}
      ${ok ? '' : (r ? '' : sel('encaissement', 'Qui reçoit l\'argent des voyageurs ?', [['conciergerie', 'La conciergerie, qui reverse ensuite'], ['proprietaire', 'Le propriétaire directement']], k?.encaissement) + duo(ch('jour', 'Payé avant le', 5, 'number', 'min="1" max="28"', 'Jour du mois suivant'), ch('plafond', 'Réparations sans accord', 1000, 'text', NUM, 'Montant maximum')) + duo(ch('duree', 'Durée (mois)', 12, 'number', 'min="1" max="60"'), ch('preavis', 'Préavis (jours)', 60, 'number', 'min="1" max="180"'))) + sel('heures', 'Délai pour signer', [['24', '24 heures'], ['48', '48 heures'], ['168', '7 jours'], ['720', '30 jours']], r ? '48' : '168')}
      <div class="err" role="alert" hidden></div><div id="ct-lien"></div>
      <button class="btn gold block" type="submit">${ok ? 'Renvoyer la copie signée' : k ? 'Créer un nouveau lien' : 'Préparer le contrat'}</button>
      <a class="btn block" target="_blank" rel="noopener" href="/conciergerie/contrat${DEMO ? '?demo' : ''}#${k ? 'v=' + k.id : (r ? 'r=' : 'm=') + o.id}">${k?.signe_le ? 'Voir le contrat signé' : 'Voir le contrat'}</a>${ok && !r ? '<button class="btn block" type="button" data-refaire>Faire un nouveau mandat</button>' : ''}<button class="btn block" type="button" data-fermer>Fermer</button>`;
    f.onclick = (e) => { if (e.target.closest('[data-fermer]')) $('#dlg').close(); if (e.target.closest('[data-refaire]')) { S.contrats = S.contrats.filter(x => x !== k); $('#dlg').close(); fContrat(type, o); nouveauMandat = true; } if (e.target.id === 'ccop') { const i = $('#clien'); navigator.clipboard?.writeText(i.value).catch(() => { i.select(); document.execCommand('copy'); }); e.target.textContent = 'Copié'; } };
    f.onsubmit = async (e) => {
      e.preventDefault(); const bt = $('[type=submit]', f), er = $('.err', f); if (bt.disabled) return; bt.disabled = true; er.hidden = true;
      const v = {}; $$('[name]', f).forEach(i => { v[i.name] = i.value; });
      try {
        const x = await api('contrat_creer', { ...v, type, nouveau: nouveauMandat || undefined, [r ? 'reservation_id' : 'bien_id']: o.id }); nouveauMandat = false;
        const u = `https://llcfacile.com/conciergerie/contrat${DEMO ? '?demo' : ''}#c=${x.lien}`, soc = S.compte.identite?.nom || S.compte.societe;
        const msg = x.copie ? `Bonjour ${qui},\n\nVoici votre copie du contrat signé / Your signed contract / النسخة ديالك من العقد :\n${u}\n\n${soc}` : `Bonjour ${qui},\n\n${r ? `Voici le contrat de votre séjour à ${b.nom}, du ${djma(r.arrivee)} au ${djma(r.depart)}.` : `Voici le mandat de gestion pour ${b.nom}.`} Lisez-le et signez-le en ligne :\n${u}\n\nPlease read and sign your contract online with the link above.\nقرا العقد ووقّعو أونلاين من الرابط لفوق.\n\n${soc}`;
        $('#ct-lien').innerHTML = `<div class="carte info" style="margin-bottom:0"><b>${x.copie ? 'Lien de la copie prêt' : 'Le contrat est prêt'}</b>${num ? `<a class="btn gold" target="_blank" rel="noopener" href="${esc(wa(num, msg))}">Envoyer sur WhatsApp</a>` : '<p class="petit">Ajoutez son WhatsApp pour l\'envoyer d\'un bouton.</p>'}<div class="copie"><input readonly id="clien" value="${esc(u)}" aria-label="Lien du contrat"><button type="button" class="btn" id="ccop">Copier</button></div></div>`;
        bt.hidden = true; await charger();
      } catch (x) { er.innerHTML = esc(x.message) + (x.err === 'manque' && /conciergerie|e-mail/.test(x.message) ? ' <button type="button" class="lien" id="cid">Compléter mes informations</button>' : ''); er.hidden = false; $('#cid')?.addEventListener('click', () => { $('#dlg').close(); fIdentite(); }); }
      bt.disabled = false;
    };
    $('#dlg').showModal();
  }
  let nouveauMandat = false;
  function fIdentite() { const i = S.compte.identite || {}; fenetre('Mes informations pour les contrats', ch('nom', 'Nom de la conciergerie', i.nom || S.compte.societe) + ch('adresse', 'Adresse', i.adresse) + ch('contact', 'E-mail ou téléphone', i.contact) + ch('immat', 'Numéro d\'immatriculation', i.immat, 'text', '', 'ICE, RC ou numéro de la LLC'), (v) => api('identite', v)); }
  function fRegles(b) { const g = b.regles || {}, c = (n, l) => `<label class="coche"><input type="checkbox" name="${n}" ${g[n] ? 'checked' : ''}>${l}</label>`; fenetre(`Règles, ${b.nom}`, c('animaux', 'Animaux acceptés') + c('fumeurs', 'Fumeurs acceptés') + c('fetes', 'Fêtes possibles avec accord') + sel('annulation', 'Annulation', [['souple', 'Souple : remboursé jusqu\'à 24 h avant'], ['moderee', 'Modérée : remboursé jusqu\'à 5 jours avant'], ['stricte', 'Stricte : 50 % jusqu\'à 7 jours avant']], g.annulation || 'moderee') + ch('autorisation', 'Numéro d\'autorisation du logement', g.autorisation) + `<div class="ch"><label for="c-reglement">Vos règles en plus</label><textarea id="c-reglement" name="reglement" maxlength="2000" placeholder="Ex. pas de musique après 22 h">${esc(g.reglement)}</textarea><small>Écrites telles quelles dans les 3 langues du contrat.</small></div>`, (v) => api('regles', { ...v, bien_id: b.id })); }

  function conflits() { const a = auj(), ids = new Set(); for (const b of S.biens) { const l = S.reservations.filter(r => r.bien_id === b.id && r.depart > a); l.forEach((x, i) => l.slice(i + 1).forEach(y => { if (x.arrivee < y.depart && y.arrivee < x.depart && x.statut === 'confirmee' && y.statut === 'confirmee') { ids.add(x.id); ids.add(y.id); } })); } return ids; }
  const calc = (m) => S.biens.map(b => { const l = S.reservations.filter(r => r.bien_id === b.id && r.statut === 'confirmee' && r.arrivee.startsWith(m)); const recu = l.reduce((a, r) => a + r.montant, 0), menage = l.reduce((a, r) => a + (r.montant ? r.menage : 0), 0), com = l.reduce((a, r) => a + Math.round(r.montant * b.commission) / 100, 0); return { b, l, recu, menage, com, reste: recu - menage - com, paye: S.reversements.some(x => x.bien_id === b.id && x.mois === m) }; });
  const directs = (m) => S.reservations.filter(r => r.source === 'direct' && r.statut === 'confirmee' && r.arrivee.startsWith(m));

  // ---------- Écrans
  const V = {
    jour() {
      const l = S.taches.filter(t => t.jour === jour).sort(tri), a = auj(), ret = jour === a ? S.taches.filter(t => t.jour < a && !t.fait).sort(tri) : [], n = (t) => l.filter(x => x.type === t).length, cf = conflits();
      const m = a.slice(0, 7), dr = directs(m), ev = dr.reduce((x, r) => x + r.montant, 0) * TAUX;
      const vide = !S.biens.length ? `<div class="carte"><h2>Bienvenue ! On commence en 3 étapes</h2><ol><li>Ajoutez votre premier bien.</li><li>Ajoutez votre équipe.</li><li>Connectez Airbnb, Booking ou Sundarly.</li></ol><button class="btn gold" data-act="bien">Ajouter mon premier bien</button></div>` : '';
      return { t: jour === a ? 'Aujourd\'hui' : jour === plus(a, 1) ? 'Demain' : maj(JOURS[D(jour).getUTCDay()]), s: maj(long(jour)), c: `<div class="trio"><div><b>${n('depart')}</b><span>${n('depart') > 1 ? 'départs' : 'départ'}</span></div><div><b>${n('arrivee')}</b><span>${n('arrivee') > 1 ? 'arrivées' : 'arrivée'}</span></div><div><b>${n('menage')}</b><span>${n('menage') > 1 ? 'ménages' : 'ménage'}</span></div></div>`,
        h: vide + S.soucis.filter(x => !x.regle_le).map(carteS).join('') + S.reservations.filter(r => direct(r) && !r.contrat_signe && r.arrivee >= a && r.arrivee <= plus(a, 3)).map(r => `<section class="carte info"><p><b>Contrat pas signé :</b> ${esc(bien(r.bien_id).nom)}, ${esc(r.voyageur || 'voyageur')} arrive le ${court(r.arrivee)}.</p><button class="btn" data-contrat="${r.id}">Faire signer le contrat</button></section>`).join('') + (cf.size ? `<a class="carte alerte" href="#planning"><b>Attention : deux réservations se chevauchent.</b>Regardez le planning.</a>` : '') + `<div class="jours"><button class="btn" data-j="-1" aria-label="Jour précédent">‹</button><button class="btn mil" data-j="0">Aujourd'hui</button><button class="btn" data-j="1" aria-label="Jour suivant">›</button></div>`
          + (ret.length ? `<h2>En retard</h2>${ret.map(t => ligneT(t, true)).join('')}` : '') + `<div class="ligne"><h2>À faire</h2><span class="petit">${l.filter(t => t.fait).length} sur ${l.length}</span></div>` + (l.map(t => ligneT(t)).join('') || '<div class="carte"><p>Rien de prévu ce jour-là.</p></div>')
          + `<button class="btn" data-act="tache">Ajouter une mission</button><a class="or" href="#direct"><div>${dr.length ? pl(dr.length, 'réservation') + ' en direct ce mois-ci' : 'Vos réservations directes'}<span>${ev ? 'Environ ' + argent(Math.round(ev)) + ' de commission évités' : 'Sans commission de plateforme'}</span></div>›</a>` };
    },
    planning() {
      const n = innerWidth >= 900 ? 14 : 7, js = [...Array(n)].map((_, i) => plus(debut, i)), f = plus(debut, n), a = auj(), cf = conflits();
      const rangs = S.biens.map(b => { const l = S.reservations.filter(r => r.bien_id === b.id && r.arrivee < f && r.depart > debut);
        return `<section class="bien-l"><h3>${esc(b.nom)}</h3><div class="rang">${js.map((j, i) => `<button type="button" class="vide" style="grid-column:${i + 1}" data-libre="${b.id}|${j}" aria-label="${esc(b.nom)}, ${court(j)} : ajouter une réservation"></button>`).join('')}${l.map(r => { const s = Math.max(0, Math.round((D(r.arrivee) - D(debut)) / 864e5)), e = Math.min(n, Math.round((D(r.depart) - D(debut)) / 864e5)); const nom = r.statut === 'bloque' ? 'Fermé' : r.voyageur || SRC[r.source]; return `<button type="button" class="barre s-${esc(r.source)} ${r.statut} ${cf.has(r.id) ? 'conflit' : ''}" style="grid-column:${s + 1}/${e + 1}" data-resa="${r.id}" aria-label="${esc(`${b.nom}, ${nom}, du ${court(r.arrivee)} au ${court(r.depart)}, ${SRC[r.source]}`)}">${esc(nom)}</button>`; }).join('')}</div></section>`; }).join('');
      return { t: 'Planning', s: `Du ${court(debut)} au ${court(plus(debut, n - 1))}`, h: `<div class="jours"><button class="btn" data-s="-7" aria-label="Semaine précédente">‹</button><button class="btn mil" data-s="0">Cette semaine</button><button class="btn" data-s="7" aria-label="Semaine suivante">›</button></div>` + (cf.size ? '<div class="carte alerte"><b>Deux réservations se chevauchent.</b>Elles sont entourées en rouge. Prévenez vite l\'un des voyageurs.</div>' : '')
        + (S.biens.length ? `<div class="plan"><div class="plan-g" style="--n:${n}"><div class="rang d">${js.map(j => `<div class="${j === a ? 'auj' : ''}">${(L === 'ar' ? JOURS[D(j).getUTCDay()].replace('ال', '') : JOURS[D(j).getUTCDay()].slice(0, 3))}<b>${D(j).getUTCDate()}</b></div>`).join('')}</div>${rangs}</div></div><p class="petit">Touchez une case vide pour ajouter une réservation. Chaque case est une nuit.</p>` : '<div class="carte"><p>Ajoutez d\'abord un bien.</p></div>') + `<button class="btn gold" data-act="${S.biens.length ? 'resa' : 'bien'}">${S.biens.length ? 'Ajouter une réservation' : 'Ajouter un bien'}</button>` };
    },
    biens() {
      const a = auj();
      return { t: 'Biens', s: pl(S.biens.length, 'logement'), h: `<div class="grille">${S.biens.map(b => { const r = S.reservations.find(x => x.bien_id === b.id && x.arrivee <= a && x.depart > a), arr = r?.arrivee === a && r.statut === 'confirmee'; return `<section class="carte"><div class="ligne"><h3>${esc(b.nom)}</h3><span class="${r ? 'etat-non' : 'etat-ok'}">${!r ? 'Libre ce soir' : r.statut === 'bloque' ? 'Fermé' : arr ? 'Arrivée ' + b.heure_arrivee : 'Occupé'}</span></div><p class="petit">${esc([b.adresse, b.chambres && pl(b.chambres, 'chambre')].filter(Boolean).join(' · '))}</p><p class="petit">Propriétaire : <b>${esc(b.proprietaire || 'à compléter')}</b> · ${String(b.commission).replace('.', ',')} %</p><div class="boutons"><button class="btn" data-bien="${b.id}">Modifier</button><button class="btn" data-cal="${b.id}">Connecter un site</button><button class="btn" data-regles="${b.id}">Règles</button><button class="btn ${etatC(mandatDe(b))[0] === 'ok' ? 'vert' : ''}" data-mandat="${b.id}">${etatC(mandatDe(b))[0] === 'ok' ? 'Mandat signé' : 'Mandat'}</button></div></section>`; }).join('')}</div><button class="btn" data-act="identite">Mes informations pour les contrats</button><a class="btn" href="#sites">Voir les sites connectés</a><button class="btn gold" data-act="bien">Ajouter un bien</button>` };
    },
    sites() {
      return { nav: 'biens', t: 'Sites connectés', s: 'Vos réservations au même endroit', h: `<div class="carte info"><p><b>À savoir :</b> les calendriers se mettent à jour plusieurs fois par jour, pas à la seconde. Seules les dates arrivent : ajoutez le montant et le voyageur.</p></div>` + S.biens.map(b => { const l = S.liens.filter(x => x.bien_id === b.id); return `<section class="carte"><h3>${esc(b.nom)}</h3>${l.map(x => `<div class="ligne c"><div><b>${esc(SRC[x.source])}</b><div class="petit">${x.derniere_erreur ? esc(x.derniere_erreur) : x.derniere_synchro ? 'Mis à jour ' + new Date(x.derniere_synchro).toLocaleString({ fr: 'fr-FR', ar: 'ar-MA-u-nu-latn', en: 'en-GB' }[L], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</div></div><button class="lien rouge" data-delier="${x.id}">Retirer</button></div>`).join('') || '<p class="petit">Aucun site connecté.</p>'}<button class="btn" data-cal="${b.id}">Connecter un site</button></section>`; }).join('') + (S.liens.length ? '<button class="btn gold" data-act="sync">Mettre à jour maintenant</button>' : '') };
    },
    equipe() {
      const a = auj();
      return { t: 'Équipe', s: pl(S.equipe.length, 'personne'), h: `<div class="grille">${S.equipe.map(p => { const l = S.taches.filter(t => t.personne_id === p.id && !t.fait && t.jour >= a).sort(tri), t = l[0]; return `<section class="carte"><div class="ligne"><h3>${esc(p.nom)}</h3><span class="petit">${esc(p.role)}</span></div><p>${t ? `${t.jour === a ? 'Aujourd\'hui' : esc(maj(long(t.jour)))}${t.heure ? ' ' + t.heure : ''}<br>${esc(nomT(t))}${t.bien_id ? ', ' + esc(bien(t.bien_id)?.nom) : ''}` : 'Pas de mission prévue'}</p>${l.length > 1 ? `<p class="petit">Et ${pl(l.length - 1, 'autre')} ensuite</p>` : ''}<div class="boutons">${t && p.telephone ? `<a class="btn vert" href="${esc(wa(p.telephone, message(t)))}" target="_blank" rel="noopener" data-envoi="${t.id}">${t.envoye ? 'Envoyé, renvoyer' : 'Envoyer sur WhatsApp'}</a>` : ''}<button class="btn" data-pers="${p.id}">Modifier</button></div>${p.acces ? `<div class="ligne c"><span class="petit">${p.vu_le ? 'Vu le ' + court(jl(p.vu_le)) + ' à ' + hm(p.vu_le) : 'Accès envoyé, pas encore ouvert'}</span><button class="lien" data-acces="${p.id}">Nouveau lien</button><button class="lien rouge" data-couper="${p.id}">Couper</button></div>` : `<button class="btn" data-acces="${p.id}">Donner l'accès à ses missions</button>`}</section>`; }).join('')}</div>${S.equipe.length ? '' : '<div class="carte"><p>Ajoutez les personnes qui font le ménage, l\'accueil ou les réparations.</p></div>'}<button class="btn gold" data-act="pers">Ajouter une personne</button><section class="carte"><h3>Alertes</h3><p>${S.compte.telephone ? `Votre équipe peut vous prévenir sur WhatsApp au <b>${esc(S.compte.telephone)}</b>.` : 'Ajoutez votre WhatsApp pour que votre équipe puisse vous prévenir d\'un problème.'}</p><button class="btn" data-act="alerte">${S.compte.telephone ? 'Changer le numéro' : 'Ajouter mon WhatsApp'}</button></section>` };
    },
    argent() {
      const l = calc(mois), T = (k) => l.reduce((a, x) => a + x[k], 0), sans = l.flatMap(x => x.l).filter(r => !r.montant), env = S.envois.find(e => e.mois === mois);
      return { t: 'Argent', s: maj(nomMois(mois)), c: `<div class="somme">Votre commission<b>${argent(T('com'))}</b></div>`, h: `<div class="jours"><button class="btn" data-m="-1" aria-label="Mois précédent">‹</button><button class="btn mil" data-m="0">Ce mois-ci</button><button class="btn" data-m="1" aria-label="Mois suivant">›</button></div>`
        + (sans.length ? `<div class="carte info"><p><b>${pl(sans.length, 'réservation')} sans montant.</b> Les totaux ne sont pas complets.</p>${sans.slice(0, 6).map(r => `<button class="lien" data-resa="${r.id}">${esc(bien(r.bien_id).nom)}, ${court(r.arrivee)} (${esc(SRC[r.source])}) ›</button>`).join('')}</div>` : '')
        + `<section class="carte"><div class="ligne"><span>Argent reçu</span><strong>${argent(T('recu'))}</strong></div><div class="ligne"><span>Ménages</span><strong>${argent(T('menage'))}</strong></div><div class="ligne"><span>À reverser aux propriétaires</span><strong>${argent(T('reste'))}</strong></div></section><h2>Propriétaires</h2><div class="grille">`
        + l.filter(x => x.recu).map(x => `<section class="carte"><div class="ligne"><div><h3>${esc(x.b.proprietaire || 'Propriétaire à compléter')}</h3><span class="petit">${esc(x.b.nom)} · ${pl(x.l.length, 'séjour')}</span></div><strong>${argent(x.reste)}</strong></div><div class="boutons">${x.b.proprietaire_tel ? `<a class="btn vert" target="_blank" rel="noopener" href="${esc(wa(x.b.proprietaire_tel, releve(x)))}">Envoyer le relevé</a>` : ''}<button class="btn" data-verse="${x.b.id}|${x.paye ? '' : 1}">${x.paye ? 'Reversé ✓' : 'Marquer reversé'}</button></div></section>`).join('') + `</div>${l.some(x => x.recu) ? '' : '<div class="carte"><p>Pas encore de montant pour ce mois. Le mois compté est celui de l\'arrivée.</p></div>'}`
        + `<section class="carte"><h2>Ma compta</h2>${S.compte.compta ? `<p>Votre commission part dans la comptabilité de votre LLC.${env ? `<br><b>Déjà envoyé : ${argent(env.montant)}</b>` : ''}</p><button class="btn gold" data-act="compta">${env ? 'Mettre à jour dans Ma compta' : 'Envoyer dans Ma compta'}</button><button class="lien" data-act="delier">Ne plus relier Ma compta</button>` : '<p>Reliez l\'application Ma compta pour y envoyer votre commission chaque mois.</p><button class="btn" data-act="lier">Relier Ma compta</button>'}</section><p class="petit">Calcul indicatif, à vérifier avec votre comptable. Commission calculée sur le montant reçu.</p>` };
    },
    direct() {
      const l = directs(mois).sort((a, b) => b.arrivee.localeCompare(a.arrivee)), tot = l.reduce((a, r) => a + r.montant, 0);
      return { nav: 'jour', t: 'Réservations directes', s: maj(nomMois(mois)), c: `<div class="somme">Commission évitée, environ<b>${argent(Math.round(tot * TAUX))}</b></div>`, h: `<div class="jours"><button class="btn" data-m="-1" aria-label="Mois précédent">‹</button><button class="btn mil" data-m="0">Ce mois-ci</button><button class="btn" data-m="1" aria-label="Mois suivant">›</button></div>` + (l.map(r => `<section class="carte"><button type="button" class="nu" data-resa="${r.id}"><span class="ligne"><b>${esc(bien(r.bien_id).nom)}${r.voyageur ? ', ' + esc(r.voyageur) : ''}</b><strong>${argent(r.montant)}</strong></span><span class="petit">${court(r.arrivee)} au ${court(r.depart)} · ${r.caution ? 'caution ' + argent(r.caution) : 'pas de caution'}</span></button><button class="btn ${r.contrat_signe ? 'vert' : ''}" data-contrat="${r.id}">${contratDe(r) ? 'Contrat : ' + esc(etatC(contratDe(r), r)[1].toLowerCase()) : r.contrat_signe ? 'Contrat signé' : 'Faire signer le contrat'}</button></section>`).join('') || '<div class="carte"><p>Aucune réservation directe ce mois-ci.</p></div>') + `<button class="btn gold" data-act="direct">Ajouter une réservation directe</button><p class="petit">Estimation avec 18,6 % : 15,5 % de frais Airbnb et 20 % de TVA sur ces frais. Des frais de carte bancaire peuvent s'appliquer en direct. Un voyageur trouvé sur une plateforme doit y réserver.</p>` };
    },
  };
  function releve(x) {
    const X = { fr: ['Bonjour', 'Voici votre relevé pour', 'Total reçu :', 'Ménages :', 'Commission', 'À vous reverser :', 'Merci de votre confiance,'], ar: ['السلام', 'هادا الكشف ديالك ل', 'المجموع اللي دخل:', 'التنظيف:', 'العمولة', 'اللي غادي يرجع ليك:', 'شكرا على الثقة ديالك،'], en: ['Hello', 'Here is your statement for', 'Total received:', 'Cleaning:', 'Commission', 'To be paid to you:', 'Thank you for your trust,'] }[L];
    return `${X[0]} ${x.b.proprietaire || ''},\n\n${X[1]} ${x.b.nom}, ${nomMois(mois)} :\n\n${x.l.filter(r => r.montant).map(r => `• ${djma(r.arrivee)} - ${djma(r.depart)} : ${argent(r.montant)}`).join('\n')}\n\n${X[2]} ${argent(x.recu)}\n${X[3]} ${argent(x.menage)}\n${X[4]} (${String(x.b.commission).replace('.', ',')} %) : ${argent(x.com)}\n${X[5]} ${argent(x.reste)}\n\n${X[6]}\n${S.compte.societe}`;
  }
  function rendre() {
    const h = location.hash.slice(1), k = V[h] ? h : 'jour', v = V[k]();
    $('#titre').textContent = v.t; $('#sous').textContent = v.s; $('#chiffres').innerHTML = v.c || '';
    const fin = Math.round((D(S.acces_jusqua) - D(auj())) / 864e5);
    $('#vue').innerHTML = (DEMO && k !== 'jour' ? '<p class="petit">Démo : ce sont des exemples. Essayez tout, rien n\'est enregistré.</p>' : DEMO ? `<div class="carte info"><p><b>Démo : ce sont des exemples. Essayez tout, rien n'est enregistré.</b></p><div class="boutons"><a class="btn" href="/conciergerie/mission?demo" target="_blank">Voir l'espace employé</a><a class="btn" href="/conciergerie/contrat?demo" target="_blank">Voir un contrat</a><a class="btn gold" href="https://wa.me/212663285119?text=Bonjour%2C%20je%20suis%20int%C3%A9ress%C3%A9%20par%20l%27application%20Gestion%20Conciergerie." target="_blank" rel="noopener" data-vrai>Je veux cette application</a></div></div>` : '') + (!S.ecriture ? '<div class="carte alerte"><b>Votre accès est terminé.</b>Vous pouvez tout consulter, mais plus rien modifier.<a href="https://wa.me/212663285119?text=Bonjour%2C%20je%20souhaite%20renouveler%20Gestion%20Conciergerie." target="_blank" rel="noopener">Renouveler sur WhatsApp</a></div>' : fin <= 30 ? `<div class="carte info"><p>Votre accès se termine le ${court(S.acces_jusqua)}. <a href="https://wa.me/212663285119?text=Bonjour%2C%20je%20souhaite%20renouveler%20Gestion%20Conciergerie." target="_blank" rel="noopener">Renouveler</a></p></div>` : '') + v.h;
    $$('.menu a').forEach(a => a.getAttribute('href') === '#' + (v.nav || k) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  }
  addEventListener('hashchange', () => { if (S) { rendre(); scrollTo(0, 0); } });
  let larg = innerWidth >= 900; addEventListener('resize', () => { if (S && larg !== (innerWidth >= 900)) { larg = !larg; rendre(); } });

  const AIDE = { airbnb: 'Sur Airbnb : Calendrier, Disponibilité, Connecter un autre site.', booking: 'Sur Booking : Tarifs et disponibilités, Synchroniser les calendriers.', sundarly: 'Sur Sundarly : dans le calendrier de votre annonce.', direct: 'Dans les réglages du calendrier de votre site.', autre: 'Cherchez « calendrier iCal » dans les réglages du site.' };
  function fSite(id) {
    const b = bien(id), url = (s) => `https://llcfacile.com/calendrier/${b.ical_jeton}/${s}.ics`;
    fenetre(`Connecter ${b.nom}`, sel('source', 'Quel site ?', Object.entries(SRC), 'airbnb') + `<p class="petit" id="aide">${AIDE.airbnb}</p><p><b>1.</b> Copiez ce lien et collez-le dans le site. Il ferme là-bas les dates prises ailleurs.</p><div class="copie"><input readonly id="exp" value="${url('airbnb')}" aria-label="Lien à copier dans le site"><button type="button" class="btn" id="cop">Copier</button></div>` + ch('url', '2. Collez ici le lien donné par le site', '', 'url', 'placeholder="https://…" autocomplete="off"'), (v) => api('lien_ajouter', { ...v, bien_id: id }), { ok: 'Connecter', msg: 'Site connecté' });
    $('#c-source').addEventListener('change', (e) => { $('#aide').textContent = AIDE[e.target.value]; $('#exp').value = url(e.target.value); });
    $('#cop').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#exp').value); } catch (e) { $('#exp').select(); document.execCommand('copy'); } $('#cop').textContent = 'Copié'; });
  }
  const ACT = {
    identite: () => fIdentite(),
    alerte: () => fenetre('WhatsApp pour les alertes', ch('telephone', 'Votre numéro', S.compte.telephone, 'tel', 'placeholder="06…"'), (v) => api('reglages', v)),
    bien: () => fBien(), pers: () => fPers(), resa: () => fResa(), tache: () => fTache(), sync: () => synchro(false), direct: () => fResa(null, { source: 'direct' }),
    lier: () => fenetre('Relier Ma compta', ch('code', 'Votre code Ma compta', '', 'text', 'placeholder="LLCF-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters"'), (v) => api('lier_compta', v), { ok: 'Relier', msg: 'Ma compta est reliée' }),
    delier: () => essai(() => api('delier_compta'), 'Ma compta n\'est plus reliée'), compta: () => essai(() => api('envoyer_compta', { mois }), 'Envoyé dans Ma compta'),
  };
  $('#vue').addEventListener('click', (e) => {
    const t = e.target.closest('[data-act],[data-j],[data-s],[data-m],[data-tache],[data-fait],[data-envoi],[data-resa],[data-libre],[data-bien],[data-cal],[data-pers],[data-delier],[data-verse],[data-photos],[data-sphotos],[data-srep],[data-regle],[data-acces],[data-couper],[data-contrat],[data-mandat],[data-regles]'); if (!t) return; const d = t.dataset;
    if (d.act) ACT[d.act]();
    else if (d.j) { jour = +d.j ? plus(jour, +d.j) : auj(); rendre(); }
    else if (d.s) { debut = +d.s ? plus(debut, +d.s) : lundi(auj()); rendre(); }
    else if (d.m) { mois = +d.m ? new Date(Date.UTC(+mois.slice(0, 4), +mois.slice(5) - 1 + +d.m, 1)).toISOString().slice(0, 7) : auj().slice(0, 7); rendre(); }
    else if (d.fait) { const x = S.taches.find(y => y.id === d.fait); x.fait = !x.fait; rendre(); api('tache', { id: x.id, fait: x.fait }).catch(er => { x.fait = !x.fait; rendre(); toast(er.message); }); }
    else if (d.envoi) { const x = S.taches.find(y => y.id === d.envoi); api('tache', { id: x.id, envoye: true }).then(() => { x.envoye = true; rendre(); }).catch(() => { }); }
    else if (d.tache) fTache(S.taches.find(x => x.id === d.tache));
    else if (d.resa) fResa(resa(d.resa));
    else if (d.libre) { const [b, j] = d.libre.split('|'); fResa(null, { bien_id: b, arrivee: j }); }
    else if (d.bien) fBien(bien(d.bien));
    else if (d.contrat) fContrat('sejour', resa(d.contrat));
    else if (d.mandat) fContrat('mandat', bien(d.mandat));
    else if (d.regles) fRegles(bien(d.regles));
    else if (d.photos) { const x = S.taches.find(y => y.id === d.photos); photos({ tache_id: x.id }, `${nomT(x)}, ${bien(x.bien_id)?.nom || ''}`); }
    else if (d.sphotos) photos({ souci_id: d.sphotos }, 'Problème signalé');
    else if (d.srep) { const x = S.soucis.find(y => y.id === d.srep); fTache(null, { titre: x.texte || 'Réparation', bien_id: x.bien_id }); }
    else if (d.regle) essai(() => api('souci', { id: d.regle, regle: true }), 'Problème réglé');
    else if (d.acces) { const p = pers(d.acces); if (p.acces && !d.sur) { d.sur = 1; t.textContent = 'Remplacer le lien ?'; } else acces(p); }
    else if (d.couper) { if (!d.sur) { d.sur = 1; t.textContent = 'Confirmer'; } else essai(() => api('acces_couper', { id: d.couper }), 'Accès coupé'); }
    else if (d.cal) fSite(d.cal);
    else if (d.pers) fPers(pers(d.pers));
    else if (d.verse) { const [b, p] = d.verse.split('|'); essai(() => api('reverser', { bien_id: b, mois, paye: !!p })); }
    else if (d.delier) { if (!d.sur) { d.sur = 1; t.textContent = 'Confirmer'; } else essai(() => api('supprimer', { table: 'liens', id: d.delier }), 'Site retiré'); }
  });
  document.addEventListener('visibilitychange', () => { if (!DEMO && !document.hidden && S && !$('#dlg').open && store.get()) { charger().then(() => synchro(true)).catch(() => { }); } });
  // Nouvelles photos et alertes de l'équipe : relues chaque minute quand l'application est ouverte
  setInterval(async () => { if (DEMO || document.hidden || !S || $('#dlg').open || !store.get()) return; const av = S.soucis.filter(x => !x.regle_le).length; try { const y = scrollY; await charger(); scrollTo(0, y); if (S.soucis.filter(x => !x.regle_le).length > av) toast('Nouveau problème signalé par votre équipe'); } catch (e) { } }, 60000);
  if (!DEMO && 'serviceWorker' in navigator) navigator.serviceWorker.register('/conciergerie/sw.js', { scope: '/conciergerie/' }).catch(() => { });
  if (!DEMO) { const m = location.hash.match(/^#j=([A-Za-z0-9_-]{20,})$/); if (m) { store.set(m[1]); history.replaceState(null, '', location.pathname); } }
  if (DEMO) { document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="https://wa.me/"]'); if (a && !a.hasAttribute('data-vrai')) { e.preventDefault(); toast('Démo : le message partirait sur WhatsApp.'); } }, true); $('#sortir').hidden = true; const s = document.createElement('script'); s.src = '/conciergerie/demo.js?v=1'; s.onload = () => charger(); document.head.append(s); }
  else if (store.get()) charger().then(() => synchro(true)).catch((e) => { connexion(); if (!e.err) { $('#login-err').textContent = e.message; $('#login-err').hidden = false; } }); else { let em; try { em = localStorage.getItem('llcf-conc-e'); } catch (e) { } if (em) location.replace('/conciergerie/mission'); else connexion(); }
})();
