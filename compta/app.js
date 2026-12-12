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
      ['retrait_especes', 'Retrait d\'espèces au distributeur avec la carte de la LLC (l\'argent reste à la LLC)', 2],
      ['transfert', 'Virement entre vos comptes (ni recette ni dépense)', 2],
    ],
  };
  const CAT = Object.fromEntries([...CATS.recette, ...CATS.depense].map(([k, l, o]) => [k, { l, o: o || 0 }]));
  // Équivalent américain de chaque catégorie (12 déc. 2026, demandé par Angélica : export au plus près des usages américains).
  // g = groupe du compte de résultat : inc (ventes), ret (retours), oth (autres produits), cogs (coût des marchandises), exp (charges),
  // own_in / own_out / loan_in / loan_out (mouvements du propriétaire, à part du résultat), trf (virement interne).
  const US = {
    ventes: ['Gross receipts – product sales', 'inc'], services: ['Gross receipts – services', 'inc'], commissions: ['Gross receipts – commissions / affiliate', 'inc'],
    remboursement: ['Other income – refunds received', 'oth'], autre_recette: ['Other income', 'oth'],
    apport: ['Owner contribution (capital)', 'own_in'], pret_recu: ['Loan from owner', 'loan_in'],
    marchandises: ['Cost of goods sold – purchases', 'cogs'], pub: ['Advertising & marketing', 'exp'], logiciels: ['Software & subscriptions', 'exp'],
    frais_paiement: ['Bank & merchant fees', 'exp'], sous_traitance: ['Contract labor', 'exp'], honoraires: ['Legal & professional fees', 'exp'],
    frais_societe: ['Taxes, licenses & registered agent', 'exp'], livraison: ['Shipping & delivery', 'exp'], deplacements: ['Travel', 'exp'],
    materiel: ['Equipment (review: expense or asset)', 'exp'], remboursements_clients: ['Returns & refunds to customers', 'ret'], autre_depense: ['Other expenses', 'exp'],
    retrait: ['Owner distribution (draw)', 'own_out'], pret_rembourse: ['Loan repayment to owner', 'loan_out'], transfert: ['Transfer between own accounts', 'trf'], retrait_especes: ['Cash withdrawal (petty cash)', 'trf'],
  };
  const usCat = (k) => US[k]?.[0] ?? k;
  const usGrp = (k) => US[k]?.[1] ?? 'exp';
  const OWN = { own_in: 'Apports du propriétaire / Owner contributions', own_out: 'Retraits du propriétaire / Owner distributions', loan_in: 'Prêts reçus du propriétaire / Loans from owner', loan_out: 'Prêts remboursés au propriétaire / Loan repayments to owner' };
  // Taux de conversion vers le dollar (par année, gardés sur cet appareil) : les montants américains se déclarent en USD.
  const RKEY = () => `llcf-taux-${S.year}`;
  const rates = () => { try { return JSON.parse(localStorage.getItem(RKEY()) || '{}'); } catch (e) { return {}; } };
  const setRate = (d, v) => { const r = rates(); if (v > 0) r[d] = v; else delete r[d]; try { localStorage.setItem(RKEY(), JSON.stringify(r)); } catch (e) { } };
  const rateOf = (d) => d === 'USD' ? 1 : (rates()[d] || null);
  const toUsd = (o) => { const r = rateOf(o.devise); return r ? Math.round(o.montant * r * 100) / 100 : null; };
  // Moyen de paiement d'une dépense (12 déc. 2026) : marqueur en tête de la note.
  // llc = compte ou carte de la LLC (par défaut) ; especes = espèces retirées au distributeur avec la carte de la LLC ; perso = argent personnel.
  const PAY = { especes: '[Payé en espèces de la LLC]', perso: '[Payé avec mon argent personnel]' };
  const payOf = (o) => o?.sens === 'depense' ? (Object.entries(PAY).find(([, m]) => (o.note || '').startsWith(m))?.[0] || 'llc') : 'llc';
  const noteSans = (n) => { let t = n || ''; for (const m of Object.values(PAY)) if (t.startsWith(m)) t = t.slice(m.length).trim(); return t; };
  const PAY_L = { llc: 'Compte LLC / LLC account', especes: 'Espèces de la LLC / LLC petty cash', perso: 'Argent personnel / Paid by owner' };
  // Espèces : retraits au distributeur − dépenses payées en espèces, par devise
  function caisse(ops) {
    const c = {};
    for (const o of ops) {
      if (o.categorie === 'retrait_especes') (c[o.devise] ??= { in: 0, out: 0 }).in += o.montant;
      else if (payOf(o) === 'especes') (c[o.devise] ??= { in: 0, out: 0 }).out += o.montant;
    }
    return c;
  }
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
    for (const [dv, x] of Object.entries(caisse(ops))) {
      const reste = Math.round((x.in - x.out) * 100) / 100;
      if (reste > 0) todo.push(['💵', `<b>${money(reste, dv)} d'espèces retirées</b> avec la carte de la LLC sans ticket de dépense en face. Ajoutez les tickets (« Payé avec : espèces de la LLC »), ou notez un « Retrait du propriétaire » si vous avez gardé cet argent pour vous.`, 0]);
      else if (reste < 0) todo.push(['💵', `Vous avez noté plus de dépenses en espèces (${money(x.out, dv)}) que de retraits au distributeur (${money(x.in, dv)}). Vérifiez s'il manque un retrait, ou si une partie a été payée avec votre argent personnel.`, 0]);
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
    $('#f-paye-w').hidden = s !== 'depense';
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
    $('#f-note').value = noteSans(o?.note);
    $('#f-paye').value = payOf(o);
    $('#f-paye-hint').hidden = true;
    $$('#op-form input, #op-form select, #op-form textarea').forEach(i => { i.disabled = ro; });
    $('.piece-btns').hidden = ro; $('#op-save').hidden = ro; $('#op-del').hidden = ro || !o;
    $('#op-cancel').textContent = ro ? 'Fermer' : 'Annuler';
    $('#op-err').hidden = true;
    pieceCur();
    dlg.showModal();
    if (!ro && !o) setTimeout(() => $('#f-montant').focus(), 60);
  }
  $('#add').addEventListener('click', () => openOp());
  $('#f-paye').addEventListener('change', () => {
    const h = $('#f-paye-hint'), v = $('#f-paye').value;
    h.textContent = v === 'perso' ? 'L’application notera toute seule que vous avez avancé cet argent à votre LLC.' : v === 'especes' ? 'N’oubliez pas de noter aussi le retrait au distributeur (catégorie « Retrait d’espèces au distributeur »).' : '';
    h.hidden = !h.textContent;
  });
  // « Les bons réflexes » : ouvert tant que le client ne l'a pas refermé (mémorisé sur l'appareil)
  { const t = $('#tips'); try { t.open = localStorage.getItem('llcf-tips') !== 'ferme'; } catch (e) { t.open = true; }
    t.addEventListener('toggle', () => { try { localStorage.setItem('llcf-tips', t.open ? 'ouvert' : 'ferme'); } catch (e) { } }); }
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
    const paye = sens === 'depense' && !CAT[v.categorie]?.o ? $('#f-paye').value : 'llc';
    const noteTxt = $('#f-note').value.trim();
    fd.append('tiers', $('#f-tiers').value.trim()); fd.append('note', (PAY[paye] ? PAY[paye] + (noteTxt ? ' ' + noteTxt : '') : noteTxt).slice(0, 1000));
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
      // Payé avec l'argent personnel : l'application note toute seule l'avance du propriétaire (une seule fois par dépense)
      if (paye === 'perso' && !S.ops.some(x => x.categorie === 'apport' && (x.note || '').includes(`#${d.operation.id}`))) {
        try {
          const f2 = new FormData();
          for (const [k, val] of Object.entries({ sens: 'recette', montant: String(montant), devise: d.operation.devise, date_op: d.operation.date_op, categorie: 'apport',
            libelle: `Avance personnelle : ${d.operation.libelle}`.slice(0, 200), tiers: 'Propriétaire', note: `Créé automatiquement : dépense payée avec votre argent personnel (réf. dépense #${d.operation.id}).` })) f2.append(k, val);
          const r2 = await fetch(API, { method: 'POST', headers: { 'x-jeton': store.get() || '' }, body: f2 });
          const d2 = await r2.json().catch(() => ({}));
          if (r2.ok && d2.operation) S.ops.unshift(d2.operation);
        } catch (e) { }
      }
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
    try {
      await api('supprimer', { id: cur.id }); S.ops = S.ops.filter(o => o.id !== cur.id);
      const lie = S.ops.find(x => x.categorie === 'apport' && (x.note || '').includes(`#${cur.id})`));
      if (lie && confirm('Supprimer aussi l’avance personnelle notée automatiquement pour cette dépense ?')) { await api('supprimer', { id: lie.id }); S.ops = S.ops.filter(o => o.id !== lie.id); }
      dlg.close(); toast('Opération supprimée'); route();
    }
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
    renderRates();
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
  // ---------- Rapport « à l'américaine » (USD) ----------
  function usReport(ops) {
    const R = { inc: {}, ret: {}, oth: {}, cogs: {}, exp: {}, own: { own_in: 0, own_out: 0, loan_in: 0, loan_out: 0 }, missing: new Set(), months: {} };
    for (const o of ops) {
      const g = usGrp(o.categorie), v = toUsd(o);
      if (g === 'trf') continue;
      if (v === null) { R.missing.add(o.devise); continue; }
      if (g in R.own) R.own[g] += v;
      else R[g][o.categorie] = (R[g][o.categorie] || 0) + v;
      if (!(g in R.own)) { const m = R.months[o.date_op.slice(0, 7)] ??= { i: 0, e: 0 }; if (['inc', 'oth'].includes(g)) m.i += v; else m.e += v; }
    }
    const sum = (x) => Object.values(x).reduce((a, b) => a + b, 0);
    R.gross = sum(R.inc); R.returns = sum(R.ret); R.net_sales = R.gross - R.returns; R.cogs_t = sum(R.cogs);
    R.gross_profit = R.net_sales - R.cogs_t; R.other = sum(R.oth); R.exp_t = sum(R.exp); R.net = R.gross_profit + R.other - R.exp_t;
    R.review = ops.filter(o => o.a_verifier).length; R.noPiece = ops.filter(o => !o.piece && needsPiece(o)).length;
    return R;
  }
  // Petit générateur .xlsx (plusieurs feuilles, en-têtes en gras, nombres au format 0,00), sans bibliothèque en plus de fflate.
  function xlsx(sheets) {
    const X = (v) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
    const col = (i) => { let n = '', x = i + 1; while (x) { const m = (x - 1) % 26; n = String.fromCharCode(65 + m) + n; x = (x - m - 1) / 26; } return n; };
    const files = {};
    const sheetXml = ({ rows, widths = [] }) => {
      const cols = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
      const data = rows.map((r, ri) => `<row r="${ri + 1}">${(r.cells || r).map((v, ci) => {
        if (v === null || v === undefined || v === '') return '';
        const ref = col(ci) + (ri + 1), bold = r.b ? 1 : 0;
        return typeof v === 'number' ? `<c r="${ref}" s="${bold ? 3 : 2}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${bold ? ' s="1"' : ''}><is><t xml:space="preserve">${X(v)}</t></is></c>`;
      }).join('')}</row>`).join('');
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${data}</sheetData></worksheet>`;
    };
    sheets.forEach((sh, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = fflate.strToU8(sheetXml(sh)); });
    files['[Content_Types].xml'] = fflate.strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
    files['_rels/.rels'] = fflate.strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    files['xl/workbook.xml'] = fflate.strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((sh, i) => `<sheet name="${X(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
    files['xl/_rels/workbook.xml.rels'] = fflate.strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    files['xl/styles.xml'] = fflate.strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
    return fflate.zipSync(files);
  }
  function workbook(ops, names = {}) {
    const R = usReport(ops), rs = rates(), H = (...c) => ({ b: 1, cells: c }), r2 = (n) => Math.round(n * 100) / 100;
    const devs = [...new Set(ops.map(o => o.devise))].filter(d => d !== 'USD');
    const sorted = [...ops].sort((a, b) => a.date_op.localeCompare(b.date_op));
    const own = (k) => ({ own_in: 'Apport / Contribution', own_out: 'Retrait / Distribution', loan_in: 'Prêt reçu / Loan from owner', loan_out: 'Prêt remboursé / Loan repayment' }[usGrp(k)] || (usGrp(k) === 'trf' ? 'Virement interne / Internal transfer' : ''));
    const block = (title, obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => ['', `${usCat(k)} — ${catCourt(k)}`, r2(v)]);
    const summary = [
      H(`${S.compte.societe} — Exercice / Fiscal year ${S.year}`), [`Exporté le / Exported on ${new Date().toISOString().slice(0, 10)} — Ma compta (LLC Facile)`], [],
      H('Taux vers le dollar / Exchange rates to USD'), ...(devs.length ? devs.map(d => [`1 ${d} =`, rs[d] ? rs[d] : 'à compléter / missing', 'USD']) : [['Toutes les opérations sont en USD / All transactions in USD']]), [],
      H('Compte de résultat (USD) / Profit & Loss (USD)'),
      H('Ventes / Gross receipts', '', r2(R.gross)), ...block('', R.inc),
      ['Retours / Returns & allowances', '', r2(-R.returns)], H('Ventes nettes / Net sales', '', r2(R.net_sales)),
      ['Coût des marchandises / Cost of goods sold', '', r2(-R.cogs_t)], H('Marge brute / Gross profit', '', r2(R.gross_profit)),
      ['Autres produits / Other income', '', r2(R.other)], ...block('', R.oth),
      H('Charges / Expenses', '', r2(-R.exp_t)), ...block('', R.exp),
      H('Résultat net / Net income', '', r2(R.net)), [],
      H('Mouvements avec le propriétaire (USD) / Transactions with the owner (USD)'),
      ...Object.entries(OWN).map(([k, l]) => [l, '', r2(R.own[k])]),
      ['(Utiles pour la déclaration fédérale / Needed for the federal filing)'], [],
      ...(Object.keys(caisse(ops)).length ? [H('Espèces de la LLC / Petty cash'), ...Object.entries(caisse(ops)).map(([dv, x]) => [`${dv} : retraits ${x.in.toFixed(2)} − dépenses ${x.out.toFixed(2)} / withdrawals − cash expenses`, 'Reste / Balance', r2(x.in - x.out)]), []] : []),
      ['Dépenses payées avec l\'argent personnel / Expenses paid by owner', '', ops.filter(o => payOf(o) === 'perso').length],
      H('Contrôles / Checks'), ['Opérations / Transactions', '', ops.length], ['À vérifier / To review', '', R.review], ['Sans facture / Missing receipt', '', R.noPiece],
      ...(R.missing.size ? [[`Taux manquant pour : ${[...R.missing].join(', ')} — montants USD incomplets / Missing rate: USD totals incomplete`]] : []),
    ];
    const tx = [H('Date', 'Type', 'Category (US)', 'Catégorie', 'Description', 'Client / fournisseur — Payee', 'Montant / Amount', 'Devise / Currency', 'Taux / Rate', 'Montant USD / Amount USD', 'Propriétaire ou virement / Owner or transfer', 'Payé avec / Paid with', 'À vérifier / To review', 'Facture / Receipt', 'Source', 'Note'),
      ...sorted.map(o => [o.date_op, o.sens === 'recette' ? 'Recette / Income' : 'Dépense / Expense', usCat(o.categorie), catCourt(o.categorie), o.libelle, o.tiers, r2(o.montant), o.devise, rateOf(o.devise) ?? '', toUsd(o) ?? '', own(o.categorie), o.sens === 'depense' && !CAT[o.categorie]?.o ? PAY_L[payOf(o)] : '', o.a_verifier ? 'Oui / Yes' : '', o.piece ? (names[o.id] || 'Oui / Yes') : (needsPiece(o) ? 'Non / No' : ''), o.source || 'manuel', o.note])];
    const ownOps = sorted.filter(o => usGrp(o.categorie) in R.own);
    const ow = [H('Date', 'Type', 'Description', 'Montant / Amount', 'Devise / Currency', 'Montant USD / Amount USD'),
      ...ownOps.map(o => [o.date_op, own(o.categorie), o.libelle, r2(o.montant), o.devise, toUsd(o) ?? '']), [],
      ...Object.entries(OWN).map(([k, l]) => ({ b: 1, cells: [l, '', '', '', 'USD', r2(R.own[k])] }))];
    const mo = [H('Mois / Month', 'Recettes USD / Income USD', 'Dépenses USD / Expenses USD', 'Résultat USD / Net USD'),
      ...Object.entries(R.months).sort().map(([m, x]) => [m, r2(x.i), r2(x.e), r2(x.i - x.e)])];
    return xlsx([{ name: 'Résumé - Summary', rows: summary, widths: [58, 26, 16] }, { name: 'Opérations - Transactions', rows: tx, widths: [11, 16, 34, 26, 34, 24, 13, 9, 8, 15, 30, 26, 12, 40, 10, 24] },
      { name: 'Propriétaire - Owner', rows: ow, widths: [11, 30, 34, 13, 9, 15] }, { name: 'Par mois - Monthly', rows: mo, widths: [12, 22, 22, 20] }]);
  }
  const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const loadFflate = async () => (fflate ??= await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js'));
  // Taux de conversion : un champ par devise utilisée dans l'année
  function renderRates() {
    const box = $('#rates'); if (!box) return;
    const devs = [...new Set(yearOps().map(o => o.devise))].filter(d => d !== 'USD').sort();
    if (!devs.length) { box.innerHTML = `<p class="hint">Toutes vos opérations de ${S.year} sont en dollars : rien à convertir.</p>`; return; }
    const rs = rates();
    box.innerHTML = `<p class="hint">Aux États-Unis, les comptes se font en dollars. Indiquez le taux moyen de l'année pour chaque devise (LLC Facile peut le remplir pour vous).</p>` +
      devs.map(d => `<label class="rate"><span>1 ${esc(d)} =</span><input type="number" step="0.0001" min="0" inputmode="decimal" data-dev="${esc(d)}" value="${rs[d] ?? ''}" placeholder="0,0000"><span>USD</span></label>`).join('');
    $$('#rates input').forEach(i => i.addEventListener('change', () => { setRate(i.dataset.dev, parseFloat(String(i.value).replace(',', '.'))); toast('Taux enregistré'); }));
  }
  const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  const base = () => `${slug(S.compte.societe)}_compta_${S.year}`;

  let fflate = null;
  $('#csv').addEventListener('click', async () => {
    const ops = yearOps(); if (!ops.length) return toast(`Aucune opération en ${S.year}`);
    try { await loadFflate(); download(new Blob([workbook(ops)], { type: XLSX_TYPE }), base() + '.xlsx'); }
    catch (e) { download(new Blob([csv(ops)], { type: 'text/csv;charset=utf-8' }), base() + '.csv'); }
  });
  $('#zip').addEventListener('click', async () => {
    const ops = yearOps(); if (!ops.length) return toast(`Aucune opération en ${S.year}`);
    const st = $('#zip-state'), btn = $('#zip'); btn.disabled = true;
    try {
      st.textContent = 'Préparation…';
      await loadFflate();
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
      files[`Comptabilite_${S.year}.xlsx`] = [workbook(ops, names), { level: 0 }];
      files[`Tableau_operations_${S.year}.csv`] = fflate.strToU8(csv(ops, names));
      files['Recapitulatif.html'] = fflate.strToU8(recapHtml());
      files['LISEZ-MOI.txt'] = fflate.strToU8(`Dossier comptable ${S.year} – ${S.compte.societe}\r\nExporté le ${new Date().toLocaleString('fr-FR')} depuis Ma compta (LLC Facile).\r\n\r\n- Comptabilite_${S.year}.xlsx : le fichier Excel complet, présenté à l'américaine (en dollars) : résumé avec le compte de résultat, toutes les opérations, les mouvements avec le propriétaire et les totaux par mois.\r\n- Tableau_operations_${S.year}.csv : la même liste d'opérations au format simple. La colonne « Facture » donne le fichier correspondant.\r\n- Factures/ : les pièces justificatives classées par mois.\r\n- Recapitulatif.html : totaux par catégorie et par mois.\r\n\r\nLes opérations « Mouvement propriétaire » sont les apports, prêts et retraits entre le propriétaire et la LLC (utiles pour la déclaration fédérale).\r\n`);
      st.textContent = 'Création du fichier…';
      const zip = fflate.zipSync(files);
      download(new Blob([zip], { type: 'application/zip' }), base() + '.zip');
      st.textContent = `Dossier prêt : ${ops.length} opérations, ${withP.length - fail} factures.` + (fail ? ` ${fail} facture(s) n'ont pas pu être ajoutées : réessayez.` : '');
    } catch (e) { st.textContent = 'Le dossier n’a pas pu être créé. Vérifiez votre connexion et réessayez.'; }
    finally { btn.disabled = false; }
  });

  function usHtml(ops) {
    const R = usReport(ops), $u = (n) => money(n, 'USD'), rs = rates();
    const devs = [...new Set(ops.map(o => o.devise))].filter(d => d !== 'USD');
    const lines = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td style="padding-left:22px">${esc(catCourt(k))} <span class="m">· ${esc(usCat(k))}</span></td><td class="r">${$u(v)}</td></tr>`).join('');
    const T = (l, v, b) => `<tr${b ? ' class="t"' : ''}><td>${l}</td><td class="r">${$u(v)}</td></tr>`;
    return `<h2>Compte de résultat en dollars <span class="m">· Profit &amp; Loss (USD)</span></h2>
${devs.length ? `<p class="m">Taux utilisés : ${devs.map(d => rs[d] ? `1 ${d} = ${rs[d]} USD` : `${d} : taux à compléter`).join(' · ')}</p>` : ''}
${R.missing.size ? `<p class="warn">Taux manquant pour ${[...R.missing].join(', ')} : ces opérations ne sont pas dans les totaux en dollars. Indiquez le taux dans l'onglet Comptable.</p>` : ''}
<table>${T('Ventes <span class="m">· Gross receipts</span>', R.gross, 1)}${lines(R.inc)}${T('Retours et remboursements clients <span class="m">· Returns</span>', -R.returns)}${T('Ventes nettes <span class="m">· Net sales</span>', R.net_sales, 1)}
${T('Coût des marchandises <span class="m">· Cost of goods sold</span>', -R.cogs_t)}${T('Marge brute <span class="m">· Gross profit</span>', R.gross_profit, 1)}${T('Autres produits <span class="m">· Other income</span>', R.other)}${lines(R.oth)}
${T('Charges <span class="m">· Expenses</span>', -R.exp_t, 1)}${lines(R.exp)}${T('Résultat net <span class="m">· Net income</span>', R.net, 1)}</table>
<h2>Mouvements avec le propriétaire <span class="m">· Transactions with the owner (USD)</span></h2>
<table>${Object.entries(OWN).map(([k, l]) => T(esc(l), R.own[k])).join('')}</table>
<p class="m">Ces montants servent à la déclaration fédérale de la LLC. Contrôles : ${R.review} opération(s) à vérifier · ${R.noPiece} sans facture.</p>`;
  }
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
table{width:100%;border-collapse:collapse}th,td{border:1px solid #E2DED6;padding:7px 9px;text-align:left}th{background:#F4F2EE}.m{color:#6B7585;font-size:12.5px}.r{text-align:right;white-space:nowrap}tr.t td{font-weight:bold;background:#FBF8EF}.warn{background:#FDECEA;border-left:3px solid #9B2C22;padding:6px 10px}</style></head><body>
<h1>${esc(S.compte.societe)} – récapitulatif ${S.year}</h1><p class="m">Établi le ${new Date().toLocaleDateString('fr-FR')} depuis Ma compta (LLC Facile) · ${ops.length} opérations · ${ops.filter(o => o.piece).length} factures jointes${sans ? ` · ${sans} opération(s) sans facture` : ''}. Document de suivi, à vérifier par le comptable.</p>
${usHtml(ops)}
<h2>Totaux par devise d'origine</h2><table><tr><th>Devise</th><th>Recettes</th><th>Dépenses</th><th>Résultat indicatif</th><th>Apports / prêts du propriétaire</th><th>Retraits / remboursements au propriétaire</th></tr>${rows}</table>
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
