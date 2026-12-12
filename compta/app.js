// Ma compta – LLC Facile (llcfacile.com/compta)
// Application réservée aux clients LLC Facile : connexion par code d'accès, suivi des recettes / dépenses,
// factures jointes, dossier ZIP pour le comptable, accès comptable en lecture seule.
(() => {
  const app = document.getElementById('app');
  const API = app.dataset.endpoint;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WA = 'https://wa.me/212663285119';
  const KEY = 'llcf-compta';
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return mem; } },
    set(v) { mem = v; try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) { } },
  };
  let mem = null;

  // Catégories (owner = argent entre le propriétaire et la LLC, utile pour la déclaration fédérale)
  const CATS = {
    recette: [
      ['ventes', 'Ventes de produits'], ['services', 'Prestations de services'], ['commissions', 'Commissions / affiliation'],
      ['remboursement', 'Remboursement reçu'], ['autre_recette', 'Autre recette'],
      ['apport', 'Apport du propriétaire (argent personnel versé dans la LLC)', 1], ['pret_recu', 'Prêt reçu du propriétaire', 1],
      ['transfert', 'Virement entre vos comptes (ni recette ni dépense)', 2],
    ],
    depense: [
      ['marchandises', 'Achats de marchandises / stock'], ['pub', 'Publicité et marketing'], ['logiciels', 'Logiciels et abonnements'],
      ['frais_paiement', 'Frais bancaires, Stripe, PayPal'], ['sous_traitance', 'Sous-traitance et freelances'], ['honoraires', 'Honoraires (comptable, juriste…)'],
      ['frais_societe', 'Frais de la société (agent, État, LLC Facile)'], ['livraison', 'Transport et livraison'], ['deplacements', 'Déplacements'],
      ['materiel', 'Matériel et équipement'], ['remboursements_clients', 'Remboursements aux clients'], ['autre_depense', 'Autre dépense'],
      ['retrait', 'Retrait du propriétaire (argent versé à vous-même)', 1], ['pret_rembourse', 'Remboursement de prêt au propriétaire', 1],
      ['transfert', 'Virement entre vos comptes (ni recette ni dépense)', 2],
    ],
  };
  const CAT = Object.fromEntries([...CATS.recette, ...CATS.depense].map(([k, l, o]) => [k, { l, o: o || 0 }]));
  const catLabel = (k) => CAT[k]?.l ?? k;
  const catCourt = (k) => catLabel(k).replace(/ \(.*\)$/, '');
  // Pas de facture à demander pour les virements internes, les mouvements du propriétaire,
  // ni pour les ventes / frais / remboursements importés de Stripe ou PayPal (le relevé du service sert de justificatif)
  const needsPiece = (o) => !CAT[o.categorie]?.o && !(['stripe', 'paypal'].includes(o.source) && ['ventes', 'frais_paiement', 'remboursements_clients'].includes(o.categorie));
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MC = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const ML = ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'août', 'sep', 'oct', 'nov', 'déc'];
  const SYM = { USD: '$', EUR: '€', MAD: 'DH', CHF: 'CHF' };
  const money = (n, dev) => {
    const t = Math.abs(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const s = n < 0 ? '−' : '';
    return dev === 'USD' ? `${s}${t} $` : `${s}${t} ${SYM[dev] || dev}`;
  };
  const fdate = (d) => { const [y, m, j] = d.split('-'); return `${+j} ${MOIS[+m - 1]} ${y}`; };

  let S = { role: null, ecriture: false, compte: null, ops: [], year: new Date().getFullYear(), filter: 'tout', q: '' };

  // ---------------- API ----------------
  async function api(action, data = {}) {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', 'x-jeton': store.get() || '' }, body: JSON.stringify({ action, ...data }) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && action !== 'connexion') { store.set(null); showLogin(); }
    if (!r.ok) throw Object.assign(new Error(d.error || 'erreur'), { code: r.status, err: d.error, msg: d.message });
    return d;
  }
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2800); };

  // ---------------- Connexion ----------------
  const codeIn = $('#code');
  codeIn.addEventListener('input', () => {
    // Mise en forme automatique : XXXX-XXXX-XXXX-XXXX
    const raw = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
    codeIn.value = raw.match(/.{1,4}/g)?.join('-') ?? '';
  });
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#login-err'); err.hidden = true;
    const code = codeIn.value.trim();
    if (code.replace(/[^A-Z0-9]/gi, '').length < 12) { err.textContent = 'Saisissez le code complet reçu de LLC Facile (ex. LLCF-AB12-CD34-EF56).'; err.hidden = false; return; }
    const btn = e.submitter || $('#login-form button'); btn.disabled = true;
    try {
      const d = await api('connexion', { code });
      store.set(d.jeton);
      await loadApp();
    } catch (x) {
      err.textContent = x.err === 'bloque' ? 'Trop d’essais. Réessayez dans 15 minutes.'
        : x.err === 'inactif' ? 'Cet accès est désactivé. Contactez LLC Facile sur WhatsApp.'
        : x.err === 'code' ? 'Code incorrect. Vérifiez-le (les lettres O et I n’existent pas dans les codes).'
        : 'Connexion impossible. Vérifiez votre connexion internet.';
      err.hidden = false;
    } finally { btn.disabled = false; }
  });
  function showLogin() { $('#v-app').hidden = true; $('#v-login').hidden = false; setTimeout(() => codeIn.focus(), 50); }
  $('#logout').addEventListener('click', async () => { try { await api('deconnexion'); } catch (e) { } store.set(null); S.ops = []; showLogin(); });

  // ---------------- Chargement ----------------
  async function loadApp() {
    const d = await api('etat');
    S = { ...S, role: d.role, ecriture: d.ecriture, expire: d.expire, acces: d.acces_jusqua, compte: d.compte, ops: d.operations, connexions: d.connexions || [] };
    $('#v-login').hidden = true; $('#v-app').hidden = false;
    $('#who-soc').textContent = d.compte.societe + (d.role === 'comptable' ? ' · comptable' : '');
    $('#add').hidden = !S.ecriture;
    $('#acc-card').hidden = S.role !== 'client';
    // Années disponibles
    const ys = new Set([new Date().getFullYear(), ...S.ops.map(o => +o.date_op.slice(0, 4))]);
    const yl = [...ys].sort((a, b) => b - a);
    if (!ys.has(S.year)) S.year = yl[0];
    $('#year').innerHTML = yl.map(y => `<option ${y === S.year ? 'selected' : ''}>${y}</option>`).join('');
    banners();
    route();
    if (S.ecriture && S.connexions.some(c => !c.derniere_synchro || Date.now() - new Date(c.derniere_synchro) > 6 * 3600e3)) setTimeout(() => syncAll(), 800);
  }
  $('#year').addEventListener('change', (e) => { S.year = +e.target.value; route(); });

  function banners() {
    const b = [];
    const days = Math.round((new Date(S.acces + 'T23:59:59') - new Date()) / 864e5);
    const wa = (t) => `${WA}?text=${encodeURIComponent(t)}`;
    if (S.role === 'comptable') b.push(`<div class="banner info"><span>👋 Accès comptable de <b>${esc(S.compte.societe)}</b> : consultation et téléchargement uniquement.</span></div>`);
    else if (S.expire) b.push(`<div class="banner stop"><span>Votre accès gratuit à Ma compta est terminé depuis le ${fdate(S.acces)}. Vos données restent consultables et téléchargeables. Pour continuer à ajouter des opérations, renouvelez votre accès.</span><a class="btn" target="_blank" rel="noopener" href="${wa(`Bonjour, je souhaite renouveler mon accès à Ma compta pour ${S.compte.societe}.`)}">Renouveler sur WhatsApp</a></div>`);
    else if (days <= 30) b.push(`<div class="banner warn"><span>Votre accès gratuit se termine le <b>${fdate(S.acces)}</b> (dans ${days} jour${days > 1 ? 's' : ''}). Pensez à le renouveler pour continuer la saisie.</span><a class="btn ghost sm" target="_blank" rel="noopener" href="${wa(`Bonjour, je souhaite renouveler mon accès à Ma compta pour ${S.compte.societe}.`)}">Renouveler</a></div>`);
    $('#banners').innerHTML = b.join('');
  }

  // ---------------- Navigation ----------------
  const TITLES = {
    bord: ['Tableau de bord', ''], operations: ['Opérations', 'Chaque argent reçu ou dépensé par votre LLC, avec sa facture.'],
    factures: ['Factures', 'Toutes les pièces justificatives de l’année, classées par mois.'], comptes: ['Mes comptes', 'Connectez Stripe, PayPal, Wise et Mercury : vos opérations arrivent toutes seules.'], comptable: ['Comptable & export', 'Tout ce dont votre comptable a besoin, en un clic.'],
  };
  function route() {
    if ($('#v-app').hidden) return;
    const v = TITLES[location.hash.slice(1)] ? location.hash.slice(1) : 'bord';
    $$('.page').forEach(p => { p.hidden = p.id !== 'p-' + v; });
    $$('.tabs a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('#v-title').textContent = TITLES[v][0];
    $('#v-sub').textContent = v === 'bord' ? `${S.compte.societe} · année ${S.year}` : TITLES[v][1];
    ({ bord: renderBord, operations: renderOps, factures: renderDocs, comptes: renderComptes, comptable: renderCpt })[v]();
  }
  window.addEventListener('hashchange', route);

  const yearOps = () => S.ops.filter(o => o.date_op.startsWith(String(S.year)));
  const main = () => S.compte.devise;
  // Totaux par devise
  function totals(ops) {
    const t = {};
    for (const o of ops) {
      const x = t[o.devise] ??= { rec: 0, dep: 0, rec_h: 0, dep_h: 0, apport: 0, retrait: 0 };
      const own = CAT[o.categorie]?.o === 1;
      if (CAT[o.categorie]?.o === 2) continue;
      if (o.sens === 'recette') { x.rec += o.montant; if (!own) x.rec_h += o.montant; else x.apport += o.montant; }
      else { x.dep += o.montant; if (!own) x.dep_h += o.montant; else x.retrait += o.montant; }
    }
    return t;
  }

  // ---------------- Tableau de bord ----------------
  function renderBord() {
    const ops = yearOps();
    const dev = main();
    const T = totals(ops);
    const m = T[dev] || { rec_h: 0, dep_h: 0, apport: 0, retrait: 0 };
    const autres = Object.keys(T).filter(k => k !== dev);
    const other = (f) => { const l = autres.filter(k => f(T[k])); return l.length ? `<div class="s">+ ${l.map(k => money(f(T[k]), k)).join(' · ')}</div>` : ''; };
    const res = m.rec_h - m.dep_h;
    $('#kpis').innerHTML = `
      <div class="kpi in"><div class="k">Recettes ${S.year}</div><div class="v">${money(m.rec_h, dev)}</div>${other(x => x.rec_h) || '<div class="s">hors apports du propriétaire</div>'}</div>
      <div class="kpi out"><div class="k">Dépenses ${S.year}</div><div class="v">${money(m.dep_h, dev)}</div>${other(x => x.dep_h) || '<div class="s">hors retraits du propriétaire</div>'}</div>
      <div class="kpi res ${res < 0 ? 'neg' : ''}"><div class="k">Résultat (recettes − dépenses)</div><div class="v">${money(res, dev)}</div><div class="s">Indicatif : le résultat officiel est établi par votre comptable.</div></div>`;

    // Graphique mensuel (devise principale, hors mouvements du propriétaire)
    const pm = Array.from({ length: 12 }, () => ({ r: 0, d: 0 }));
    for (const o of ops) if (o.devise === dev && !CAT[o.categorie]?.o) pm[+o.date_op.slice(5, 7) - 1][o.sens === 'recette' ? 'r' : 'd'] += o.montant;
    const mx = Math.max(1, ...pm.flatMap(x => [x.r, x.d]));
    $('#chart').innerHTML = pm.map((x, i) => `<div class="m" title="${MOIS[i]} : recettes ${money(x.r, dev)}, dépenses ${money(x.d, dev)}">
      <div class="bars"><i class="b in" style="height:${(x.r / mx * 100).toFixed(1)}%"></i><i class="b out" style="height:${(x.d / mx * 100).toFixed(1)}%"></i></div>
      <span class="lab">${ML[i]}</span></div>`).join('');

    // À faire
    const sans = ops.filter(o => !o.piece && needsPiece(o));
    const todo = [];
    if (!S.ops.length) todo.push(['＋', `Ajoutez votre première opération : une vente, un abonnement, des frais Stripe… Avec la photo de la facture.`, 0]);
    const averif = ops.filter(o => o.a_verifier).length;
    if (averif) todo.push(['🔎', `<b>${averif} opération${averif > 1 ? 's' : ''} importée${averif > 1 ? 's' : ''} à vérifier</b> : choisissez la bonne catégorie. <a href="#operations" data-f="verif">Les vérifier</a>`, 0]);
    if (sans.length) todo.push(['📎', `<b>${sans.length} opération${sans.length > 1 ? 's' : ''} sans facture</b> en ${S.year}. <a href="#operations" data-f="sans">Les compléter</a>`, 0]);
    const now = new Date();
    if (S.year === now.getFullYear()) {
      const last = ops.map(o => o.date_op).sort().pop();
      const mois = MOIS[now.getMonth()];
      if (!ops.some(o => +o.date_op.slice(5, 7) === now.getMonth() + 1)) todo.push(['🗓️', `Rien encore pour ${mois}. Pensez à saisir vos opérations au fil de l'eau (ou une fois par semaine).`, 0]);
      else if (last) todo.push(['✓', `Dernière opération saisie : ${fdate(last)}.`, 1]);
    }
    todo.push(['📄', `Avant le 15 avril ${S.year + 1}, votre comptable prépare la déclaration fédérale de la LLC. <a href="#comptable">Préparer son dossier</a>`, 0]);
    if (!sans.length && ops.length) todo.unshift(['✓', `Toutes les opérations de ${S.year} ont leur facture. Bravo !`, 1]);
    $('#todo').innerHTML = todo.map(([i, t, ok]) => `<div class="todo"><span class="ic ${ok ? 'ok' : ''}">${i}</span><p>${t}</p></div>`).join('');
    $$('#todo a[data-f]').forEach(a => a.addEventListener('click', () => { S.filter = a.dataset.f; }));

    // Par catégorie
    const byCat = (sens, color) => {
      const g = {};
      for (const o of ops) if (o.sens === sens && o.devise === dev && !CAT[o.categorie]?.o) g[o.categorie] = (g[o.categorie] || 0) + o.montant;
      const arr = Object.entries(g).sort((a, b) => b[1] - a[1]);
      const tot = arr.reduce((s, x) => s + x[1], 0) || 1;
      return arr.length ? arr.map(([k, v]) => `<div class="cat"><div class="t"><span>${esc(catLabel(k))}</span><b>${money(v, dev)}</b></div><div class="g"><i style="width:${(v / tot * 100).toFixed(1)}%;background:${color}"></i></div></div>`).join('')
        : '<p class="empty">Rien pour le moment.</p>';
    };
    $('#cat-out').innerHTML = byCat('depense', 'var(--out)');
    $('#cat-in').innerHTML = byCat('recette', 'var(--in)');
    $('#owner').innerHTML = `<div class="ow"><div><span>Apports et prêts du propriétaire</span><b>${money(m.apport, dev)}</b></div>
      <div><span>Retraits et remboursements au propriétaire</span><b>${money(m.retrait, dev)}</b></div>
      <div><span>Nombre d'opérations</span><b>${ops.filter(o => CAT[o.categorie]?.o === 1).length}</b></div></div>`;
  }

  // ---------------- Opérations ----------------
  const ICON_CLIP = '<svg viewBox="0 0 24 24"><path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>';
  function opRow(o) {
    const [, m, j] = o.date_op.split('-');
    const own = CAT[o.categorie]?.o;
    return `<div class="op" data-id="${o.id}" role="button" tabindex="0">
      <div class="d"><b>${+j}</b><span>${MC[+m - 1]}</span></div>
      <div class="l"><b>${o.a_verifier ? '<em class="av">À vérifier</em>' : ''}${esc(o.libelle)}</b><span>${esc(catCourt(o.categorie))}${o.tiers ? ' · ' + esc(o.tiers) : ''}${o.source ? ` · <i class="src">via ${esc(SRC[o.source]?.n || o.source)}</i>` : ''}</span></div>
      ${o.piece ? `<button type="button" class="pc ok" data-view="${o.id}">${ICON_CLIP}Facture</button>` : !needsPiece(o) ? '<span></span>' : `<span class="pc no">${ICON_CLIP}Sans facture</span>`}
      <div class="amt ${own === 2 ? 'int' : o.sens === 'recette' ? 'in' : 'out'}">${o.sens === 'recette' ? '+' : '−'} ${money(o.montant, o.devise)}</div>
    </div>`;
  }
  function renderOps() {
    $$('#p-operations .seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === S.filter)));
    $('#q').value = S.q;
    const q = S.q.toLowerCase();
    const ops = yearOps().filter(o =>
      (S.filter === 'tout' || (S.filter === 'sans' ? !o.piece && needsPiece(o) : S.filter === 'verif' ? o.a_verifier : o.sens === S.filter)) &&
      (!q || [o.libelle, o.tiers, o.note, catLabel(o.categorie), String(o.montant)].some(x => String(x || '').toLowerCase().includes(q))));
    if (!ops.length) {
      $('#ops').innerHTML = `<div class="card empty" style="text-align:center">${S.ops.length ? 'Aucune opération ne correspond.' : `Aucune opération pour le moment.${S.ecriture ? '<br><br><button type="button" class="btn gold" id="add2">+ Ajouter ma première opération</button>' : ''}`}</div>`;
      $('#add2')?.addEventListener('click', () => openOp());
      return;
    }
    const groups = {};
    for (const o of ops) (groups[o.date_op.slice(0, 7)] ??= []).push(o);
    const dev = main();
    $('#ops').innerHTML = Object.entries(groups).map(([k, arr]) => {
      const t = totals(arr)[dev] || { rec: 0, dep: 0 };
      return `<div class="month"><span>${MOIS[+k.slice(5) - 1]} ${k.slice(0, 4)}</span><span>+ ${money(t.rec, dev)} · − ${money(t.dep, dev)}</span></div>
      <div class="list">${arr.map(opRow).join('')}</div>`;
    }).join('');
  }
  $$('#p-operations .seg button').forEach(b => b.addEventListener('click', () => { S.filter = b.dataset.f; renderOps(); }));
  $('#q').addEventListener('input', (e) => { S.q = e.target.value; renderOps(); $('#q').focus(); });
  $('#ops').addEventListener('click', (e) => {
    const v = e.target.closest('[data-view]');
    if (v) { e.stopPropagation(); return viewPiece(v.dataset.view); }
    const r = e.target.closest('.op'); if (r) openOp(S.ops.find(o => o.id === r.dataset.id));
  });
  $('#ops').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('op')) e.target.click(); });

  // ---------------- Factures ----------------
  function renderDocs() {
    const ops = yearOps().filter(o => o.piece);
    if (!ops.length) { $('#docs').innerHTML = `<div class="card empty" style="text-align:center">Aucune facture pour ${S.year}. Ajoutez-les depuis une opération (photo ou fichier).</div>`; return; }
    const groups = {};
    for (const o of ops) (groups[o.date_op.slice(0, 7)] ??= []).push(o);
    $('#docs').innerHTML = Object.entries(groups).map(([k, arr]) => `<div class="month"><span>${MOIS[+k.slice(5) - 1]} ${k.slice(0, 4)}</span><span>${arr.length} pièce${arr.length > 1 ? 's' : ''}</span></div>
      <div class="docs">${arr.map(o => `<button type="button" class="doc" data-view="${o.id}"><span class="ic">${o.piece_type === 'application/pdf' ? 'PDF' : 'IMG'}</span>
        <div><b>${esc(o.libelle)}</b><span>${fdate(o.date_op)} · ${o.sens === 'recette' ? '+' : '−'} ${money(o.montant, o.devise)}</span></div></button>`).join('')}</div>`).join('');
  }
  $('#docs').addEventListener('click', (e) => { const v = e.target.closest('[data-view]'); if (v) viewPiece(v.dataset.view); });

  async function viewPiece(id) {
    const o = S.ops.find(x => x.id === id);
    const dlg = $('#viewer'), body = $('#viewer-body');
    $('#viewer-t').textContent = o ? `${o.libelle} – ${fdate(o.date_op)}` : 'Facture';
    body.innerHTML = '<p class="loading" style="color:#ccc">Chargement…</p>';
    dlg.showModal();
    try {
      const d = await api('piece_url', { id });
      const dl = await api('piece_url', { id, telecharger: true });
      $('#viewer-dl').href = dl.url;
      body.innerHTML = d.type === 'application/pdf' ? `<iframe src="${esc(d.url)}" title="Facture"></iframe>`
        : d.type === 'image/heic' ? `<p style="color:#ddd;padding:20px;text-align:center">Photo au format HEIC (iPhone) : utilisez « Ouvrir / télécharger ».</p>`
        : `<img src="${esc(d.url)}" alt="Facture">`;
    } catch (e) { body.innerHTML = '<p style="color:#fff">Impossible d’ouvrir ce fichier.</p>'; }
  }
  $('#viewer-x').addEventListener('click', () => $('#viewer').close());
  $('#viewer').addEventListener('click', (e) => { if (e.target.id === 'viewer') $('#viewer').close(); });

  // ---------------- Ajouter / modifier ----------------
  const dlg = $('#dlg');
  let cur = null, sens = 'depense', newFile = null, removePiece = false;
  function setSens(s, keepCat) {
    sens = s;
    $$('#dlg .sens button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === s)));
    const sel = $('#f-cat'), old = sel.value;
    sel.innerHTML = `<option value="">Choisir…</option>` + CATS[s].map(([k, l, o]) => `<option value="${k}">${esc(l)}</option>`).join('');
    if (keepCat && CATS[s].some(c => c[0] === old)) sel.value = old;
    $('#f-tiers-l').textContent = s === 'recette' ? 'Client' : 'Fournisseur';
  }
  $$('#dlg .sens button').forEach(b => b.addEventListener('click', () => { if (!dlg.dataset.ro) setSens(b.dataset.s, true); }));
  function pieceCur() {
    const box = $('#piece-cur');
    if (newFile) {
      const img = newFile.type.startsWith('image/') && newFile.type !== 'image/heic' ? `<img src="${URL.createObjectURL(newFile)}" alt="">` : '<span>📄</span>';
      box.innerHTML = `<div class="piece-cur">${img}<span class="n">${esc(newFile.name)} <small>(${(newFile.size / 1048576).toFixed(1)} Mo)</small></span><button type="button" class="link danger" id="pc-x">Retirer</button></div>`;
    } else if (cur?.piece && !removePiece) {
      box.innerHTML = `<div class="piece-cur"><span>📎</span><span class="n">${esc(cur.piece_nom || 'Facture jointe')}</span><button type="button" class="link" id="pc-v">Voir</button>${S.ecriture ? '<button type="button" class="link danger" id="pc-x">Retirer</button>' : ''}</div>`;
    } else box.innerHTML = '';
    $('#pc-x')?.addEventListener('click', () => { if (newFile) newFile = null; else removePiece = true; pieceCur(); });
    $('#pc-v')?.addEventListener('click', () => viewPiece(cur.id));
  }
  // Réduit les grandes photos (moins de 2 Mo, plus rapides à envoyer)
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 1.5e6) return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
      return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
    } catch (e) { return file; }
  }
  for (const id of ['#f-photo', '#f-file']) $(id).addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];
    const type = f.type || (/\.heic$/i.test(f.name) ? 'image/heic' : '');
    if (!ok.includes(type)) return toast('Format non accepté : PDF, JPG, PNG ou photo uniquement.');
    let file = type === f.type ? f : new File([f], f.name, { type });
    file = await shrink(file);
    if (file.size > 10 * 1048576) return toast('Fichier trop lourd (10 Mo maximum).');
    newFile = file; removePiece = false; pieceCur();
  });

  function openOp(o = null) {
    cur = o; newFile = null; removePiece = false;
    const ro = !S.ecriture;
    dlg.dataset.ro = ro ? '1' : '';
    $('#dlg-t').textContent = ro ? 'Opération' : o ? 'Modifier l’opération' : 'Nouvelle opération';
    setSens(o?.sens || 'depense');
    $('#f-montant').value = o ? String(o.montant.toFixed(2)).replace('.', ',') : '';
    $('#f-devise').value = o?.devise || main();
    const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    $('#f-date').value = o?.date_op || (S.year === new Date().getFullYear() ? today.toISOString().slice(0, 10) : `${S.year}-12-31`);
    $('#f-cat').value = o?.categorie || '';
    $('#f-lib').value = o?.libelle || '';
    $('#f-tiers').value = o?.tiers || '';
    $('#f-note').value = o?.note || '';
    $$('#op-form input, #op-form select, #op-form textarea').forEach(i => { i.disabled = ro; });
    $('.piece-btns').hidden = ro; $('#op-save').hidden = ro; $('#op-del').hidden = ro || !o;
    $('#op-cancel').textContent = ro ? 'Fermer' : 'Annuler';
    $('#op-err').hidden = true;
    pieceCur();
    dlg.showModal();
    if (!ro && !o) setTimeout(() => $('#f-montant').focus(), 60);
  }
  $('#add').addEventListener('click', () => openOp());
  $('#dlg-x').addEventListener('click', () => dlg.close());
  $('#op-cancel').addEventListener('click', () => dlg.close());

  $('#op-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#op-err'); err.hidden = true;
    const montant = Number($('#f-montant').value.replace(/\s/g, '').replace(',', '.'));
    const v = { date_op: $('#f-date').value, categorie: $('#f-cat').value, libelle: $('#f-lib').value.trim() };
    const miss = [!(montant > 0) && 'le montant', !v.date_op && 'la date', !v.categorie && 'la catégorie', !v.libelle && 'la description'].filter(Boolean);
    if (miss.length) { err.textContent = 'Complétez ' + miss.join(', ') + '.'; err.hidden = false; return; }
    const fd = new FormData();
    if (cur) fd.append('id', cur.id);
    fd.append('sens', sens); fd.append('montant', String(montant)); fd.append('devise', $('#f-devise').value);
    for (const [k, val] of Object.entries(v)) fd.append(k, val);
    fd.append('tiers', $('#f-tiers').value.trim()); fd.append('note', $('#f-note').value.trim());
    if (newFile) fd.append('piece', newFile, newFile.name);
    const btn = $('#op-save'); btn.disabled = true; btn.textContent = newFile ? 'Envoi de la facture…' : 'Enregistrement…';
    try {
      if (cur && removePiece && !newFile) await api('retirer_piece', { id: cur.id });
      const r = await fetch(API, { method: 'POST', headers: { 'x-jeton': store.get() || '' }, body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.status === 401) { store.set(null); dlg.close(); return showLogin(); }
      if (!r.ok) throw new Error(d.error);
      const i = S.ops.findIndex(o => o.id === d.operation.id);
      if (i >= 0) S.ops[i] = d.operation; else S.ops.unshift(d.operation);
      S.ops.sort((a, b) => b.date_op.localeCompare(a.date_op));
      const y = +d.operation.date_op.slice(0, 4);
      if (![...$('#year').options].some(o => +o.value === y)) { $('#year').insertAdjacentHTML('beforeend', `<option>${y}</option>`); }
      dlg.close();
      toast(cur ? 'Opération modifiée' : 'Opération ajoutée ✓');
      route();
    } catch (x) {
      err.textContent = { type: 'Format de fichier non accepté.', taille: 'Fichier trop lourd (10 Mo maximum).', expire: 'Votre accès est terminé : renouvelez-le pour ajouter des opérations.', champs: 'Vérifiez les champs.' }[x.message] || 'Enregistrement impossible. Vérifiez votre connexion et réessayez.';
      err.hidden = false;
    } finally { btn.disabled = false; btn.textContent = 'Enregistrer'; }
  });
  $('#op-del').addEventListener('click', async () => {
    if (!cur || !confirm('Supprimer cette opération et sa facture ?')) return;
    try { await api('supprimer', { id: cur.id }); S.ops = S.ops.filter(o => o.id !== cur.id); dlg.close(); toast('Opération supprimée'); route(); }
    catch (e) { toast('Suppression impossible'); }
  });


  // ---------------- Comptes connectés (Stripe, PayPal, Wise, Mercury) ----------------
  const SRC = {
    stripe: { n: 'Stripe', c: '#635BFF', d: 'Paiements par carte de vos clients, frais et versements.', champs: [['cle', 'Clé restreinte (commence par rk_live_)', 'rk_live_…']],
      etapes: ['Ouvrez dashboard.stripe.com et connectez-vous.', 'Allez dans <b>Développeurs → Clés API</b>, puis <b>« Créer une clé restreinte »</b>.', 'Nom : <b>Ma compta LLC Facile</b>. Dans la liste, mettez <b>« Balance » (Solde) sur « Lecture »</b>, laissez tout le reste sur « Aucun ».', 'Cliquez sur <b>Créer la clé</b>, puis copiez-la et collez-la ci-dessous.'] },
    paypal: { n: 'PayPal', c: '#003087', d: 'Paiements reçus, frais et retraits vers votre banque.', champs: [['client_id', 'Client ID', 'AY…'], ['cle', 'Secret', 'EL…']],
      etapes: ['Ouvrez developer.paypal.com et connectez-vous avec votre compte PayPal Business.', 'Allez dans <b>Apps &amp; Credentials</b>, choisissez l\'onglet <b>Live</b>, puis <b>Create App</b> (nom : Ma compta).', 'Dans les options de l\'application, cochez <b>« Transaction search »</b> et enregistrez (l\'activation peut prendre quelques heures).', 'Copiez le <b>Client ID</b> et le <b>Secret</b> ci-dessous.'] },
    wise: { n: 'Wise', c: '#163300', d: 'Virements reçus et envoyés, paiements par carte Wise.', champs: [['cle', 'Jeton d\'API', 'xxxxxxxx-xxxx-…']],
      etapes: ['Ouvrez wise.com et connectez-vous à votre compte Business.', 'Allez dans <b>Paramètres → Intégrations et outils → Jetons d\'API</b>.', 'Cliquez sur <b>Ajouter un nouveau jeton</b>, nom : Ma compta, accès : <b>Lecture seule</b>.', 'Copiez le jeton et collez-le ci-dessous.'] },
    mercury: { n: 'Mercury', c: '#5266EB', d: 'Votre compte bancaire américain : virements, carte, versements.', champs: [['cle', 'Jeton d\'API', 'secret-token:mercury_production_…']],
      etapes: ['Ouvrez app.mercury.com et connectez-vous.', 'Allez dans <b>Settings → Developers → API Tokens</b> (ou « API Access »).', 'Cliquez sur <b>Generate API Token</b> et choisissez <b>« Read Only »</b> (lecture seule).', 'Copiez le jeton et collez-le ci-dessous.'] },
  };
  const ago = (iso) => { if (!iso) return 'jamais'; const m = Math.round((Date.now() - new Date(iso)) / 6e4); return m < 2 ? 'à l\'instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `le ${new Date(iso).toLocaleDateString('fr-FR')}`; };
  function renderComptes() {
    const conns = S.connexions || [];
    $('#cx').innerHTML = Object.entries(SRC).map(([k, s]) => {
      const c = conns.find(x => x.fournisseur === k);
      const etat = !c ? '<span class="cx-st off">Non connecté</span>'
        : c.derniere_erreur ? `<span class="cx-st err">⚠️ ${esc(c.derniere_erreur)}</span>`
        : `<span class="cx-st on">✓ Connecté · synchronisé ${ago(c.derniere_synchro)} · ${c.nb_importees} opération${c.nb_importees > 1 ? 's' : ''} importée${c.nb_importees > 1 ? 's' : ''}</span>`;
      const btns = !S.ecriture ? '' : c
        ? `<button type="button" class="btn ghost sm" data-sync="${c.id}">Synchroniser</button><button type="button" class="btn ghost sm" data-cnx="${k}">Changer la clé</button><button type="button" class="link danger" data-off="${c.id}">Déconnecter</button>`
        : `<button type="button" class="btn gold sm" data-cnx="${k}">Connecter ${s.n}</button>`;
      return `<div class="cx-card"><div class="cx-logo" style="background:${s.c}">${s.n[0]}</div><div class="cx-body"><b>${c ? esc(c.libelle || s.n) : s.n}</b><p>${s.d}</p>${etat}</div><div class="cx-btns">${btns}</div></div>`;
    }).join('');
  }
  $('#cx').addEventListener('click', async (e) => {
    const t = e.target;
    if (t.dataset.cnx) return openCnx(t.dataset.cnx);
    if (t.dataset.sync) { t.disabled = true; t.textContent = 'Synchronisation…'; await syncAll(t.dataset.sync, true); return; }
    if (t.dataset.off) {
      if (!confirm('Déconnecter ce compte ? Les opérations déjà importées restent dans Ma compta.')) return;
      try { await api('connexion_retirer', { id: t.dataset.off }); S.connexions = S.connexions.filter(c => c.id !== t.dataset.off); renderComptes(); toast('Compte déconnecté'); } catch (x) { toast('Action impossible'); }
    }
  });
  let cnxK = null;
  function openCnx(k) {
    cnxK = k; const s = SRC[k];
    $('#cnx-t').textContent = `Connecter ${s.n}`;
    $('#cnx-steps').innerHTML = s.etapes.map(x => `<li>${x}</li>`).join('');
    $('#cnx-fields').innerHTML = s.champs.map(([n, l, ph]) => `<div class="f"><label for="cnx-${n}">${l}</label><input id="cnx-${n}" autocomplete="off" spellcheck="false" dir="ltr" placeholder="${esc(ph)}"></div>`).join('');
    $('#cnx-depuis').value = `${new Date().getFullYear()}-01-01`;
    $('#cnx-err').hidden = true;
    $('#cnx').showModal();
  }
  $('#cnx-x').addEventListener('click', () => $('#cnx').close());
  $('#cnx-cancel').addEventListener('click', () => $('#cnx').close());
  $('#cnx-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#cnx-err'); err.hidden = true;
    const btn = $('#cnx-go'); btn.disabled = true; btn.textContent = 'Vérification de la clé…';
    try {
      const d = await api('connexion_ajouter', { fournisseur: cnxK, cle: $('#cnx-cle').value, client_id: $('#cnx-client_id')?.value || '', depuis: $('#cnx-depuis').value });
      S.connexions = [...(S.connexions || []).filter(c => c.fournisseur !== cnxK), d.connexion];
      $('#cnx').close(); renderComptes();
      toast(`${SRC[cnxK].n} connecté ✓ Import des opérations…`);
      await syncAll(d.connexion.id, true);
    } catch (x) {
      err.textContent = x.msg || (x.err === 'expire' ? 'Votre accès est terminé : renouvelez-le pour connecter un compte.' : 'Connexion impossible. Vérifiez la clé et réessayez.');
      err.hidden = false;
    } finally { btn.disabled = false; btn.textContent = 'Connecter'; }
  });
  // Synchronisation : à l'ouverture (si plus de 6 h) ou à la demande. Relance tant que l'import n'est pas fini.
  let syncing = false;
  async function syncAll(id = '', bruit = false) {
    if (syncing || !S.ecriture) return; syncing = true;
    $('#cx-state').textContent = 'Synchronisation en cours…';
    let total = 0, tours = 0, erreurs = [];
    try {
      for (;;) {
        const d = await api('synchroniser', id ? { id } : {});
        S.connexions = d.connexions;
        total += d.resultats.reduce((a, r) => a + r.ajoutees, 0);
        erreurs = d.resultats.filter(r => r.erreur);
        if (d.resultats.every(r => r.complet) || ++tours > 8) break;
        $('#cx-state').textContent = `Import en cours… ${total} opérations`;
      }
      if (total) { const e2 = await api('etat'); S.ops = e2.operations; }
      $('#cx-state').textContent = '';
      if (total || bruit) toast(total ? `${total} nouvelle${total > 1 ? 's' : ''} opération${total > 1 ? 's' : ''} importée${total > 1 ? 's' : ''}` : erreurs.length ? 'Synchronisation : un compte a un problème' : 'Tout est à jour ✓');
    } catch (x) { $('#cx-state').textContent = ''; if (bruit) toast('Synchronisation impossible pour le moment'); }
    finally { syncing = false; if (!$('#v-app').hidden) route(); }
  }
  $('#sync-all').addEventListener('click', () => syncAll('', true));

  // ---------------- Comptable & export ----------------
  function renderCpt() {
    const c = S.compte;
    if (S.role !== 'client') return;
    $('#acc').innerHTML = c.comptable
      ? `<p>✅ Votre comptable a un accès <b>en lecture seule</b> (code se terminant par <b dir="ltr">${esc(c.comptable_indice)}</b>). Il voit vos opérations et télécharge vos factures, sans rien pouvoir modifier.</p>
         <div class="acc-btns"><button type="button" class="btn ghost" id="acc-new">Créer un nouveau code</button><button type="button" class="btn ghost" id="acc-del">Retirer l'accès</button></div>`
      : `<p>Donnez à votre comptable un accès <b>en lecture seule</b> : il consulte vos opérations et télécharge vos factures quand il veut, sans vous les redemander.</p>
         <button type="button" class="btn navy" id="acc-new">Créer un accès pour mon comptable</button>`;
    $('#acc-new').addEventListener('click', async () => {
      if (c.comptable && !confirm('L’ancien code de votre comptable ne marchera plus. Continuer ?')) return;
      try {
        const d = await api('code_comptable');
        c.comptable = true; c.comptable_indice = d.code.slice(-4);
        const msg = `Bonjour,\n\nVoici votre accès en lecture seule à la comptabilité de ${c.societe} (application Ma compta de LLC Facile) :\n👉 ${location.origin}/compta\nCode d'accès : ${d.code}\n\nVous y trouverez toutes les opérations et les factures, et pouvez télécharger le dossier complet de l'année.`;
        renderCpt();
        $('#acc').insertAdjacentHTML('afterbegin', `<div class="codebox" dir="ltr">${esc(d.code)}</div><p class="hint">Notez ce code maintenant : il ne sera plus affiché.</p>
          <div class="acc-btns" style="margin-bottom:14px"><button type="button" class="btn gold" id="acc-copy">Copier le message</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">Envoyer sur WhatsApp</a><a class="btn ghost" href="mailto:?subject=${encodeURIComponent('Accès comptable – ' + c.societe)}&body=${encodeURIComponent(msg)}">Envoyer par e-mail</a></div>`);
        $('#acc-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(msg); toast('Message copié'); } catch (e) { toast('Copie impossible'); } });
      } catch (e) { toast('Création impossible'); }
    });
    $('#acc-del')?.addEventListener('click', async () => {
      if (!confirm('Retirer l’accès de votre comptable ?')) return;
      try { await api('retirer_comptable'); c.comptable = false; renderCpt(); toast('Accès retiré'); } catch (e) { toast('Action impossible'); }
    });
  }

  const slug = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'operation';
  const pieceName = (o, n) => {
    const ext = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic' }[o.piece_type] || 'pdf';
    return `${o.date_op}_${o.sens === 'recette' ? 'recette' : 'depense'}_${slug(o.libelle)}_${o.montant.toFixed(2)}${o.devise}_${String(n).padStart(3, '0')}.${ext}`;
  };
  function csv(ops, names = {}) {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['Date', 'Type', 'Catégorie', 'Description', 'Client / fournisseur', 'Montant', 'Devise', 'Recette', 'Dépense', 'Mouvement propriétaire (déclaration fédérale)', 'Facture', 'Note'];
    const rows = [...ops].sort((a, b) => a.date_op.localeCompare(b.date_op)).map(o => [
      o.date_op, o.sens === 'recette' ? 'Recette' : 'Dépense', catLabel(o.categorie), o.libelle, o.tiers, o.montant.toFixed(2).replace('.', ','), o.devise,
      o.sens === 'recette' ? o.montant.toFixed(2).replace('.', ',') : '', o.sens === 'depense' ? o.montant.toFixed(2).replace('.', ',') : '',
      CAT[o.categorie]?.o === 1 ? 'Oui' : CAT[o.categorie]?.o === 2 ? 'Virement interne' : '', o.piece ? (names[o.id] || 'Oui') : 'Non', o.note]);
    return '﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n');
  }
  const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  const base = () => `${slug(S.compte.societe)}_compta_${S.year}`;

  $('#csv').addEventListener('click', () => {
    const ops = yearOps(); if (!ops.length) return toast(`Aucune opération en ${S.year}`);
    download(new Blob([csv(ops)], { type: 'text/csv;charset=utf-8' }), base() + '.csv');
  });

  let fflate = null;
  $('#zip').addEventListener('click', async () => {
    const ops = yearOps(); if (!ops.length) return toast(`Aucune opération en ${S.year}`);
    const st = $('#zip-state'), btn = $('#zip'); btn.disabled = true;
    try {
      st.textContent = 'Préparation…';
      fflate ??= await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js');
      const { pieces } = await api('pieces', { annee: S.year });
      const files = {}, names = {};
      const withP = ops.filter(o => o.piece).sort((a, b) => a.date_op.localeCompare(b.date_op));
      let n = 0, fail = 0;
      for (const o of withP) {
        const p = pieces.find(x => x.id === o.id);
        n++; st.textContent = `Téléchargement des factures… ${n} / ${withP.length}`;
        if (!p?.url) { fail++; continue; }
        try {
          const r = await fetch(p.url); if (!r.ok) throw 0;
          const nm = pieceName(o, n);
          const dir = `Factures/${o.date_op.slice(0, 7)}_${slug(MOIS[+o.date_op.slice(5, 7) - 1])}`;
          files[`${dir}/${nm}`] = [new Uint8Array(await r.arrayBuffer()), { level: 0 }];
          names[o.id] = `${dir}/${nm}`;
        } catch (e) { fail++; }
      }
      files[`Tableau_operations_${S.year}.csv`] = fflate.strToU8(csv(ops, names));
      files['Recapitulatif.html'] = fflate.strToU8(recapHtml());
      files['LISEZ-MOI.txt'] = fflate.strToU8(`Dossier comptable ${S.year} – ${S.compte.societe}\r\nExporté le ${new Date().toLocaleString('fr-FR')} depuis Ma compta (LLC Facile).\r\n\r\n- Tableau_operations_${S.year}.csv : toutes les opérations (s'ouvre avec Excel). La colonne « Facture » donne le fichier correspondant.\r\n- Factures/ : les pièces justificatives classées par mois.\r\n- Recapitulatif.html : totaux par catégorie et par mois.\r\n\r\nLes opérations « Mouvement propriétaire » sont les apports, prêts et retraits entre le propriétaire et la LLC (utiles pour la déclaration fédérale).\r\n`);
      st.textContent = 'Création du fichier…';
      const zip = fflate.zipSync(files);
      download(new Blob([zip], { type: 'application/zip' }), base() + '.zip');
      st.textContent = `Dossier prêt : ${ops.length} opérations, ${withP.length - fail} factures.` + (fail ? ` ${fail} facture(s) n'ont pas pu être ajoutées : réessayez.` : '');
    } catch (e) { st.textContent = 'Le dossier n’a pas pu être créé. Vérifiez votre connexion et réessayez.'; }
    finally { btn.disabled = false; }
  });

  function recapHtml() {
    const ops = yearOps(), T = totals(ops);
    const rows = Object.entries(T).map(([d, t]) => `<tr><td>${d}</td><td>${money(t.rec_h, d)}</td><td>${money(t.dep_h, d)}</td><td><b>${money(t.rec_h - t.dep_h, d)}</b></td><td>${money(t.apport, d)}</td><td>${money(t.retrait, d)}</td></tr>`).join('');
    const cats = {};
    for (const o of ops) { const k = `${o.sens}|${o.categorie}|${o.devise}`; cats[k] = (cats[k] || 0) + o.montant; }
    const catRows = Object.entries(cats).sort().map(([k, v]) => { const [s, c, d] = k.split('|'); return `<tr><td>${s === 'recette' ? 'Recette' : 'Dépense'}</td><td>${esc(catLabel(c))}</td><td style="text-align:right">${money(v, d)}</td></tr>`; }).join('');
    const pm = {};
    for (const o of ops) { const k = `${o.date_op.slice(0, 7)}|${o.devise}`; const x = pm[k] ??= { r: 0, d: 0 }; x[o.sens === 'recette' ? 'r' : 'd'] += o.montant; }
    const mRows = Object.entries(pm).sort().map(([k, x]) => { const [m, d] = k.split('|'); return `<tr><td>${MOIS[+m.slice(5) - 1]} ${m.slice(0, 4)}</td><td>${money(x.r, d)}</td><td>${money(x.d, d)}</td></tr>`; }).join('');
    const sans = ops.filter(o => !o.piece && needsPiece(o)).length;
    return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Récapitulatif ${S.year} – ${esc(S.compte.societe)}</title>
<style>body{font:14px/1.5 Arial,sans-serif;color:#0E1B2C;max-width:900px;margin:30px auto;padding:0 20px}h1{font-size:22px;margin:0}h2{font-size:16px;margin:26px 0 8px;border-bottom:2px solid #D4A63A;padding-bottom:4px}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #E2DED6;padding:7px 9px;text-align:left}th{background:#F4F2EE}.m{color:#6B7585;font-size:12.5px}</style></head><body>
<h1>${esc(S.compte.societe)} – récapitulatif ${S.year}</h1><p class="m">Établi le ${new Date().toLocaleDateString('fr-FR')} depuis Ma compta (LLC Facile) · ${ops.length} opérations · ${ops.filter(o => o.piece).length} factures jointes${sans ? ` · ${sans} opération(s) sans facture` : ''}. Document de suivi, à vérifier par le comptable.</p>
<h2>Totaux</h2><table><tr><th>Devise</th><th>Recettes</th><th>Dépenses</th><th>Résultat indicatif</th><th>Apports / prêts du propriétaire</th><th>Retraits / remboursements au propriétaire</th></tr>${rows}</table>
<h2>Par catégorie</h2><table><tr><th>Type</th><th>Catégorie</th><th>Montant</th></tr>${catRows}</table>
<h2>Par mois</h2><table><tr><th>Mois</th><th>Recettes (tout compris)</th><th>Dépenses (tout compris)</th></tr>${mRows}</table>
</body></html>`;
  }
  $('#print').addEventListener('click', () => {
    if (!yearOps().length) return toast(`Aucune opération en ${S.year}`);
    const w = window.open('', '_blank');
    if (!w) return download(new Blob([recapHtml()], { type: 'text/html' }), base() + '_recapitulatif.html');
    w.document.write(recapHtml().replace('</body>', '<script>setTimeout(()=>print(),300)<\/script></body>')); w.document.close();
  });

  // ---------------- Installation (Windows, Mac, téléphone) ----------------
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('#install-card').hidden = false; });
  $('#install').addEventListener('click', async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#install-card').hidden = true; });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/compta/sw.js', { scope: '/compta/' }).catch(() => { });

  // ---------------- Démarrage ----------------
  // Ouverture depuis l'admin LLC Facile : /compta/#j=<jeton de session>
  { const m = location.hash.match(/^#j=([A-Za-z0-9_-]{20,})$/); if (m) { store.set(m[1]); history.replaceState(null, '', location.pathname); } }
  if (store.get()) loadApp().catch(() => showLogin()); else showLogin();
})();
