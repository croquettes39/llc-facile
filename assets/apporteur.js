/* LLC Facile — espace apporteur d'affaires (llcfacile.com/espace-apporteur) */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = $('#ap');
  const API = root.dataset.endpoint;
  const KEY = 'llcf-apporteur';
  const NOMS = { basic: 'Basic', ultimate: 'Ultimate', ultimate_launch: 'Ultimate Launch', premium: 'Premium', ultimate_nm: 'Ultimate Nouveau-Mexique', launch_nm: 'Ultimate Launch Nouveau-Mexique', premium_nm: 'Premium Nouveau-Mexique' };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dh = (n) => Number(n || 0).toLocaleString('fr-FR') + ' DH';
  const fdate = (d, long) => d ? new Date(d).toLocaleDateString('fr-FR', long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: '2-digit', month: 'short' }) : '';
  let jeton = null;
  try { jeton = localStorage.getItem(KEY); } catch (e) { /* stockage indisponible */ }
  let data = null;

  async function api(action, body = {}) {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', ...(jeton ? { 'x-jeton': jeton } : {}) }, body: JSON.stringify({ action, ...body }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'erreur'), { code: r.status, data: d });
    return d;
  }
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); const o = btn.textContent; btn.textContent = 'Copié ✓'; setTimeout(() => (btn.textContent = o), 1600); }
    catch (e) { prompt('Copiez :', text); }
  }
  const waUrl = (tel, msg) => `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;

  // ---------------- Connexion
  function showLogin() {
    $('#ap-login').hidden = false; $('#ap-app').hidden = true;
    $('#ap-hello').textContent = "Espace apporteur d'affaires";
    $('#ap-sub').textContent = 'Inscrivez vos clients, suivez leurs dossiers et vos commissions.';
  }
  $('#ap-login').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = $('#l-err'); err.hidden = true;
    const code = $('#l-code').value.trim(), mdp = $('#l-mdp').value;
    if (!code || !mdp) { err.textContent = 'Indiquez votre code et votre mot de passe.'; err.hidden = false; return; }
    const btn = $('#ap-login button[type=submit]'); btn.disabled = true;
    try {
      const d = await api('connexion', { code, mdp });
      jeton = d.jeton; try { localStorage.setItem(KEY, jeton); } catch (e) { /* rien */ }
      $('#l-mdp').value = '';
      await load();
    } catch (e) {
      err.textContent = e.message === 'bloque' ? 'Trop d’essais : réessayez dans 15 minutes.'
        : e.message === 'inactif' ? 'Votre accès est désactivé. Contactez LLC Facile sur WhatsApp.'
        : e.code === 401 ? 'Code ou mot de passe incorrect.' : 'Connexion impossible. Vérifiez votre réseau.';
      err.hidden = false;
    } finally { btn.disabled = false; }
  });
  $('#ap-logout').addEventListener('click', async () => {
    try { await api('deconnexion'); } catch (e) { /* rien */ }
    jeton = null; try { localStorage.removeItem(KEY); } catch (e) { /* rien */ }
    showLogin();
  });

  // ---------------- Onglets
  function tab(name) {
    $$('.ap-tabs [role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name ? 'true' : 'false'));
    $$('.ap-panel').forEach(p => (p.hidden = p.dataset.panel !== name));
  }
  $$('.ap-tabs [role=tab]').forEach(b => b.addEventListener('click', () => tab(b.dataset.tab)));

  // Compte groupe : cabinet comptable (cabinets) ou centre d'appel (téléphonistes)
  const W = () => (data && data.apporteur && data.apporteur.groupe === 'centre')
    ? { centre: true, un: 'téléphoniste', Un: 'Téléphoniste', des: 'téléphonistes', res: 'Résultat par téléphoniste', esp: 'Espace responsable du centre d’appel', qui: 'Téléphoniste qui inscrit le client', err: 'Choisissez le téléphoniste qui inscrit le client.' }
    : { centre: false, un: 'cabinet', Un: 'Cabinet', des: 'cabinets', res: 'Résultat par cabinet', esp: 'Espace partenaire cabinet', qui: 'Cabinet qui inscrit le client', err: 'Choisissez le cabinet qui inscrit le client.' };

  // ---------------- Chargement du tableau de bord
  async function load() {
    try { data = await api('tableau'); }
    catch (e) { if (e.code === 401 || e.code === 403) { jeton = null; try { localStorage.removeItem(KEY); } catch (x) { /* rien */ } showLogin(); return; } throw e; }
    $('#ap-login').hidden = true; $('#ap-app').hidden = false;
    const a = data.apporteur;
    const groupe = (data.cabinets || []).length > 0;
    $('#ap-hello').textContent = groupe ? `Bienvenue, ${a.libelle || a.nom} 👋` : `Bonjour ${a.prenom} 👋`;
    $('#ap-sub').textContent = groupe ? `${W().esp} · ${data.cabinets.length} ${W().des}${a.ref_contrat ? ' · Contrat ' + a.ref_contrat : ''}`
      : `Code apporteur : ${a.code}${a.ref_contrat ? ' · Contrat ' + a.ref_contrat : ''}`;
    renderTiles(); renderCadeaux(); renderCabinets(); renderPartenaires(); renderClients(); renderCom(); renderDocs(); renderLien(); cabinetField();
  }

  function etat(c) {
    if (c.statut === 'annulee') return ['Annulé', 't-off'];
    if (c.statut === 'terminee') return ['Terminé ✅', 't-ok'];
    if (c.statut === 'en_cours') return ['Dossier en cours', 't-ok'];
    if (c.paye_le) return ['Payé ✅', 't-ok'];
    if (c.finalise_le) return ['Dossier complété · paiement en attente', 't-wait'];
    return ['Lien envoyé · en attente du client', 't-wait'];
  }

  function renderTiles() {
    const today = new Date().toISOString().slice(0, 10);
    const due = data.commissions.filter(c => c.statut === 'due');
    const aVenir = due.reduce((s, c) => s + c.montant_dh, 0);
    const paye = data.commissions.filter(c => c.statut === 'payee').reduce((s, c) => s + c.montant_dh, 0);
    const payes = data.clients.filter(c => c.paye_le && c.statut !== 'annulee').length;
    const prochaine = data.prochaines_dates[0];
    const auProchain = due.filter(c => c.echeance && c.echeance.slice(0, 10) <= (prochaine || today)).reduce((s, c) => s + c.montant_dh, 0);
    $('#ap-tiles').innerHTML = [
      ['Clients inscrits', data.clients.length],
      ['Clients payés', payes],
      ['Commissions à venir', dh(aVenir)],
      ['Déjà payées', dh(paye)],
      ['Prochain versement', prochaine ? `${fdate(prochaine, true)}<small>${auProchain ? dh(auProchain) : 'rien de prévu pour l’instant'}</small>` : '—'],
    ].map(([k, v]) => `<div class="ap-tile"><span>${k}</span><b>${v}</b></div>`).join('');
  }

  // ---------------- Partenaire cabinet : résultat par cabinet
  function renderCabinets() {
    let box = $('#ap-cab');
    if (!(data.cabinets || []).length) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'ap-cab'; box.style.margin = '20px 0'; $('#ap-tiles').after(box); }
    const w = W();
    const st = (k, v, strong) => `<div style="background:#F4F2EE;border-radius:10px;padding:10px 12px"><span style="display:block;font-size:12px;color:var(--muted)">${k}</span><b style="font-size:${strong ? 18 : 16}px">${v}</b></div>`;
    const vu = (k) => k.derniere_connexion ? `Dernière connexion : ${new Date(k.derniere_connexion).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'Ne s’est encore jamais connecté';
    box.innerHTML = `<h3 style="margin:0 0 10px">${w.res}</h3>${w.centre ? '<p class="hint" style="margin:0 0 12px">Chaque téléphoniste a son propre code et son mot de passe : il inscrit ses clients depuis son espace et ne voit que les siens. Vous voyez tout ici, et vous gérez leurs accès.</p>' : ''}<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px">
${data.cabinets.map((k, i) => `<article class="ap-item" style="margin:0${k.actif === false ? ';opacity:.65' : ''}">
<div class="ap-item-top"><b>${esc(k.libelle)}</b><span class="ap-tag ${k.actif === false ? 't-off' : 't-ok'}" dir="ltr">${esc(k.code)}${k.actif === false ? ' · bloqué' : ''}</span></div>
<p class="hint" style="margin:4px 0 12px">${w.centre ? vu(k) : `${esc(k.adresse)}${k.telephone ? ` · <span dir="ltr">${esc(k.telephone)}</span>` : ''}`}</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${st('Clients inscrits', k.clients)}${st('Clients payés', k.payes)}${st('Commissions à venir', dh(k.a_venir), 1)}${st('Déjà payées', dh(k.paye))}</div>
${w.centre ? `<div class="row" style="margin-top:12px"><button type="button" class="btn btn-line" data-mn="${i}">Renommer</button><button type="button" class="btn btn-line" data-mp="${i}">Nouveau mot de passe</button><button type="button" class="btn btn-line" data-ma="${i}">${k.actif === false ? 'Débloquer' : 'Bloquer l’accès'}</button></div><div data-mres="${i}"></div>` : ''}
</article>`).join('')}</div>`;
    if (!w.centre) return;
    $$('[data-mn]').forEach(b => b.addEventListener('click', async () => {
      const k = data.cabinets[+b.dataset.mn];
      const n = (prompt(`Prénom et nom de ${k.libelle} (le client verra ce prénom dans ses messages) :`, k.libelle) || '').trim();
      if (!n) return;
      try { await api('membre_nom', { code: k.code, prenom: n }); load(); } catch (e) { alert('La modification n’a pas abouti. Réessayez.'); }
    }));
    $$('[data-ma]').forEach(b => b.addEventListener('click', async () => {
      const k = data.cabinets[+b.dataset.ma];
      const on = k.actif === false;
      if (!on && !confirm(`Bloquer l’accès de ${k.libelle} ? Il sera déconnecté et ne pourra plus inscrire de clients. Ses clients restent visibles ici.`)) return;
      try { await api('membre_actif', { code: k.code, actif: on }); load(); } catch (e) { alert('La modification n’a pas abouti. Réessayez.'); }
    }));
    $$('[data-mp]').forEach(b => b.addEventListener('click', async () => {
      const i = +b.dataset.mp, k = data.cabinets[i];
      if (!confirm(`Créer un nouveau mot de passe pour ${k.libelle} ? L’ancien ne marchera plus.`)) return;
      try {
        const d = await api('membre_mdp', { code: k.code });
        const msg = `Bonjour ${k.libelle}, voici votre accès LLC Facile :\nLien : https://llcfacile.com/espace-apporteur\nCode : ${k.code}\nMot de passe : ${d.mdp}\nGardez-le pour vous.`;
        const box = $(`[data-mres="${i}"]`);
        box.innerHTML = `<div class="card soft" style="margin-top:12px"><p style="margin:0 0 6px"><b>Nouveau mot de passe : <span dir="ltr">${esc(d.mdp)}</span></b></p><p class="hint" style="margin:0 0 8px">Il ne s’affiche qu’une fois : copiez-le et envoyez-le à ${esc(k.libelle)}.</p><div class="row"><button type="button" class="btn btn-gold" data-cpm>Copier le message avec l’accès</button></div></div>`;
        box.querySelector('[data-cpm]').addEventListener('click', (e) => copy(msg, e.target));
      } catch (e) { alert('La modification n’a pas abouti. Réessayez.'); }
    }));
  }
  // ---------------- Cadeaux des partenaires d'un manager : seuls les clients Ultimate Launch / Premium payés comptent
  const GROS = ['ultimate_launch', 'premium', 'launch_nm', 'premium_nm'];
  const nbGros = (cl) => cl.filter(c => c.paye_le && c.statut !== 'annulee' && GROS.includes(c.formule)).length;
  const barre = (n, max) => `<div style="background:#E6DFC9;border-radius:6px;height:8px;overflow:hidden;margin-top:6px"><div style="background:#D4A63A;height:8px;width:${Math.min(100, Math.round(n / max * 100))}%"></div></div>`;
  function cadeauxHtml(n, qui) {
    return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">
<div style="background:#fff;border:2px solid #D4A63A;border-radius:12px;padding:12px 14px"><b>5 clients : LLC Ultimate offerte</b> <small style="color:var(--muted)">(valeur 499 €)</small><div style="font-size:14px;margin-top:4px">${n >= 5 ? '✅ Atteint !' : `${n} / 5`}</div>${barre(n, 5)}</div>
<div style="background:#0B1A33;color:#fff;border-radius:12px;padding:12px 14px"><b style="color:#D4A63A">10 clients : LLC Premium offerte</b> <small style="color:#C9D2E3">(valeur 999 €)</small><div style="font-size:14px;margin-top:4px">${n >= 10 ? '✅ Atteint !' : `${n} / 10`}</div>${barre(n, 10)}</div></div>
<p class="hint" style="margin:8px 0 0">Seuls les clients en Ultimate Launch ou Premium (Wyoming ou Nouveau-Mexique) qui ont tout payé comptent. Un client en Ultimate donne la commission seulement. ${qui}</p>`;
  }
  function renderCadeaux() {
    let box = $('#ap-cadeaux');
    if (!(data.apporteur && data.apporteur.cadeaux)) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'ap-cadeaux'; box.style.margin = '20px 0'; $('#ap-tiles').after(box); }
    box.innerHTML = `<h3 style="margin:0 0 10px">Vos cadeaux 🎁</h3>` + cadeauxHtml(nbGros(data.clients), 'À 5, prenez votre LLC Ultimate, ou continuez jusqu’à 10 pour la Premium. Une seule société offerte, à votre nom ou au nom de votre entreprise.');
  }

  // ---------------- Manager (ex. Mehdi) : ses partenaires (ex. Abdellah) et sa part sur leurs clients
  function renderPartenaires() {
    let box = $('#ap-part');
    const P = data.partenaires || [];
    if (!P.length) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'ap-part'; box.style.margin = '20px 0'; $('#ap-tiles').after(box); }
    const st = (k, v, strong) => `<div style="background:#F4F2EE;border-radius:10px;padding:10px 12px"><span style="display:block;font-size:12px;color:var(--muted)">${k}</span><b style="font-size:${strong ? 18 : 16}px">${v}</b></div>`;
    const vu = (k) => k.derniere_connexion ? `Dernière connexion : ${new Date(k.derniere_connexion).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'Ne s’est encore jamais connecté';
    box.innerHTML = `<h3 style="margin:0 0 6px">Mes partenaires</h3><p class="hint" style="margin:0 0 12px">Les clients de vos partenaires apparaissent dans « Mes clients » avec leur nom. Sur chaque client payé, vous touchez votre part (lignes « Part manager » dans vos commissions) : LLC Facile la verse avec vos autres commissions.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px">
${P.map(k => `<article class="ap-item" style="margin:0${k.actif === false ? ';opacity:.65' : ''}">
<div class="ap-item-top"><b>${esc(k.libelle)}</b><span class="ap-tag ${k.actif === false ? 't-off' : 't-ok'}" dir="ltr">${esc(k.code)}</span></div>
<p class="hint" style="margin:4px 0 12px">${vu(k)}</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${st('Clients inscrits', k.clients)}${st('Clients payés', k.payes)}${st('Votre part à venir', dh(k.moi_a_venir), 1)}${st('Votre part déjà payée', dh(k.moi_paye))}${st('Sa commission à venir', dh(k.lui_a_venir))}${st('Sa commission payée', dh(k.lui_paye))}</div>
<div style="margin-top:12px">${cadeauxHtml(nbGros(data.clients.filter(c => c.cabinet === k.libelle)), '')}</div>
<p class="hint" style="margin:10px 0 0">Lien de ${esc(k.libelle)} pour ses clients : <span dir="ltr">llcfacile.com/commander?code=${esc(k.code)}</span></p>
</article>`).join('')}</div>`;
  }
  function cabinetField() {
    const old = $('#a-cab-f');
    if (!(data.cabinets || []).length) { if (old) old.remove(); return; }
    if (old) return;
    const f = document.createElement('div');
    f.className = 'f'; f.id = 'a-cab-f'; f.style.gridColumn = '1/-1';
    f.innerHTML = `<label for="a-cabinet">${W().qui} <span class="req" aria-hidden="true">*</span></label><select id="a-cabinet" name="cabinet" required><option value="">Choisir…</option>${data.cabinets.filter(k => k.actif !== false).map(k => `<option value="${esc(k.code)}">${esc(k.libelle)}</option>`).join('')}</select>`;
    form.prepend(f);
  }

  function renderClients() {
    const box = $('#ap-clients');
    if (!data.clients.length) { box.innerHTML = '<p class="hint">Aucun client pour l’instant. Commencez par l’onglet « Inscrire un client ».</p>'; return; }
    box.innerHTML = data.clients.map((c, i) => {
      const [t, cls] = etat(c);
      const relance = !c.paye_le && c.statut !== 'annulee';
      return `<article class="ap-item">
<div class="ap-item-top"><b>${esc(c.prenom)} ${esc(c.nom)}</b><span class="ap-tag ${cls}">${t}</span></div>
<p class="hint">${c.cabinet ? `<b>${esc(c.cabinet)}</b> · ` : ''}${esc(c.reference)} · ${NOMS[c.formule]}${c.option_itin ? ' + ITIN' : ''} · inscrit le ${fdate(c.created_at, true)}${c.source === 'site_code' ? ' · venu avec votre code' : ''}</p>
<p class="hint">${esc(c.nom_retenu || c.nom_societe_1)} · <span dir="ltr">${esc(c.telephone)}</span></p>
${relance ? `<div class="row"><button type="button" class="btn btn-line" data-relance="${i}">Renvoyer le lien</button><button type="button" class="btn btn-line" data-copy="${i}">Copier le lien</button></div>` : ''}
</article>`;
    }).join('');
    $$('[data-copy]', box).forEach(b => b.addEventListener('click', () => copy(data.clients[b.dataset.copy].lien, b)));
    $$('[data-relance]', box).forEach(b => b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        const d = await api('renvoyer', { reference: data.clients[b.dataset.relance].reference });
        window.open(waUrl(d.tel_wa, d.message_wa), '_blank', 'noopener');
        b.textContent = d.email_envoye ? 'E-mail renvoyé ✓ · WhatsApp ouvert' : 'WhatsApp ouvert';
      } catch (e) { b.textContent = 'Erreur, réessayez'; b.disabled = false; }
    }));
  }

  function renderCom() {
    const box = $('#ap-com');
    const bar = data.apporteur.commissions || {};
    const bareme = `<div class="card soft" style="margin-bottom:20px"><h3 style="margin:0 0 8px">Votre barème (par contrat payé)</h3>
<p class="hint" style="margin:0">Ultimate : <b>${dh(bar.ultimate)}</b> · Ultimate Launch : <b>${dh(bar.ultimate_launch)}</b> · Premium : <b>${dh(bar.premium ?? 3800)}</b> · Ultimate Nouveau-Mexique (offre jusqu'au 31/12) : <b>${dh(bar.ultimate_nm ?? 1350)}</b>${bar.launch_nm ? ` · Launch Nouveau-Mexique : <b>${dh(bar.launch_nm)}</b>` : ''}${bar.premium_nm ? ` · Premium Nouveau-Mexique : <b>${dh(bar.premium_nm)}</b>` : ''}${bar.itin ? ` · Option ITIN : <b>${dh(bar.itin)}</b>` : ''}</p>
<p class="hint" style="margin:8px 0 0">Versement tous les 15 jours à partir du début de votre contrat, une fois passé le délai de rétractation de 14 jours du client. Prochaines dates : ${data.prochaines_dates.map(d => fdate(d, true)).join(' · ')}.</p></div>`;
    if (!data.commissions.length) { box.innerHTML = bareme + '<p class="hint">Vos commissions apparaîtront ici dès qu’un de vos clients aura payé.</p>'; return; }
    const st = (c) => c.statut === 'payee' ? `<span class="ap-tag t-ok">Payée le ${fdate(c.payee_le, true)}</span>`
      : c.statut === 'annulee' ? `<span class="ap-tag t-off">Annulée</span>` : `<span class="ap-tag t-wait">Versée le ${fdate(c.echeance, true)}</span>`;
    box.innerHTML = bareme + `<div class="table-wrap"><table class="ap-table"><thead><tr><th>Client</th>${(data.cabinets || []).length ? `<th>${W().Un}</th>` : (data.partenaires || []).length ? '<th>Partenaire</th>' : ''}<th>Contrat</th><th>Payé par le client</th><th>Commission</th><th>Statut</th></tr></thead><tbody>
${data.commissions.map(c => `<tr><td data-l="Client">${esc(c.prenom)} ${esc(c.nom)}<br><small>${esc(c.reference)}</small></td>${(data.cabinets || []).length ? `<td data-l="${W().Un}">${esc(c.cabinet || '')}</td>` : (data.partenaires || []).length ? `<td data-l="Partenaire">${esc(c.cabinet || 'Vous')}</td>` : ''}<td data-l="Contrat">${c.type === 'itin' ? 'Option ITIN' : NOMS[c.formule]}${c.type === 'manager' ? '<br><small>Part manager</small>' : c.type === 'associe' ? '<br><small>Part associée</small>' : ''}</td><td data-l="Payé par le client">${fdate(c.client_paye_le, true)}</td><td data-l="Commission"><b>${dh(c.montant_dh)}</b></td><td data-l="Statut">${st(c)}${c.note ? `<br><small>${esc(c.note)}</small>` : ''}</td></tr>`).join('')}
</tbody></table></div>`;
  }

  function renderDocs() {
    const box = $('#ap-docs');
    const clients = [
      ['Société au Royaume-Uni (Ltd) – 349 € tout compris (brochure)', '/documents/societe-royaume-uni-llc-facile.pdf', 'Nouveau', 'Nouvelle offre : une société britannique créée en ligne, frais officiels inclus, 6 mois d’accompagnement et Ma compta offerte. La brochure explique les impôts pour un client qui vit au Maroc (19 % au Royaume-Uni, puis 15 % au Maroc sur les dividendes) et pour un client qui vit en France (flat tax 31,4 %, attention à la gestion depuis la France). Ne dites jamais que la Ltd fait payer moins d’impôts. Commande sur WhatsApp.'],
      ['LLC et loi marocaine : est-ce permis ? (brochure)', '/documents/llc-et-loi-marocaine.pdf', 'Nouveau', 'Pour les clients qui demandent si c’est interdit au Maroc d’avoir une LLC : ce n’est pas interdit, mais c’est encadré pour les résidents (Office des Changes, impôts). Les textes de loi sont cités. Dites toujours « il y a des démarches à faire, et on vous explique lesquelles », jamais « rien à faire ».'],
      ['Application « Ma compta » offerte 1 an (brochure)', '/documents/ma-compta-llc-facile.pdf', 'Nouveau', 'À envoyer à chaque client : jusqu’au 9 mars 2027, toute souscription donne droit à l’application « Ma compta » gratuite pendant 1 an (ventes, dépenses, factures en photo, dossier complet pour le comptable). Un vrai argument pour conclure.'],
      ['Comparatif des prix : SARL au Maroc / LLC Facile (en dirhams)', '/documents/comparatif-sarl-maroc-llc-facile.pdf', '', 'Le client voit qu’une SARL via un prestataire marocain coûte 18 700 à 65 000 DH la 1re année, contre 5 390 DH chez nous, avec l’application « Ma compta » offerte 1 an (page 2). Avec l’alerte des 25 000 $ d’amende si la déclaration annuelle américaine n’est pas déposée.'],
      ['Brochure LLC Facile – Maroc (en dirhams)', '/admin/documents/Brochure-LLC-Facile-Maroc-MAD.pdf'],
      ['Brochure LLC Facile – France / Europe (en euros)', '/admin/documents/Brochure-LLC-Facile-Europe-EUR.pdf'],
      ['Présentation de l’offre Ultimate (499 €)', '/documents/offre-ultimate-llc-facile.pdf'],
      ['Présentation de l’offre Ultimate Launch (699 €, recommandée)', '/documents/offre-ultimate-launch-llc-facile.pdf'],
      ['Présentation de l’offre Premium (999 €)', '/documents/offre-premium-llc-facile.pdf'],
      ['Brochure « 6 mois d’accompagnement »', '/documents/brochure-llc-facile-accompagnement.pdf'],
      ['Guide client (après le paiement)', '/documents/guide-client-llc-facile.pdf'],
      ['Fiche de renseignements à remplir', '/admin/documents/Fiche-renseignements-LLC-Facile.pdf'],
    ];
    const vous = [
      ['Script France : trouver des clients à l’étranger', '/admin/documents/Script-France-clients-etranger.pdf', 'Nouveau', 'Pour vos appels en France : la France frôle la récession, l’argent est à l’étranger, et la LLC est l’outil pour aller le chercher. Chiffres officiels vérifiés, appel en 6 étapes, idées par métier (web, vidéo, coaching, thérapeutes), objections et message WhatsApp.'],
      ['Script « Offres du moment » – Maroc (Nouveau-Mexique + Ma compta)', '/admin/documents/Script-offres-du-moment-Maroc.pdf', 'Nouveau', 'À utiliser en priorité jusqu’au 31 décembre : l’offre Nouveau-Mexique et l’application Ma compta offerte, en dirhams et en darija, avec le message WhatsApp à envoyer après l’appel.'],
      ['Script « Offres du moment » – France / Europe', '/admin/documents/Script-offres-du-moment-France-Europe.pdf', 'Nouveau', 'Le même script en euros pour la France et l’Europe.'],
      ['Script d’appel – Maroc', '/admin/documents/Script-appel-Maroc.pdf'],
      ['Script d’appel – France / Europe', '/admin/documents/Script-appel-France-Europe.pdf'],
      ['Script d’appel – Tunisie', '/admin/documents/Script-appel-Tunisie.pdf'],
      ['Méthode de relance des clients', '/admin/documents/Methode-relance-apporteurs.pdf'],
      ['Répondre aux objections « c’est cher »', '/admin/documents/Reponses-objections-prix.pdf'],
      ['Dossier de présentation du programme', '/documents/dossier-apporteur-affaires-llc-facile.pdf'],
      ['Fichier Excel de suivi des appels', '/admin/documents/Suivi-contacts-apporteurs.xlsx'],
    ];
    const perso = data.documents.filter(d => d.url);
    const item = ([t, u, badge, desc], share) => {
      const full = 'https://llcfacile.com' + u;
      const btns = share
        ? `<a class="btn btn-line" href="${u}" target="_blank" rel="noopener">Ouvrir</a><a class="btn btn-line" href="${u}" download>Télécharger</a><button type="button" class="btn btn-line" data-print="${esc(u)}">Imprimer</button><button type="button" class="btn btn-gold" data-share="${esc(full)}" data-title="${esc(t)}">Partager</button><button type="button" class="btn btn-line" data-dl="${esc(full)}">Copier le lien</button>`
        : `<a class="btn btn-line" href="${u}" target="_blank" rel="noopener">Ouvrir</a>`;
      return `<article class="ap-item"><div class="ap-item-top"><b>${t}${badge ? ` <span class="pill" style="background:#D4A63A;color:#0B1A33;font-size:11px;padding:2px 8px;border-radius:10px;margin-left:4px">${badge}</span>` : ''}</b></div>${desc ? `<p class="hint" style="margin:4px 0 0">${desc}</p>` : ''}<div class="row" style="margin:8px 0 0;flex-wrap:wrap;gap:6px">${btns}</div></article>`;
    };
    box.innerHTML = `<h3 style="margin:0 0 6px">À donner aux clients</h3><p class="hint" style="margin:0 0 10px">Téléchargez, imprimez ou partagez les PDF (WhatsApp, e-mail…) avec vos clients.</p>${clients.map(d => item(d, true)).join('')}
<h3 style="margin:24px 0 10px">Pour vos appels</h3>${vous.map(d => item(d, false)).join('')}
<h3 style="margin:24px 0 10px">Vos documents personnels</h3>`
      + (perso.length ? perso.map(d => `<article class="ap-item"><div class="ap-item-top"><b>${esc(d.nom.replace(/[-_]/g, ' ').replace(/\.\w+$/, ''))}</b><a class="btn btn-gold" href="${esc(d.url)}" target="_blank" rel="noopener">Ouvrir</a></div><p class="hint">Document personnel · ajouté le ${fdate(d.date, true)}</p></article>`).join('')
      : '<p class="hint">Vos documents personnels (contrat signé, kit de démarrage, relevés de commissions) apparaîtront ici.</p>');
    $$('[data-dl]').forEach(b => b.addEventListener('click', () => copy(b.dataset.dl, b)));
    $$('[data-share]').forEach(b => b.addEventListener('click', async () => {
      const url = b.dataset.share, title = b.dataset.title;
      if (navigator.share) { try { await navigator.share({ title, text: title + ' – LLC Facile', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      window.open('https://wa.me/?text=' + encodeURIComponent(title + ' – LLC Facile : ' + url), '_blank', 'noopener');
    }));
    $$('[data-print]').forEach(b => b.addEventListener('click', () => {
      const u = b.dataset.print;
      // Ordinateur : impression directe via un cadre caché ; téléphone : le PDF s'ouvre, puis Partager → Imprimer.
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) { window.open(u, '_blank', 'noopener'); return; }
      let f = document.getElementById('ap-print-frame');
      if (f) f.remove();
      f = document.createElement('iframe');
      f.id = 'ap-print-frame'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      f.src = u;
      f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(u, '_blank', 'noopener'); } };
      document.body.appendChild(f);
    }));
  }

  function renderLien() {
    if ((data.cabinets || []).length) {
      const L = [['Français', '/commander'], ['Darija', '/ar/commander'], ['English', '/en/order']];
      const url = (k, p) => `https://llcfacile.com${p}?code=${encodeURIComponent(k.code)}`;
      const w = W();
      $('#ap-lien').innerHTML = data.cabinets.map((k, i) => k.actif === false ? '' : `<div class="card soft" style="margin-bottom:16px"><h3 style="margin:0 0 6px">${esc(k.libelle)} · code ${w.un} <span dir="ltr">${esc(k.code)}</span></h3>
<p class="hint">Liens à envoyer aux clients ${w.centre ? 'de ce téléphoniste' : 'de ce cabinet'} : le code est déjà rempli et le client est attribué automatiquement à ${esc(k.libelle)}.</p>
${L.map(([n, p], j) => `<p style="margin:10px 0 4px"><b>${n}</b></p><p class="ap-link" dir="ltr">${esc(url(k, p))}</p><div class="row"><button type="button" class="btn btn-line" data-cl="${i}-${j}">Copier le lien ${n.toLowerCase()}</button></div>`).join('')}</div>`).join('')
        + `<div class="card soft"><h3 style="margin:0 0 8px">Rappel des règles</h3><ul>
<li>Ne jamais promettre « 0 % d'impôt » ni un compte bancaire, Stripe, PayPal ou un ITIN « garanti ».</li>
<li>Le client paie uniquement par son lien sécurisé.</li><li>Inscrire un client seulement s'il est d'accord.</li></ul></div>`;
      $$('[data-cl]').forEach(b => b.addEventListener('click', () => { const [i, j] = b.dataset.cl.split('-').map(Number); copy(url(data.cabinets[i], L[j][1]), b); }));
      return;
    }
    const code = data.apporteur.code;
    const LG = [
      ['Français', '/commander', 'ltr', (l) => `Bonjour, voici le lien pour créer votre LLC américaine avec LLC Facile. Mon code conseiller est déjà rempli : ${l}`],
      ['Darija', '/ar/commander', 'rtl', (l) => `السلام، هاهو الرابط باش تحل الشركة ديالك LLC فأمريكا مع LLC Facile. الكود ديالي ديجا معمّر: ${l}`],
      ['English', '/en/order', 'ltr', (l) => `Hello, here is the link to create your US LLC with LLC Facile. My advisor code is already filled in: ${l}`],
    ];
    const url = (p) => `https://llcfacile.com${p}?code=${encodeURIComponent(code)}`;
    $('#ap-lien').innerHTML = `<div class="card soft">
<h3 style="margin:0 0 8px">Votre code : <span dir="ltr">${esc(code)}</span></h3>
<p class="hint">Si un client préfère tout remplir lui-même, envoyez-lui le lien dans sa langue : votre code est déjà inscrit dans le formulaire, le client vous est attribué automatiquement.</p>
${LG.map(([n, p], j) => `<p style="margin:14px 0 4px"><b>${n}</b></p><p class="ap-link" dir="ltr">${esc(url(p))}</p><div class="row"><button type="button" class="btn ${j ? 'btn-line' : 'btn-gold'}" data-ll="${j}">Copier le lien</button><button type="button" class="btn btn-line" data-lm="${j}">Copier un message prêt à envoyer</button></div>`).join('')}
</div>
<div class="card soft" style="margin-top:20px"><h3 style="margin:0 0 8px">Rappel des règles</h3><ul>
<li>Ne jamais promettre « 0 % d'impôt » ni donner de conseil fiscal ou juridique : ces questions sont renvoyées vers LLC Facile.</li>
<li>Ne jamais promettre un compte bancaire, Stripe, PayPal ou un ITIN « garanti ».</li>
<li>Ne jamais encaisser d'argent vous-même : le client paie uniquement par son lien sécurisé.</li>
<li>Inscrire un client seulement s'il est d'accord, et ne plus appeler quelqu'un qui dit non.</li></ul></div>`;
    $$('[data-ll]').forEach(b => b.addEventListener('click', () => copy(url(LG[+b.dataset.ll][1]), b)));
    $$('[data-lm]').forEach(b => b.addEventListener('click', () => { const g = LG[+b.dataset.lm]; copy(g[3](url(g[1])), b); }));
  }

  // ---------------- Inscription d'un client
  const form = $('#ap-form');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = $('#a-err'); err.hidden = true;
    $$('[aria-invalid]', form).forEach(x => x.removeAttribute('aria-invalid'));
    const fd = new FormData(form);
    const c = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v).trim()]));
    c.option_itin = false; c.accord = !!form.accord.checked;
    const miss = [...((data && (data.cabinets || []).length) ? ['cabinet'] : []), 'prenom', 'nom', 'telephone', 'email', 'pays_residence', 'ville', 'nom_societe_1', 'activite'].filter(k => !c[k]);
    if (miss.length) { miss.forEach(k => form[k].setAttribute('aria-invalid', 'true')); form[miss[0]].focus(); err.textContent = 'Remplissez les champs obligatoires signalés.'; err.hidden = false; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) { form.email.setAttribute('aria-invalid', 'true'); err.textContent = 'L’adresse e-mail ne semble pas valide.'; err.hidden = false; return; }
    if (!c.accord) { err.textContent = 'Cochez la case : le client doit être d’accord pour être inscrit.'; err.hidden = false; return; }
    const btn = $('#a-submit'); btn.disabled = true; const old = btn.innerHTML; btn.textContent = 'Envoi en cours…';
    try {
      const d = await api('inscrire', { client: c });
      const done = $('#a-done');
      done.innerHTML = `<h2 style="font-size:26px;margin:0">Dossier ouvert ✅</h2>
<p>Dossier <b dir="ltr">${esc(d.reference)}</b> pour ${esc(c.prenom)} ${esc(c.nom)}. ${d.email_envoye ? 'Le client a reçu son lien par e-mail.' : '<b>L’e-mail n’a pas pu partir</b> : envoyez le lien par WhatsApp.'}</p>
<p>Envoyez-lui maintenant le lien sur WhatsApp pendant que vous l’avez au téléphone :</p>
<div class="row"><a class="btn btn-wa" href="${esc(waUrl(d.tel_wa, d.message_wa))}" target="_blank" rel="noopener">Envoyer sur WhatsApp</a>
<button type="button" class="btn btn-line" id="d-cp-msg">Copier le message</button><button type="button" class="btn btn-line" id="d-cp-lien">Copier le lien</button></div>
<p class="ap-link" dir="ltr">${esc(d.lien)}</p>
<p class="hint">Le client vérifie son dossier, ajoute son passeport, accepte les conditions et paie. Vous êtes prévenu(e) par e-mail dès qu’il a payé.</p>
<button type="button" class="btn btn-gold" id="d-new" style="align-self:flex-start">Inscrire un autre client</button>`;
      form.hidden = true; done.hidden = false; done.focus();
      $('#d-cp-msg').addEventListener('click', (e) => copy(d.message_wa, e.target));
      $('#d-cp-lien').addEventListener('click', (e) => copy(d.lien, e.target));
      $('#d-new').addEventListener('click', () => { form.reset(); done.hidden = true; form.hidden = false; window.scrollTo(0, root.offsetTop - 80); });
      load();
    } catch (e) {
      err.textContent = e.code === 401 ? 'Votre session a expiré : reconnectez-vous.' : e.message === 'cabinet' ? W().err : e.message === 'email' ? 'L’adresse e-mail ne semble pas valide.' : 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez.';
      err.hidden = false;
      if (e.code === 401) showLogin();
    } finally { btn.disabled = false; btn.innerHTML = old; }
  });

  if (jeton) load().catch(() => showLogin()); else showLogin();
}
