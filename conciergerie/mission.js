// Gestion Conciergerie – espace employé (ménage, accueil, jardin…) : /conciergerie/mission#e=<lien personnel>. Français et darija.
(() => {
  const API = 'https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-conciergerie', KEY = 'llcf-conc-e', KL = 'llcf-conc-l';
  const $ = (s, r = document) => r.querySelector(s), esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mem = {}; const lire = (k) => { try { return localStorage.getItem(k) ?? mem[k]; } catch (e) { return mem[k]; } }, ecrire = (k, v) => { mem[k] = v; try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } };
  const TX = {
    fr: { bonjour: 'Bonjour', auj: 'Aujourd\'hui', demain: 'Demain', retard: 'Pas encore terminé', apres: 'Prochains jours', rien: 'Pas de mission aujourd\'hui.', arrivee: 'Arrivée', depart: 'Départ', menage: 'Ménage', reparation: 'Réparation', mission: 'Mission', avant: 'À finir avant', a: 'à', pers: 'personnes', carte: 'Ouvrir la carte', photo: 'Prendre une photo', encore: 'Ajouter une photo', photos: 'photo(s) envoyée(s)', fini: 'C\'est fini, tout est prêt', finiv: 'Terminé à', delai: 'dans les délais', tard: 'en retard', annuler: 'Je n\'ai pas fini', souci: 'Signaler un problème', soucin: 'problème(s) signalé(s)', quoi: 'Quel est le problème ?', ex: 'Ex. la douche fuit', envoyer: 'Envoyer', fermer: 'Annuler', envoi: 'Envoi de la photo…', recu: 'Photo envoyée', merci: 'Merci, votre responsable est prévenu dans l\'application.', wa: 'Prévenir aussi sur WhatsApp', besoin: 'Prenez d\'abord une photo.', lien: 'Ce lien ne marche plus. Demandez-en un nouveau à votre responsable.', ouvrir: 'Ouvrez le lien envoyé par votre responsable sur WhatsApp.', net: 'Pas de connexion. Réessayez.', err: 'Petit problème. Réessayez.', pjointe: 'Photo ajoutée', bravo: 'Bravo, c\'est noté !', wam: (b, t) => `Bonjour, il y a un problème${b ? ' à ' + b : ''}${t ? ' : ' + t : ''}. La photo est dans l'application.` },
    en: { bonjour: 'Hello', auj: 'Today', demain: 'Tomorrow', retard: 'Not finished yet', apres: 'Next days', rien: 'No task today.', arrivee: 'Arrival', depart: 'Departure', menage: 'Cleaning', reparation: 'Repair', mission: 'Task', avant: 'Finish before', a: 'at', pers: 'guests', carte: 'Open the map', photo: 'Take a photo', encore: 'Add a photo', photos: 'photo(s) sent', fini: 'Done, everything is ready', finiv: 'Finished at', delai: 'on time', tard: 'late', annuler: 'I am not finished', souci: 'Report a problem', soucin: 'problem(s) reported', quoi: 'What is the problem?', ex: 'E.g. the shower is leaking', envoyer: 'Send', fermer: 'Cancel', envoi: 'Sending the photo…', recu: 'Photo sent', merci: 'Thank you, your manager can see it in the app.', wa: 'Also tell them on WhatsApp', besoin: 'Take a photo first.', lien: 'This link no longer works. Ask your manager for a new one.', ouvrir: 'Open the link your manager sent you on WhatsApp.', net: 'No connection. Try again.', err: 'Something went wrong. Try again.', pjointe: 'Photo added', bravo: 'Well done, it is saved!', wam: (b, t) => `Hello, there is a problem${b ? ' at ' + b : ''}${t ? ': ' + t : ''}. The photo is in the app.` },
    ar: { bonjour: 'السلام', auj: 'اليوم', demain: 'غدا', retard: 'مازال ما تسالات', apres: 'الأيام الجاية', rien: 'ما كاين حتى مهمة اليوم.', arrivee: 'وصول الضيوف', depart: 'خروج الضيوف', menage: 'التنظيف', reparation: 'إصلاح', mission: 'مهمة', avant: 'خاصها تسالي قبل', a: 'مع', pers: 'د الناس', carte: 'شوف الخريطة', photo: 'صوّر', encore: 'زيد تصويرة', photos: 'د التصاور تصيفطو', fini: 'ساليت، كلشي واجد', finiv: 'تسالات مع', delai: 'فالوقت', tard: 'بتأخير', annuler: 'مازال ما ساليت', souci: 'كاين شي مشكل', soucin: 'د المشاكل تبلّغو', quoi: 'شنو هو المشكل؟', ex: 'مثلا: الدوش كيقطر', envoyer: 'صيفط', fermer: 'رجوع', envoi: 'التصويرة كتصيفط…', recu: 'التصويرة تصيفطات', merci: 'شكرا، المسؤول ديالك وصلو الخبر فالتطبيق.', wa: 'علمو حتى فواتساب', besoin: 'صوّر الأول.', lien: 'هاد الرابط ما بقاش خدام. طلب رابط جديد من المسؤول.', ouvrir: 'حل الرابط اللي صيفط ليك المسؤول فواتساب.', net: 'ما كاينش الأنترنيت. عاود جرب.', err: 'وقع مشكل صغير. عاود جرب.', pjointe: 'التصويرة تزادت', bravo: 'مزيان، تسجلات!', wam: (b, t) => `السلام، كاين شي مشكل${b ? ' ف ' + b : ''}${t ? ': ' + t : ''}. التصويرة كاينة فالتطبيق.` },
  };
  const DEMO = new URLSearchParams(location.search).has('demo');
  let L = TX[lire(KL)] ? lire(KL) : 'fr', S = null, enCours = false; const T = (k) => TX[L][k];
  const auj = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const heure = (d) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Casablanca', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
  const jourDe = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
  const date = (j) => new Date(j + 'T12:00:00Z').toLocaleDateString({ fr: 'fr-FR', ar: 'ar-MA-u-nu-latn', en: 'en-GB' }[L], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3500); };
  async function api(action, data, form) {
    if (DEMO) try { return await window.DEMO.mission(action, data, form); } catch (e) { throw new Error(T(e.photo ? 'besoin' : 'err')); }
    let r; const h = { 'x-jeton': lire(KEY) || '' };
    if (form) form.append('action', action); else h['content-type'] = 'application/json';
    try { r = await fetch(API, { method: 'POST', headers: h, body: form || JSON.stringify({ action, ...data }) }); } catch (e) { throw new Error(T('net')); }
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) { if (action !== 'employe_connexion') ecrire(KEY, null); S = null; throw Object.assign(new Error(T('lien')), { lien: 1 }); }
    if (!r.ok) throw new Error(d.error === 'photo' ? T('besoin') : L === 'fr' && d.message || T('err'));
    return d;
  }
  // Photo réduite dans le téléphone : envoi rapide, et les données de position sont retirées.
  async function reduire(f) {
    const u = URL.createObjectURL(f);
    try { const i = new Image(); await new Promise((ok, ko) => { i.onload = ok; i.onerror = ko; i.src = u; });
      const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return await new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error(T('err'))), 'image/jpeg', .8));
    } catch (e) { throw new Error(T('err')); } finally { URL.revokeObjectURL(u); }
  }
  const choisir = () => new Promise(ok => { const i = $('#fichier'); i.value = ''; i.onchange = () => ok(i.files[0] || null); i.click(); });
  const nom = (t) => t.titre || T(['arrivee', 'depart', 'menage', 'reparation'].includes(t.type) ? t.type : 'mission');
  function carte(t) {
    const a = auj(), ouvert = t.jour <= a && S.ecriture, limite = t.avant || null, tard = t.fait && (jourDe(t.fait_le) > t.jour || (limite && jourDe(t.fait_le) === t.jour && heure(t.fait_le) > limite));
    return `<section class="carte mis ${t.fait ? 'finie' : ''}"><div class="ligne"><h3>${esc(nom(t))}</h3><strong dir="ltr">${esc(t.heure || '')}</strong></div>${t.bien ? `<p><b>${esc(t.bien)}</b>${t.adresse ? `<br><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.adresse)}">${esc(t.adresse)} · ${T('carte')}</a>` : ''}</p>` : ''}`
      + (limite && !t.fait ? `<p class="etat-non">${T('avant')} <span dir="ltr">${esc(limite)}</span></p>` : '') + (t.voyageur ? `<p>${esc(t.voyageur)}${t.nb ? `, ${t.nb} ${T('pers')}` : ''}</p>` : '') + (t.consignes ? `<p class="consigne" dir="auto">${esc(t.consignes).replace(/\n/g, '<br>')}</p>` : '')
      + (t.fait ? `<p class="${tard ? 'etat-non' : 'etat-ok'}">${T('finiv')} <span dir="ltr">${heure(t.fait_le)}</span>, ${tard ? T('tard') : T('delai')}</p>` : '') + (t.photos || t.soucis ? `<p class="petit">${[t.photos && `${t.photos} ${T('photos')}`, t.soucis && `${t.soucis} ${T('soucin')}`].filter(Boolean).join(' · ')}</p>` : '')
      + (ouvert ? `<button class="btn block" data-photo="${t.id}">${t.photos ? T('encore') : T('photo')}</button>${t.fait ? `<button class="lien" data-annuler="${t.id}">${T('annuler')}</button>` : `<button class="btn gold block" data-fini="${t.id}">${T('fini')}</button>`}<button class="btn block rouge" data-souci="${t.id}">${T('souci')}</button>` : '') + '</section>';
  }
  function rendre(msg) {
    document.documentElement.lang = L; document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr'; document.querySelectorAll('#langue button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === L));
    if (!S) { $('#titre').textContent = T('bonjour'); $('#sous').textContent = ''; $('#vue').innerHTML = `<div class="carte"><p>${esc(msg || T('ouvrir'))}</p></div>`; return; }
    const a = auj(), l = S.taches, j = l.filter(t => t.jour === a), av = l.filter(t => t.jour < a && !t.fait), ap = l.filter(t => t.jour > a), jours = [...new Set(ap.map(t => t.jour))].slice(0, 7);
    $('#soc').textContent = S.societe; $('#titre').textContent = `${T('bonjour')} ${S.prenom}`; $('#sous').textContent = date(a);
    $('#vue').innerHTML = (av.length ? `<h2>${T('retard')}</h2>${av.map(carte).join('')}` : '') + `<h2>${T('auj')}</h2>` + (j.sort((x, y) => x.fait - y.fait).map(carte).join('') || `<div class="carte"><p>${T('rien')}</p></div>`) + (jours.length ? `<h2>${T('apres')}</h2>` + jours.map(d => `<p class="petit"><b>${esc(date(d))}</b></p>${ap.filter(t => t.jour === d).map(carte).join('')}`).join('') : '');
  }
  async function charger() { try { S = await api('e_etat'); rendre(); } catch (e) { if (e.lien) rendre(e.message); else if (!S) rendre(e.message); else toast(e.message); } }
  async function photo(id) {
    const f = await choisir(); if (!f) return;
    toast(T('envoi')); const d = new FormData(); d.append('tache_id', id); d.append('photo', await reduire(f), 'photo.jpg'); await api('e_photo', null, d); await charger(); toast(T('recu'));
  }
  function souci(t) {
    let img = null; const f = $('#dlg-f');
    f.innerHTML = `<h2 id="dlg-t">${T('souci')}</h2><p>${esc(t.bien || nom(t))}</p><button type="button" class="btn block" id="sp">${T('photo')}</button><div class="ch"><label for="st">${T('quoi')}</label><textarea id="st" maxlength="1000" placeholder="${esc(T('ex'))}"></textarea></div><div class="err" role="alert" hidden></div><button class="btn gold block" type="submit">${T('envoyer')}</button><button type="button" class="btn block" id="sf">${T('fermer')}</button>`;
    const dire = (m) => { $('.err', f).textContent = m; $('.err', f).hidden = false; };
    $('#sp').onclick = async () => { const x = await choisir(); if (!x) return; try { img = await reduire(x); $('#sp').textContent = T('pjointe') + ' ✓'; } catch (e) { dire(e.message); } };
    $('#sf').onclick = () => $('#dlg').close();
    f.onsubmit = async (e) => {
      e.preventDefault(); const b = $('[type=submit]', f), tx = $('#st').value.trim(); if (b.disabled) return; if (!img && !tx) return dire(T('quoi')); b.disabled = true;
      try { const d = new FormData(); d.append('tache_id', t.id); d.append('texte', tx); if (img) d.append('photo', img, 'photo.jpg'); await api('e_souci', null, d);
        let n = String(S.telephone || '').replace(/\D/g, ''); if (n.startsWith('00')) n = n.slice(2); else if (n.startsWith('0')) n = '212' + n.slice(1);
        f.innerHTML = `<h2 id="dlg-t">${T('recu') && T('merci')}</h2>${n ? `<a class="btn vert block" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${encodeURIComponent(TX[L].wam(t.bien, tx))}">${T('wa')}</a>` : ''}<button type="button" class="btn block" id="sf2">OK</button>`; $('#sf2').onclick = () => $('#dlg').close(); charger();
      } catch (x) { dire(x.message); b.disabled = false; }
    };
    $('#dlg').showModal();
  }
  $('#vue').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-photo],[data-fini],[data-annuler],[data-souci]'); if (!b || enCours) return; const d = b.dataset;
    if (d.souci) return souci(S.taches.find(t => t.id === d.souci));
    enCours = true;
    try { if (d.photo) await photo(d.photo); else { await api(d.fini ? 'e_fini' : 'e_annuler', { id: d.fini || d.annuler }); await charger(); if (d.fini) toast(T('bravo')); } } catch (x) { toast(x.message); if (x.lien) rendre(x.message); }
    enCours = false;
  });
  $('#langue').addEventListener('click', (e) => { const l = e.target.closest('[data-l]')?.dataset.l; if (l) { L = l; ecrire(KL, L); rendre(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !enCours && !$('#dlg').open) charger(); });
  setInterval(() => { if (!document.hidden && S && !enCours && !$('#dlg').open) charger(); }, 120000);
  (async () => {
    { const q = new URLSearchParams(location.search).get('l'); if (TX[q]) L = q; }
    rendre(' ');
    if (DEMO) { document.addEventListener('click', (e) => { if (e.target.closest('a[href^="https://wa.me/"]')) e.preventDefault(); }, true); await new Promise(ok => { const s = document.createElement('script'); s.src = '/conciergerie/demo.js?v=1'; s.onload = ok; document.head.append(s); }); return charger(); }
    const m = location.hash.match(/^#e=([A-Za-z0-9_-]{40,})$/);
    if (m) { history.replaceState(null, '', location.pathname); try { ecrire(KEY, (await api('employe_connexion', { lien: m[1] })).jeton); } catch (e) { if (!lire(KEY)) return rendre(e.message); } }
    if (lire(KEY)) charger(); else rendre();
  })();
})();
