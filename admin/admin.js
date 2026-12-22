/* Panel admin LLC Facile */
{
  const SB_URL = 'https://gbdjiczesmhhsrqhvrgj.supabase.co';
  const SB_KEY = 'sb_publishable_ffvkq3kWc-XkUcBIbAfRsQ_2b0P68hn';
  const API = SB_URL + '/functions/v1/llcfacile-admin';
  const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, storageKey: 'llcf-admin' } });
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fdate = (d, time) => d ? new Date(d).toLocaleString('fr-FR', time ? { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short', year: 'numeric' }) : '';
  const NOMS = { basic: 'Basic', ultimate: 'Ultimate', ultimate_launch: 'Ultimate Launch', premium: 'Premium', ultimate_nm: 'Ultimate Nouveau-Mexique', launch_nm: 'Ultimate Launch Nouveau-Mexique', premium_nm: 'Premium Nouveau-Mexique' };
  const ACTIV = { ecommerce: 'E-commerce / dropshipping', digital: 'Produits numériques / formations', services: 'Services / freelance / coaching', saas: 'Logiciel / SaaS / applications', agence: 'Marketing / agence', 'import-export': 'Import-export / négoce', autre: 'Autre' };
  const STATUTS = { nouvelle: 'Non payé', acompte: 'Acompte payé – solde à venir', payee: 'Payé – à démarrer', en_cours: 'En cours', terminee: 'Terminé', annulee: 'Annulé' };

  // ---------------- Les démarches, par formule ----------------
  // f : formules concernées (b = basic, ancienne formule retirée ; u = ultimate, l = ultimate_launch, p = premium) · itin : seulement si l'option est prise
  const L = {
    wyobiz: ['Registre du Wyoming', 'https://wyobiz.wyo.gov/Business/FilingSearch.aspx'],
    northwest: ['Northwest', 'https://www.northwestregisteredagent.com'],
    wyagent: ['Agent enregistré 25 $', 'https://www.wyomingagents.com/registered-agent'],
    ss4pdf: ['Formulaire SS-4 (PDF)', '/admin/documents/Formulaire-SS-4-IRS.pdf'],
    mercury: ['Mercury', 'https://mercury.com'],
    wise: ['Wise Business', 'https://wise.com/business/'],
    stripe: ['Stripe', 'https://dashboard.stripe.com/register'],
    paypal: ['PayPal Business', 'https://www.paypal.com/business'],
    shopify: ['Shopify', 'https://www.shopify.com'],
    w7: ['Formulaire W-7 (IRS)', 'https://www.irs.gov/forms-pubs/about-form-w-7'],
  };
  const STEPS = [
    { phase: 'Démarrage', cle: 'verif', f: 'bulp', t: 'Vérifier paiement, passeport et activité', d: 'Paiement visible dans Stripe, passeport lisible et valide, même nom que le formulaire, activité licite.', wa: 'recu' },
    { phase: 'Démarrage', cle: 'nom', f: 'bulp', t: 'Valider le nom de la société', d: 'Chercher les 3 noms sur le registre du Wyoming, garder le premier libre, le noter dans « Nom retenu ».', links: ['wyobiz'], wa: 'nom' },
    { phase: 'Création', cle: 'depot', f: 'bulp', t: 'Déposer la LLC (agent 25 $ + WyoBiz, ou Northwest)', d: 'Prendre l’agent enregistré (25 $/an), puis déposer les Articles of Organization sur WyoBiz (100 $ + 2,4 %) avec le nom retenu et l’agent. Sans le nom des membres (LLC anonyme). Détail : onglet « Démarches LLC ».', links: ['wyagent', 'wyobiz', 'northwest'] },
    { phase: 'Création', cle: 'statuts', f: 'bulp', t: 'Articles of Organization reçus', d: 'Déposer le PDF des statuts dans « Documents » et noter la date de création.', wa: 'creee' },
    { phase: 'Création', cle: 'oa', f: 'bulp', t: 'Operating agreement signé', d: 'Préparer l’operating agreement (modèle Northwest), le faire signer, le déposer dans « Documents ».' },
    { phase: 'Création', cle: 'ein_envoi', f: 'bulp', t: 'SS-4 envoyé à l’IRS par fax', d: 'Remplir le SS-4 avec l’aide « SS-4 pré-rempli », le faire signer, l’envoyer au fax international de l’IRS : +1 304-707-9471. Une seule méthode par client.', links: ['ss4pdf'], ss4: true, wa: 'ein_envoye' },
    { phase: 'Création', cle: 'ein_recu', f: 'bulp', t: 'EIN reçu', d: 'Noter l’EIN, déposer la lettre de l’IRS dans « Documents ».', wa: 'ein' },
    { phase: 'Création', cle: 'tel', f: 'bulp', t: 'Numéro américain activé', d: 'Activer le numéro US du client et lui envoyer ses accès.' },
    { phase: 'Encaisser (Ultimate)', cle: 'banque', f: 'ulp', t: 'Compte pro US ouvert', d: 'Préparer la demande (statuts, OA, EIN, passeport, description d’activité). Le client valide son identité dans l’app.', links: ['mercury', 'wise'], wa: 'banque' },
    { phase: 'Encaisser (Ultimate)', cle: 'stripe', f: 'ulp', t: 'Stripe activé', d: 'Compte Stripe US au nom de la LLC, relié au compte bancaire US, site ou réseau du client renseigné.', links: ['stripe'] },
    { phase: 'Encaisser (Ultimate)', cle: 'paypal', f: 'ulp', t: 'PayPal Business ouvert', d: 'Compte PayPal professionnel au nom de la LLC.', links: ['paypal'] },
    { phase: 'Boutique (Launch)', cle: 'shopify', f: 'lp', t: 'Boutique créée (en ligne ou Shopify, au choix du client)', d: 'Thème, pages, mentions, produits de départ à partir des éléments du client.', links: ['shopify'] },
    { phase: 'Boutique (Launch)', cle: 'shop_pay', f: 'lp', t: 'Paiements branchés + commande test', d: 'Stripe et PayPal connectés à la boutique, paiement test validé puis remboursé.' },
    { phase: 'Boutique (Launch)', cle: 'lancement', f: 'lp', t: 'Boutique lancée', d: 'Dernières vérifications, mise en ligne, conseils au client.', wa: 'boutique' },
    { phase: 'Option ITIN', cle: 'itin_dossier', f: 'bulp', itin: true, t: 'Dossier W-7 préparé', d: 'W-7 + pièces justificatives. Vérifier si une copie certifiée du passeport est nécessaire.', links: ['w7'] },
    { phase: 'Option ITIN', cle: 'itin_envoi', f: 'bulp', itin: true, t: 'Dossier ITIN envoyé à l’IRS', d: 'Noter la date d’envoi : délai IRS d’environ 7 à 11 semaines.' },
    { phase: 'Option ITIN', cle: 'itin_recu', f: 'bulp', itin: true, t: 'ITIN reçu', d: 'Déposer la lettre ITIN dans « Documents ».' },
    { phase: 'Comptabilité (Premium)', cle: 'compta', f: 'p', t: 'Comptabilité de la 1re année tenue', d: 'Ventes, dépenses, relevés bancaires et Stripe classés tout au long de l’année, puis bilan simple envoyé au client.' },
    { phase: 'Comptabilité (Premium)', cle: 'f5472', f: 'p', t: 'Form 5472 + 1120 pro forma de la 1re année envoyés à l’IRS', d: 'À envoyer avant le 15 avril de l’année suivant la création (fax ou courrier, voir Démarches LLC). Amende de 25 000 $ en cas d’oubli : déposer la preuve d’envoi dans « Documents ».' },
    { phase: 'Comptabilité (Premium)', cle: 'rapport1', f: 'p', t: '1er rapport annuel du Wyoming payé + agent renouvelé', d: 'Rapport annuel sur WyoBiz (60 $ + 2,4 %) avant le 1er jour du mois anniversaire de la création, et renouvellement de l’agent enregistré (25 $) pour la 2e année.', links: ['wyobiz'] },
    { phase: 'Fin', cle: 'maintenance_p', f: 'p', t: 'Rappel de maintenance de la 3e année programmé', d: 'La formule Premium couvre la 1re année et le 1er rapport annuel. Noter un rappel 23 mois après la date de création (lien de maintenance 290 €, ou maintenance + comptabilité 690 €).', wa: 'maintenance' },
    { phase: 'Fin', cle: 'livraison', f: 'bulp', t: 'Dossier complet remis au client', d: 'Envoyer tous les documents, passer le statut à « Terminé ».', wa: 'livre' },
    { phase: 'Fin', cle: 'maintenance', f: 'bul', t: 'Rappel de maintenance programmé', d: 'Noter dans ton agenda un rappel 11 mois après la date de création (lien de maintenance 290 €).', wa: 'maintenance' },
  ];
  const stepsFor = (c) => STEPS.filter(s => s.f.includes({ basic: 'b', ultimate: 'u', ultimate_launch: 'l', premium: 'p', ultimate_nm: 'u', launch_nm: 'l', premium_nm: 'p' }[c.formule]) && (!s.itin || c.option_itin));

  // ---------------- Messages WhatsApp pré-écrits ----------------
  const WA = {
    recu: { fr: (c) => `Bonjour ${c.prenom}, ici LLC Facile 👋 Nous avons bien reçu votre commande ${c.reference} (formule ${NOMS[c.formule]}) et votre paiement. Nous commençons la vérification de votre dossier et revenons vers vous sous 24 à 48 h.`, ar: (c) => `السلام ${c.prenom}، معاك LLC Facile 👋 توصلنا بالطلب ديالك ${c.reference} (عرض ${NOMS[c.formule]}) وبالخلاص. بدينا نراجعو الملف ديالك وغادي نرجعو ليك ف24 حتى 48 ساعة.` },
    nom: { fr: (c) => `Bonne nouvelle ${c.prenom} : le nom « ${c.nom_retenu || c.nom_societe_1} ${c.suffixe} » est disponible au Wyoming ✅ Nous lançons le dépôt de votre société.`, ar: (c) => `خبار زوينة ${c.prenom}: السمية « ${c.nom_retenu || c.nom_societe_1} ${c.suffixe} » متوفرة فوايومينغ ✅ غادي نبداو التسجيل ديال الشركة ديالك.` },
    creee: { fr: (c) => `Félicitations ${c.prenom} 🎉 Votre société ${c.nom_retenu || c.nom_societe_1} ${c.suffixe} est officiellement enregistrée au Wyoming. Prochaine étape : votre operating agreement à signer, puis la demande d'EIN.`, ar: (c) => `مبروك ${c.prenom} 🎉 الشركة ديالك ${c.nom_retenu || c.nom_societe_1} ${c.suffixe} تسجلات رسميا فوايومينغ. المرحلة الجاية: operating agreement باش توقعو، ومن بعد طلب EIN.` },
    ein_envoye: { fr: (c) => `${c.prenom}, votre demande d'EIN a été envoyée à l'IRS aujourd'hui 📨 Le délai habituel est d'environ 4 jours ouvrés à quelques semaines. Nous vous prévenons dès réception.`, ar: (c) => `${c.prenom}، طلب EIN ديالك تصيفط ل IRS اليوم 📨 المدة العادية تقريبا من 4 أيام ديال الخدمة حتى شي سيمانات. غادي نعلموك ملي يوصل.` },
    ein: { fr: (c) => `${c.prenom}, votre numéro EIN est arrivé ✅ ${c.ein ? 'EIN : ' + c.ein + '. ' : ''}${c.formule === 'basic' ? 'Nous préparons maintenant votre dossier complet.' : 'Nous passons maintenant à l’ouverture de votre compte bancaire US.'}`, ar: (c) => `${c.prenom}، رقم EIN ديالك وصل ✅ ${c.ein ? 'EIN: ' + c.ein + '. ' : ''}${c.formule === 'basic' ? 'دابا كنوجدو الملف الكامل ديالك.' : 'دابا غادي ندوزو لفتح الحساب البنكي الأمريكي.'}` },
    banque: { fr: (c) => `${c.prenom}, votre demande de compte bancaire US est envoyée 🏦 Vous allez recevoir un e-mail de la banque pour vérifier votre identité (selfie + pièce d'identité) : faites-le dès que possible, c'est ce qui accélère la validation.`, ar: (c) => `${c.prenom}، طلب الحساب البنكي الأمريكي تصيفط 🏦 غادي يجيك إيميل من البنك باش تأكد الهوية ديالك (سيلفي + الوثيقة): ديرها دغيا، هادشي اللي كيسرّع القبول.` },
    boutique: { fr: (c) => `${c.prenom}, votre boutique est en ligne 🚀 Les paiements par carte (Stripe et PayPal) sont actifs. Bonnes premières ventes !`, ar: (c) => `${c.prenom}، الستور ديالك ولا أونلاين 🚀 الخلاص بالكارط (Stripe و PayPal) خدام. الله يجعل فيه البركة!` },
    livre: { fr: (c) => `${c.prenom}, votre dossier LLC est complet ✅ Vous recevez par e-mail tous vos documents (statuts, operating agreement, lettre EIN…). Gardez-les précieusement. Merci pour votre confiance !`, ar: (c) => `${c.prenom}، الملف ديال LLC ديالك كمل ✅ غادي توصلك فالإيميل كاع الوثائق (الستاتو، operating agreement، رسالة EIN…). حافظ عليهم مزيان. شكرا على الثقة!` },
    maintenance: { fr: (c) => `Bonjour ${c.prenom}, la maintenance annuelle de votre LLC arrive à échéance. Pour garder votre société en règle 12 mois de plus (agent enregistré, rapport annuel, Form 5472), voici le lien : https://buy.stripe.com/4gMeVf3sh2Ys4HWePM5J60t`, ar: (c) => `السلام ${c.prenom}، الصيانة السنوية ديال LLC ديالك قربات تسالي. باش تبقى الشركة ديالك قانونية 12 شهر أخرى (الوكيل المسجل، التقرير السنوي، Form 5472)، هاهو الرابط: https://buy.stripe.com/4gMeVf3sh2Ys4HWePM5J60t` },
  };
  const waLink = (c, key) => {
    const tel = String(c.telephone || '').replace(/[^\d]/g, '');
    const t = (WA[key][c.langue === 'ar' ? 'ar' : 'fr'])(c);
    return `https://wa.me/${tel}?text=${encodeURIComponent(t)}`;
  };

  // ---------------- API ----------------
  async function api(action, data = {}) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw Object.assign(new Error('non_connecte'), { code: 401 });
    const r = await fetch(API, { method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token, apikey: SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ action, ...data }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'erreur'), { code: r.status });
    return d;
  }
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2600); };
  const show = (id) => { $$('main > section').forEach(s => { s.hidden = s.id !== id; }); };
  const setNav = (v) => $$('#admin-nav a[data-view]').forEach(a => { if (a.dataset.view === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });

  // ---------------- Connexion ----------------
  const loginErr = $('#login-err'), loginOk = $('#login-ok');
  const say = (el, m) => { loginErr.hidden = loginOk.hidden = true; if (el) { el.textContent = m; el.hidden = false; } };
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#l-email').value.trim(), password = $('#l-pass').value;
    if (!email || !password) return say(loginErr, 'Saisissez votre e-mail et votre mot de passe.');
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return say(loginErr, 'E-mail ou mot de passe incorrect. Première connexion ? Utilisez « créer mon mot de passe ».');
    start();
  });
  $('#first-time').addEventListener('click', async () => {
    const email = $('#l-email').value.trim(), password = $('#l-pass').value;
    if (!email || password.length < 10) return say(loginErr, 'Saisissez votre e-mail et choisissez un mot de passe d’au moins 10 caractères, puis cliquez ici.');
    const { error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + '/admin/' } });
    if (error) return say(loginErr, 'Création impossible : ' + error.message);
    say(loginOk, 'Compte créé. Si un e-mail de confirmation arrive, cliquez sur le lien, puis revenez vous connecter ici.');
  });
  $('#forgot').addEventListener('click', async () => {
    const email = $('#l-email').value.trim();
    if (!email) return say(loginErr, 'Saisissez d’abord votre e-mail.');
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/admin/#nouveau-mot-de-passe' });
    say(loginOk, 'Si ce compte existe, un e-mail de réinitialisation vient d’être envoyé.');
  });
  sb.auth.onAuthStateChange(async (ev) => {
    if (ev === 'PASSWORD_RECOVERY') {
      const p = prompt('Choisissez votre nouveau mot de passe (10 caractères minimum) :');
      if (p && p.length >= 10) { await sb.auth.updateUser({ password: p }); toast('Mot de passe mis à jour'); start(); }
    }
  });
  const logout = async () => { await sb.auth.signOut(); location.hash = ''; boot(); };
  $('#logout').addEventListener('click', logout);
  $('#denied-logout').addEventListener('click', logout);

  // ---------------- Liste ----------------
  let all = [], filter = 'a_traiter';
  async function loadList() {
    $('#loading').hidden = false;
    const d = await api('liste');
    $('#loading').hidden = true;
    all = d.commandes;
    const mc = $('#msg-count'); mc.textContent = d.messages_non_traites; mc.hidden = !d.messages_non_traites;
    renderList();
  }
  function renderList() {
    const q = $('#search').value.trim().toLowerCase();
    const rows = all.filter(c => {
      if (filter === 'a_traiter' && !['payee', 'acompte'].includes(c.statut)) return false;
      if (['en_cours', 'nouvelle', 'terminee'].includes(filter) && c.statut !== filter) return false;
      if (q && ![c.reference, c.prenom, c.nom, c.email, c.telephone, c.nom_societe_1, c.nom_retenu].join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
    const nb = (s) => all.filter(c => c.statut === s).length;
    $('#dossiers-sum').textContent = `${nb('payee')} à démarrer · ${nb('en_cours')} en cours · ${nb('nouvelle')} non payés · ${nb('terminee')} terminés`;
    $('#dossiers-table tbody').innerHTML = rows.map(c => {
      const total = stepsFor(c).length, done = Math.min(Number(c.etapes_faites) || 0, total);
      return `<tr data-ref="${esc(c.reference)}">
        <td><a href="#d/${esc(c.reference)}">${esc(c.prenom)} ${esc(c.nom)}</a><span class="sub">${esc(c.reference)} · ${esc(c.pays_residence)}${c.apporteur_code ? ' · 🤝 ' + esc(c.apporteur_code) : ''}</span></td>
        <td>${esc(NOMS[c.formule])}${c.option_itin ? '<span class="sub">+ option ITIN</span>' : ''}</td>
        <td>${c.paye_le ? `<span class="pay-ok">Payé</span><span class="sub">${fdate(c.paye_le)}${c.paiement_mode === 'deux_fois' ? ' · en 2 fois' : ''}</span>` : c.acompte_paye_le ? `<span class="pay-ok" style="background:#FBF3DC;color:#8A6514">Acompte payé</span><span class="sub">solde à venir</span>` : '<span class="pay-no">En attente</span>'}${c.option_itin ? `<span class="sub">ITIN : ${c.itin_paye_le ? 'payé' : 'en attente'}</span>` : ''}</td>
        <td><span class="bar-out"><span class="bar-in" style="width:${total ? Math.round(done / total * 100) : 0}%"></span></span>${done}/${total}</td>
        <td><span class="tag t-${esc(c.statut)}">${esc(STATUTS[c.statut] || c.statut)}</span></td>
        <td>${fdate(c.created_at)}</td></tr>`;
    }).join('');
    $('#dossiers-empty').hidden = rows.length > 0;
    $$('#dossiers-table tbody tr').forEach(tr => tr.addEventListener('click', (e) => { if (e.target.tagName !== 'A') location.hash = 'd/' + tr.dataset.ref; }));
  }
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.f; $$('.filters button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderList();
  }));
  $('#search').addEventListener('input', renderList);

  // ---------------- Fiche ----------------
  async function loadDossier(ref) {
    $('#dossier').innerHTML = '<p class="loading">Chargement…</p>';
    const d = await api('dossier', { reference: ref });
    renderDossier(d);
  }
  // ---------------- Paiement en 2 fois : envoi du lien du solde ----------------
  const SOLDE = { ultimate_launch: ['https://buy.stripe.com/9B6fZj2odbuY8YccHE5J60G', '349 €'], premium: ['https://buy.stripe.com/eVqfZj5Apcz26Q48ro5J60I', '499 €'], premium_nm: ['https://buy.stripe.com/3cI8wRfaZ6aE6Q4gXU5J60L', '399 €'] };
  const soldeLink = (c) => SOLDE[c.formule] ? `${SOLDE[c.formule][0]}?client_reference_id=${encodeURIComponent(c.reference)}&prefilled_email=${encodeURIComponent(c.email || '')}` : '';
  const soldeMsg = (c) => {
    const [, m] = SOLDE[c.formule] || [];
    return c.langue === 'ar'
      ? `السلام ${c.prenom} 👋 المتجر ديالك واجد! باش نسلموه ليك، بقا غير الباقي ديال ${m} (الملف ${c.reference}). خلص هنا بالكارط بأمان:\n${soldeLink(c)}\nشكرا على الثقة 🙏 فريق LLC Facile`
      : c.langue === 'en'
      ? `Hello ${c.prenom} 👋 Your store is ready! To deliver it, the balance of ${m} remains (file ${c.reference}). Pay securely by card here:\n${soldeLink(c)}\nThank you for your trust 🙏 The LLC Facile team`
      : `Bonjour ${c.prenom} 👋 Votre boutique est prête ! Pour vous la livrer, il reste le solde de ${m} (dossier ${c.reference}). Vous pouvez le régler par carte, en toute sécurité, ici :\n${soldeLink(c)}\nMerci pour votre confiance 🙏 L'équipe LLC Facile`;
  };
  // Lien personnel de suivi du client (page /suivi, jeton jeton_client)
  const SUIVI_PATH = { fr: '/suivi', ar: '/ar/suivi', en: '/en/tracking' };
  const suiviLink = (c) => c.jeton_client ? `https://llcfacile.com${SUIVI_PATH[c.langue] || SUIVI_PATH.fr}?r=${encodeURIComponent(c.reference)}&t=${encodeURIComponent(c.jeton_client)}` : '';
  const suiviMsg = (c) => c.langue === 'ar'
    ? `السلام ${c.prenom} 👋 هادا الرابط الشخصي ديالك باش تتبع الملف ديالك ${c.reference} مرحلة بمرحلة (والوثائق ديالك للتحميل):\n${suiviLink(c)}\nفريق LLC Facile`
    : c.langue === 'en'
    ? `Hello ${c.prenom} 👋 Here is your personal link to follow your file ${c.reference} step by step (with your documents to download):\n${suiviLink(c)}\nThe LLC Facile team`
    : `Bonjour ${c.prenom} 👋 Voici votre lien personnel pour suivre votre dossier ${c.reference} étape par étape (avec vos documents à télécharger) :\n${suiviLink(c)}\nL'équipe LLC Facile`;
  function suiviHtml(c) {
    if (!c.jeton_client) return '';
    const tel = String(c.telephone || '').replace(/[^\d]/g, '').replace(/^00/, '');
    return `<div class="panel"><h2>Suivi client</h2>
      <p class="hint" style="margin:0 0 10px">Le client voit ici l’avancement (les étapes que tu coches), ses paiements et les livrables déposés. Lien envoyé automatiquement dans l’e-mail de bienvenue.${c.suivi_vu_le ? ` Dernière visite du client : <b>${fdate(c.suivi_vu_le, true)}</b>.` : ' Pas encore consulté par le client.'}</p>
      <div class="doc-btns"><a class="btn btn-gold" href="https://wa.me/${tel}?text=${encodeURIComponent(suiviMsg(c))}" target="_blank" rel="noopener">Envoyer le lien (WhatsApp)</a>
      <button type="button" class="btn btn-line" id="suivi-copy">Copier le lien</button>
      <a class="btn btn-line" href="${esc(suiviLink(c))}" target="_blank" rel="noopener">Voir comme le client</a></div></div>`;
  }
  function deuxFoisHtml(c) {
    if (!SOLDE[c.formule] || !(c.paiement_mode === 'deux_fois' || c.acompte_paye_le)) return '';
    const tel = String(c.telephone || '').replace(/[^\d]/g, '');
    if (c.solde_paye_le) return `<p class="hint" style="margin:12px 0 0">Paiement en 2 fois : acompte payé le ${fdate(c.acompte_paye_le)}, <b>solde payé le ${fdate(c.solde_paye_le)}</b> ✅</p>`;
    return `<div style="margin-top:14px;padding:14px;border:2px solid #D4A63A;border-radius:12px;background:#FBF3DC">
      <p style="margin:0 0 6px;font-weight:700">Paiement en 2 fois</p>
      <p class="hint" style="margin:0 0 10px">${c.acompte_paye_le ? `Acompte payé le ${fdate(c.acompte_paye_le)}.` : 'Acompte pas encore payé.'} Solde : <b>${SOLDE[c.formule][1]}</b>${c.solde_lien_envoye_le ? ` · lien envoyé le ${fdate(c.solde_lien_envoye_le, true)}` : ''}</p>
      <div class="doc-btns"><a class="btn btn-gold" id="solde-wa" href="https://wa.me/${tel}?text=${encodeURIComponent(soldeMsg(c))}" target="_blank" rel="noopener">Envoyer le lien du solde (WhatsApp)</a>
      <button type="button" class="btn btn-line" id="solde-copy">Copier le lien</button>
      <button type="button" class="btn btn-line" id="solde-ok">Marquer le solde payé</button></div></div>`;
  }

  function renderDossier(d) {
    const c = d.commande, et = Object.fromEntries(d.etapes.map(e => [e.cle, e]));
    const steps = stepsFor(c);
    const done = steps.filter(s => et[s.cle]?.fait).length;
    let phase = '';
    const stepHtml = steps.map(s => {
      const e = et[s.cle] || {};
      const head = s.phase !== phase ? `<p class="phase">${esc(phase = s.phase)}</p>` : '';
      const links = (s.links || []).map(k => `<a href="${L[k][1]}" target="_blank" rel="noopener">${esc(L[k][0])} ↗</a>`).join('');
      const wa = s.wa ? `<a class="wa" href="${waLink(c, s.wa)}" target="_blank" rel="noopener">WhatsApp : message prêt</a>` : '';
      const ss4 = s.ss4 ? `<button type="button" data-ss4>SS-4 pré-rempli</button>` : '';
      return `${head}<div class="step-row${e.fait ? ' done' : ''}">
        <input type="checkbox" id="s-${s.cle}" data-step="${s.cle}" ${e.fait ? 'checked' : ''} aria-describedby="sd-${s.cle}">
        <div><label for="s-${s.cle}" class="t">${esc(s.t)}</label>
        <p class="d" id="sd-${s.cle}">${esc(s.d)}</p>
        ${e.fait ? `<p class="when">Fait le ${fdate(e.fait_le, true)}${e.maj_par ? ' par ' + esc(e.maj_par) : ''}</p>` : ''}
        ${links || wa || ss4 ? `<div class="acts">${links}${ss4}${wa}</div>` : ''}
        <input class="note-in" data-note="${s.cle}" placeholder="Note (ex. envoyé par fax le…)" value="${esc(e.note || '')}" aria-label="Note pour : ${esc(s.t)}">
        </div></div>`;
    }).join('');
    const files = d.fichiers.map(f => `<li><span><span class="k">${f.type === 'client' ? 'Envoyé par le client' : 'Livrable'}</span><br>${esc(f.nom)}</span><button type="button" class="btn-link" data-file="${esc(f.path)}">Ouvrir</button></li>`).join('') || '<li>Aucun fichier.</li>';
    const pays = d.paiements.map(p => `<li>${fdate(p.created_at, true)} · ${({ itin: 'Option ITIN', acompte: 'Acompte (1/2)', solde: 'Solde (2/2)' })[p.type] || 'Formule'} · ${(p.montant_centimes / 100).toLocaleString('fr-FR')} ${esc(String(p.devise || '').toUpperCase())}</li>`).join('') || '<li>Aucun paiement Stripe reçu pour ce dossier.</li>';
    const ass = (c.associes || []).length ? c.associes.map(a => `${esc(a.nom)} (${a.part} %)`).join(', ') : 'Associé unique';
    const telLink = String(c.telephone || '').replace(/[^\d]/g, '');
    $('#dossier').innerHTML = `
      <div class="d-head"><div><h1>${esc(c.prenom)} ${esc(c.nom)}</h1>
        <p class="meta">${esc(c.reference)} · ${esc(NOMS[c.formule])}${c.option_itin ? ' + ITIN' : ''} · reçu le ${fdate(c.created_at, true)} · ${done}/${steps.length} étapes</p></div>
        <span class="tag t-${esc(c.statut)}">${esc(STATUTS[c.statut] || c.statut)}</span></div>
      <div class="d-grid">
        <div><div class="panel"><h2>Démarches</h2>${stepHtml}</div></div>
        <div>
          <div class="panel"><h2>Suivi</h2><div class="d-fields">
            <div class="f"><label for="x-statut">Statut</label><select id="x-statut">${Object.entries(STATUTS).map(([k, v]) => `<option value="${k}" ${c.statut === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
            <div class="f"><label for="x-nom">Nom retenu</label><input id="x-nom" value="${esc(c.nom_retenu || '')}" placeholder="${esc(c.nom_societe_1)}" dir="ltr"></div>
            <div class="f"><label for="x-date">Date de création de la LLC</label><input id="x-date" type="date" value="${esc(c.date_creation_llc ? String(c.date_creation_llc).slice(0, 10) : '')}"></div>
            <div class="f"><label for="x-ein">EIN</label><input id="x-ein" value="${esc(c.ein || '')}" placeholder="12-3456789" dir="ltr"></div>
            <div class="f"><label for="x-notes">Notes internes</label><textarea id="x-notes">${esc(c.notes_internes || '')}</textarea></div>
            <button type="button" class="btn btn-gold" id="x-save">Enregistrer</button>
          </div></div>
          <div class="panel"><h2>Client</h2><dl class="kv">
            <dt>E-mail</dt><dd><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></dd>
            <dt>WhatsApp</dt><dd><a href="https://wa.me/${telLink}" target="_blank" rel="noopener" dir="ltr">${esc(c.telephone)}</a></dd>
            <dt>Né(e) le</dt><dd>${esc(c.date_naissance ? String(c.date_naissance).slice(0, 10) : '—')}</dd>
            <dt>Nationalité</dt><dd>${esc(c.nationalite || '—')}</dd>
            <dt>Adresse</dt><dd>${c.adresse ? esc(c.adresse) + ', ' : '<b>adresse à compléter</b>, '}${esc(c.code_postal || '')} ${esc(c.ville)}, ${esc(c.pays_residence)}</dd>
            <dt>Langue</dt><dd>${{ fr: 'Français', ar: 'Darija', en: 'Anglais' }[c.langue] || c.langue}</dd>
            <dt>Démarrage immédiat</dt><dd>${c.demarrage_immediat ? 'Oui, demandé' : 'Non (délai de 14 jours)'}</dd>
          </dl></div>
          <div class="panel"><h2>Société</h2><dl class="kv">
            <dt>Noms souhaités</dt><dd dir="ltr">1. ${esc(c.nom_societe_1)}<br>${c.nom_societe_2 ? '2. ' + esc(c.nom_societe_2) + '<br>' : ''}${c.nom_societe_3 ? '3. ' + esc(c.nom_societe_3) : ''}</dd>
            <dt>Terminaison</dt><dd>${esc(c.suffixe)}</dd>
            <dt>Activité</dt><dd>${esc(ACTIV[c.activite] || c.activite)}</dd>
            <dt>Description</dt><dd>${esc(c.description_activite || '—')}</dd>
            <dt>Site web</dt><dd>${c.site_web ? `<a href="${esc(c.site_web)}" target="_blank" rel="noopener noreferrer">${esc(c.site_web)}</a>` : '—'}</dd>
            <dt>Associés</dt><dd>${ass}</dd>
            <dt>Message</dt><dd>${esc(c.message || '—')}</dd>
          </dl></div>
          <div class="panel"><h2>Documents</h2><ul class="files">${files}</ul>
            <div class="f" style="margin-top:12px"><label for="x-up">Ajouter un livrable (PDF, image, Word)</label><input id="x-up" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"></div></div>
          <div class="panel"><h2>Paiements</h2><ul style="margin:0;padding-inline-start:18px;font-size:14px">${pays}</ul>${deuxFoisHtml(c)}</div>
          ${suiviHtml(c)}
          <div class="panel"><h2>Apporteur d'affaires</h2>
            <p class="hint" style="margin:0 0 10px">${c.source === 'cash' ? 'Vente payée en espèces, enregistrée dans l’admin (voir les notes internes).' : c.source === 'apporteur' ? 'Dossier ouvert par l’apporteur pendant l’appel.' : c.source === 'site_code' ? 'Le client a commandé sur le site avec le code de l’apporteur.' : 'Commande passée directement sur le site.'}${c.source === 'apporteur' ? (c.finalise_le ? ` Complété par le client le ${fdate(c.finalise_le, true)}.` : ' <b>Pas encore complété par le client</b> (adresse, passeport, CGV).') : ''}</p>
            <div class="f"><label for="x-ap">Apporteur</label><select id="x-ap"><option value="">— Aucun —</option>${(d.apporteurs || []).map(a => `<option value="${a.id}" ${d.apporteur && d.apporteur.id === a.id ? 'selected' : ''}>${esc(a.prenom)} ${esc(a.nom)} (${esc(a.code)})</option>`).join('')}</select></div>
            ${(d.commissions || []).length ? `<ul style="margin:10px 0 0;padding-inline-start:18px;font-size:14px">${d.commissions.map(k => `<li>${k.type === 'itin' ? 'ITIN' : k.type === 'manager' ? 'Part manager' : k.type === 'associe' ? 'Part associée' : 'Formule'} : ${Number(k.montant_dh).toLocaleString('fr-FR')} DH · ${k.statut === 'payee' ? 'payée le ' + fdate(k.payee_le) : k.statut === 'annulee' ? 'annulée' : 'à verser le ' + fdate(k.echeance)}</li>`).join('')}</ul>` : ''}
            ${d.apporteur ? `<p style="margin:10px 0 0"><a href="#ap/${d.apporteur.id}">Voir la fiche de ${esc(d.apporteur.prenom)} →</a></p>` : ''}
          </div>
        </div>
      </div>
      <dialog id="ss4-dlg"></dialog>`;

    const sv = $('#suivi-copy');
    if (sv) sv.addEventListener('click', async () => { try { await navigator.clipboard.writeText(suiviLink(c)); toast('Lien de suivi copié'); } catch (e) { prompt('Lien de suivi :', suiviLink(c)); } });
    // Paiement en 2 fois
    const sw = $('#solde-wa');
    if (sw) sw.addEventListener('click', () => { api('solde_envoye', { reference: c.reference }).catch(() => {}); });
    const sc = $('#solde-copy');
    if (sc) sc.addEventListener('click', async () => { try { await navigator.clipboard.writeText(soldeLink(c)); toast('Lien du solde copié'); api('solde_envoye', { reference: c.reference }).catch(() => {}); } catch (e) { prompt('Lien du solde :', soldeLink(c)); } });
    const so = $('#solde-ok');
    if (so) so.addEventListener('click', async () => { if (!confirm('Marquer le solde comme payé (paiement reçu autrement que par le lien) ?')) return; try { await api('solde_paye', { reference: c.reference }); toast('Solde marqué payé ✓'); loadDossier(c.reference); } catch (e) { toast('Erreur : ' + e.message); } });

    // Cases à cocher
    $$('[data-step]').forEach(cb => cb.addEventListener('change', async () => {
      try { await api('etape', { reference: c.reference, cle: cb.dataset.step, fait: cb.checked }); toast(cb.checked ? 'Étape cochée ✓' : 'Étape décochée'); loadDossier(c.reference); }
      catch (e) { cb.checked = !cb.checked; toast('Erreur : ' + e.message); }
    }));
    $$('[data-note]').forEach(inp => inp.addEventListener('change', async () => {
      const cb = $(`[data-step="${inp.dataset.note}"]`);
      try { await api('etape', { reference: c.reference, cle: inp.dataset.note, fait: cb.checked, note: inp.value }); toast('Note enregistrée'); }
      catch (e) { toast('Erreur : ' + e.message); }
    }));
    $('#x-save').addEventListener('click', async () => {
      try {
        await api('maj', { reference: c.reference, statut: $('#x-statut').value, nom_retenu: $('#x-nom').value, ein: $('#x-ein').value, date_creation_llc: $('#x-date').value, notes_internes: $('#x-notes').value });
        toast('Dossier enregistré'); loadDossier(c.reference);
      } catch (e) { toast('Erreur : ' + e.message); }
    });
    $$('[data-file]').forEach(b => b.addEventListener('click', async () => {
      const w = window.open('', '_blank');
      try { const d2 = await api('lien_fichier', { path: b.dataset.file }); if (w) w.location = d2.url; else location.href = d2.url; }
      catch (e) { if (w) w.close(); toast('Erreur : ' + e.message); }
    }));
    $('#x-up').addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      if (f.size > 10 * 1024 * 1024) return toast('Fichier trop lourd (10 Mo max)');
      try {
        const d2 = await api('depot_fichier', { reference: c.reference, nom: f.name });
        const r = await fetch(d2.url, { method: 'PUT', headers: { 'content-type': f.type || 'application/octet-stream', 'x-upsert': 'true' }, body: f });
        if (!r.ok) throw new Error('envoi');
        toast('Document ajouté'); loadDossier(c.reference);
      } catch (e) { toast('Erreur : ' + e.message); }
    });
    $('#x-ap').addEventListener('change', async (ev) => {
      try { await api('attribuer', { reference: c.reference, apporteur_id: ev.target.value }); toast('Apporteur mis à jour'); loadDossier(c.reference); }
      catch (e) { toast('Erreur : ' + e.message); }
    });
    const ss4Btn = $('[data-ss4]'); if (ss4Btn) ss4Btn.addEventListener('click', () => openSS4(c));
  }

  // ---------------- Aide SS-4 ----------------
  function openSS4(c) {
    const single = !(c.associes || []).length;
    const name = `${c.nom_retenu || c.nom_societe_1} ${c.suffixe}`;
    const start = c.date_creation_llc ? String(c.date_creation_llc).slice(0, 10) : '(date de création)';
    const rows = [
      ['Ligne 1', name],
      ['Ligne 3', '(laisser vide)'],
      ['Ligne 4a-4b', 'Adresse postale de la LLC (adresse fournie par l’agent enregistré / Northwest)'],
      ['Ligne 5a-5b', 'Adresse de l’agent enregistré au Wyoming, si différente'],
      ['Ligne 6', 'Comté et État : Wyoming (comté de l’adresse de l’agent)'],
      ['Ligne 7a', `${c.prenom} ${c.nom}`],
      ['Ligne 7b', 'Foreign'],
      ['Ligne 8a', 'Yes (LLC)'],
      ['Ligne 8b', String(single ? 1 : c.associes.length)],
      ['Ligne 8c', 'Yes (organisée aux États-Unis)'],
      ['Ligne 9a', single ? 'Other : « Foreign-owned U.S. disregarded entity – Form 5472 filer »' : 'Partnership (plusieurs associés)'],
      ['Ligne 9b', 'Wyoming'],
      ['Ligne 10', `Started new business – ${ACTIV[c.activite] || c.activite}`],
      ['Ligne 11', start],
      ['Ligne 12', 'December'],
      ['Ligne 13', '0 (aucun salarié)'],
      ['Ligne 16', 'Other : ' + (c.activite || '')],
      ['Ligne 17', (c.description_activite || '').slice(0, 120)],
      ['Ligne 18', 'No'],
      ['Signature', `${c.prenom} ${c.nom}, Owner / Member – téléphone et fax de retour à indiquer`],
    ];
    const dlg = $('#ss4-dlg');
    dlg.innerHTML = `<div class="dlg"><h2>SS-4 pré-rempli · ${esc(c.reference)}</h2>
      <p class="hint">Aide à la saisie : à vérifier avec les instructions officielles du formulaire SS-4 avant l’envoi au fax international de l’IRS (+1 304-707-9471).</p>
      <table class="ss4">${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}<button type="button" class="copy" data-copy="${esc(v)}">Copier</button></td></tr>`).join('')}</table>
      <div class="dlg-foot"><a class="btn btn-line" href="/admin/documents/Formulaire-SS-4-IRS.pdf" target="_blank" rel="noopener">Ouvrir le SS-4 (PDF)</a><a class="btn btn-line" href="/admin/documents/Formulaire-SS-4-IRS.pdf" download>Télécharger</a><button type="button" class="btn btn-navy" id="ss4-close">Fermer</button></div></div>`;
    dlg.showModal();
    $('#ss4-close').addEventListener('click', () => dlg.close());
    $$('[data-copy]', dlg).forEach(b => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copié ✓'; } catch (e) { b.textContent = 'Sélectionnez le texte'; }
    }));
  }

  // ---------------- Messages et chat ----------------
  async function loadMessages() {
    const d = await api('messages');
    $('#messages-list').innerHTML = d.messages.map(m => `<div class="item${m.traite ? ' done' : ''}">
      <div class="top-line"><span><b>${esc(m.nom)}</b> · <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>${m.telephone ? ' · ' + esc(m.telephone) : ''} · ${esc(m.sujet || '')}</span><span>${fdate(m.created_at, true)}</span></div>
      <p class="msg-body">${esc(m.message)}</p>
      <label class="check" style="margin-top:8px"><input type="checkbox" data-msg="${esc(m.id)}" ${m.traite ? 'checked' : ''}> Traité</label></div>`).join('') || '<p class="empty">Aucun message.</p>';
    $$('[data-msg]').forEach(cb => cb.addEventListener('change', async () => { await api('message_traite', { id: cb.dataset.msg, traite: cb.checked }); loadMessages(); loadList().catch(() => {}); }));
  }
  async function loadChat() {
    const d = await api('chat');
    $('#chat-list').innerHTML = d.chat.map(m => `<div class="item"><div class="top-line"><span>${{ fr: 'Français', ar: 'Darija', en: 'Anglais' }[m.langue] || ''}</span><span>${fdate(m.created_at, true)}</span></div>
      <p class="msg-body"><b>Q :</b> ${esc(m.question)}</p><p class="msg-body" style="color:#3B4656"><b>Léa :</b> ${esc(m.reponse || '—')}</p></div>`).join('') || '<p class="empty">Aucune question pour le moment.</p>';
  }

  // ---------------- Statistiques ----------------
  let stJours = 7, stTimer = null;
  const nf = (n) => Number(n || 0).toLocaleString('fr-FR');
  const LANGS = { fr: 'Français', ar: 'Darija', en: 'Anglais' };
  const PAGES = { '/': 'Accueil', '/avantages': 'Avantages', '/comment-ca-marche': 'Comment ça marche', '/tarifs': 'Tarifs', '/faq': 'FAQ', '/commander': 'Commander', '/contact': 'Contact',
    '/benefits': 'Avantages', '/how-it-works': 'Comment ça marche', '/pricing': 'Tarifs', '/order': 'Commander' };
  const pageNom = (p) => {
    const m = String(p || '/').replace(/\/$/, '') || '/';
    const l = m.startsWith('/ar') ? 'ar' : m.startsWith('/en') ? 'en' : 'fr';
    const rest = l === 'fr' ? m : (m.slice(3) || '/');
    return (PAGES[rest] || rest) + (l === 'fr' ? '' : ' · ' + LANGS[l]);
  };
  const CODES = {"Maroc": "MA", "France": "FR", "Belgique": "BE", "Suisse": "CH", "Luxembourg": "LU", "Monaco": "MC", "Canada": "CA", "Algérie": "DZ", "Tunisie": "TN", "Sénégal": "SN", "Côte d'Ivoire": "CI", "Cameroun": "CM", "Royaume-Uni": "GB", "Espagne": "ES", "Allemagne": "DE", "Italie": "IT", "Pays-Bas": "NL", "Portugal": "PT", "Émirats arabes unis": "AE", "Arabie saoudite": "SA", "Qatar": "QA", "Turquie": "TR", "États-Unis": "US", "Irlande": "IE", "Autriche": "AT", "Suède": "SE", "Norvège": "NO", "Danemark": "DK", "Finlande": "FI", "Pologne": "PL", "Roumanie": "RO", "Grèce": "GR", "Égypte": "EG", "Mauritanie": "MR", "Mali": "ML", "Gabon": "GA", "RD Congo": "CD", "Congo": "CG", "Bénin": "BJ", "Burkina Faso": "BF", "Togo": "TG", "Madagascar": "MG", "Maurice": "MU", "Guinée": "GN", "Niger": "NE", "Tchad": "TD", "La Réunion": "RE", "Guadeloupe": "GP", "Martinique": "MQ", "Brésil": "BR", "Mexique": "MX", "Inde": "IN", "Chine": "CN", "Japon": "JP", "Singapour": "SG", "Hong Kong": "HK", "Koweït": "KW", "Bahreïn": "BH", "Oman": "OM", "Jordanie": "JO", "Liban": "LB", "Israël": "IL", "Russie": "RU", "Ukraine": "UA", "Australie": "AU", "Hongrie": "HU", "Tchéquie": "CZ"};
  // Drapeaux en image (Windows n'affiche pas les drapeaux emoji)
  const codePays = (nom) => CODES[nom] || (/^[A-Z]{2}$/.test(nom || '') ? nom : '');
  let NOMS_INTL = null;
  try { NOMS_INTL = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) { /* ancien navigateur */ }
  const paysTexte = (n) => {
    if (!n || /^(UTC|Etc|GMT)/i.test(n)) return 'Inconnu';
    if (/^[A-Z]{2}$/.test(n) && NOMS_INTL) { try { return NOMS_INTL.of(n) || n; } catch (e) { return n; } }
    return n;
  };
  const drapeauHTML = (n) => {
    const c = codePays(n);
    return c ? `<img class="flag" src="/admin/flags/${c.toLowerCase()}.svg" alt="" width="22" height="16" loading="lazy">`
      : '<span class="flag flag-x" aria-hidden="true">🌐</span>';
  };
  const paysHTML = (n) => drapeauHTML(n) + esc(paysTexte(n));
  const depuis = (d) => { const s = Math.max(0, Math.round((Date.now() - new Date(d)) / 1000)); return s < 60 ? s + ' s' : Math.round(s / 60) + ' min'; };
  const evol = (a, b) => {
    if (!b) return a ? '<span class="ev up">nouveau</span>' : '';
    const p = Math.round((a - b) / b * 100);
    return `<span class="ev ${p >= 0 ? 'up' : 'down'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p)} %</span>`;
  };
  const tile = (label, val, extra = '') => `<div class="tile"><span class="tl">${esc(label)}</span><b>${val}</b>${extra ? `<span class="tx">${extra}</span>` : ''}</div>`;

  function renderLive(rows) {
    $('#st-live-n').textContent = rows.length;
    $('#st-live-maj').textContent = 'mis à jour à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    $('#st-live').innerHTML = rows.length ? `<div class="table-wrap"><table class="admin-table live-t"><thead><tr><th>Page en cours</th><th>Pays</th><th>Langue</th><th>Appareil</th><th>Venu de</th><th>Sur le site depuis</th></tr></thead><tbody>${
      rows.map(r => `<tr><td><b>${esc(pageNom(r.page))}</b></td><td>${paysHTML(r.pays)}</td><td>${esc(LANGS[r.langue] || r.langue || '')}</td><td>${esc(r.appareil || '')}</td><td>${esc(r.source || '')}</td><td>${depuis(r.debut)}</td></tr>`).join('')
    }</tbody></table></div>` : '<p class="empty" style="padding:12px 0">Personne en ce moment.</p>';
  }

  function renderChart(serie) {
    const max = Math.max(1, ...serie.map(d => d.visiteurs));
    const W = 760, H = 200, pad = { l: 34, r: 8, t: 12, b: 28 };
    const n = Math.max(serie.length, 1), bw = (W - pad.l - pad.r) / n, barW = Math.max(3, Math.min(28, bw - 2));
    const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
    const step = max <= 5 ? 1 : Math.ceil(max / 4);
    let grid = '';
    for (let v = 0; v <= max; v += step) grid += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${pad.l - 6}" y="${y(v) + 4}" class="ax" text-anchor="end">${v}</text>`;
    const every = Math.ceil(n / 10);
    const lab = (x) => stJours === 1 ? x : new Date(x + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    const bars = serie.map((d, i) => {
      const cx = pad.l + bw * i + bw / 2, h = Math.max(0, H - pad.b - y(d.visiteurs));
      const r = Math.min(4, barW / 2, h);
      const x0 = cx - barW / 2, yb = H - pad.b;
      const path = h > 0 ? `M${x0},${yb}V${yb - h + r}Q${x0},${yb - h} ${x0 + r},${yb - h}H${x0 + barW - r}Q${x0 + barW},${yb - h} ${x0 + barW},${yb - h + r}V${yb}Z` : '';
      return `<g class="bar" tabindex="0" data-tip="${esc(lab(d.x))} : ${d.visiteurs} visiteur${d.visiteurs > 1 ? 's' : ''}, ${d.pages_vues} page${d.pages_vues > 1 ? 's' : ''} vue${d.pages_vues > 1 ? 's' : ''}">
        <rect x="${pad.l + bw * i}" y="${pad.t}" width="${bw}" height="${H - pad.t - pad.b}" fill="transparent"/>${path ? `<path d="${path}"/>` : ''}
        ${i % every === 0 ? `<text x="${cx}" y="${H - 8}" class="ax" text-anchor="middle">${esc(lab(d.x))}</text>` : ''}</g>`;
    }).join('');
    $('#st-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visiteurs par ${stJours === 1 ? 'heure' : 'jour'}">${grid}<line x1="${pad.l}" x2="${W - pad.r}" y1="${H - pad.b}" y2="${H - pad.b}" class="base"/>${bars}</svg><div class="tip" hidden></div>`;
    $('#st-chart').scrollLeft = 1e5;
    const tip = $('#st-chart .tip');
    $$('#st-chart .bar').forEach(g => {
      const on = () => { tip.textContent = g.dataset.tip; tip.hidden = false; const r = g.getBoundingClientRect(), c = $('#st-chart').getBoundingClientRect(); tip.style.left = Math.min(Math.max(0, r.left - c.left + r.width / 2 - 90), c.width - 180) + 'px'; };
      g.addEventListener('mouseenter', on); g.addEventListener('focus', on);
      g.addEventListener('mouseleave', () => { tip.hidden = true; }); g.addEventListener('blur', () => { tip.hidden = true; });
    });
  }

  function topList(titre, rows, fmt = (k) => k, html = null) {
    const max = Math.max(1, ...rows.map(r => r.visiteurs));
    return `<div class="panel"><h2>${esc(titre)}</h2>${rows.length ? `<ul class="toplist">${rows.map(r => `<li><span class="tk">${html ? html(r.k) : esc(fmt(r.k) || '—')}</span><span class="tv">${nf(r.visiteurs)}</span><span class="tb"><i style="width:${Math.round(r.visiteurs / max * 100)}%"></i></span></li>`).join('')}</ul>` : '<p class="hint">Pas encore de données.</p>'}</div>`;
  }

  async function loadStats() {
    const d = await api('stats', { jours: stJours });
    renderLive(d.en_ligne);
    const t = d.total, p = d.precedent, c = d.conversions;
    const vs = stJours === 1 ? 'vs hier' : `vs ${stJours} j précédents`;
    $('#st-tiles').innerHTML =
      tile('Visiteurs uniques', nf(t.visiteurs), evol(t.visiteurs, p.visiteurs) + ' ' + vs) +
      tile('Visites', nf(t.visites), evol(t.visites, p.visites)) +
      tile('Pages vues', nf(t.pages_vues), evol(t.pages_vues, p.pages_vues)) +
      tile('Pages par visite', t.visites ? (t.pages_vues / t.visites).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '0') +
      tile('Taux de rebond', d.rebond + ' %', 'visites d’une seule page');
    $('#st-chart-t').textContent = stJours === 1 ? 'Visiteurs par heure (aujourd’hui)' : 'Visiteurs par jour';
    renderChart(d.serie);
    const taux = t.visiteurs ? (c.commandes / t.visiteurs * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %' : '—';
    $('#st-conv').innerHTML =
      tile('Ont ouvert « Commander »', nf(c.visiteurs_commande)) +
      tile('Commandes reçues', nf(c.commandes), 'conversion ' + taux) +
      tile('Commandes payées', nf(c.payees)) +
      tile('Encaissé (Stripe)', (c.encaisse_centimes / 100).toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' €', nf(c.paiements) + ' paiement(s)') +
      tile('Messages / questions à Léa', nf(c.messages) + ' / ' + nf(c.questions_lea));
    $('#st-tops').innerHTML =
      topList('Pages les plus vues', d.pages, pageNom) + topList('D’où viennent-ils ?', d.sources) +
      topList('Pays', d.pays, null, paysHTML) + topList('Langue du site', d.langues, k => LANGS[k] || k) +
      topList('Appareils', d.appareils) + topList('Navigateurs', d.navigateurs);
    const BN = { cn2c: 'CN2C – expert-comptable', sundarly: 'Sundarly – location courte durée', allojar: 'AlloJar – services entre voisins', jenny: 'Les Intuitions de Jenny – voyance' };
    const bn = d.bannieres || [];
    $('#st-ban').innerHTML = `<h2>Bannières partenaires</h2><p class="hint" style="margin:0 0 10px">Une bannière différente à chaque page du site (allongée sur ordinateur, carrée sur téléphone et tablette). Vue = bannière affichée à l’écran.</p>` +
      (bn.length ? `<div class="table-wrap"><table class="admin-table"><thead><tr><th>Bannière</th><th>Vues</th><th>Clics</th><th>Taux de clic</th><th>Clics ordinateur</th><th>Clics téléphone / tablette</th><th>Personnes différentes</th></tr></thead><tbody>${bn.map(r => `<tr><td><b>${esc(BN[r.banniere] || r.banniere)}</b></td><td>${nf(r.vues)}</td><td><b>${nf(r.clics)}</b></td><td>${r.vues ? (r.clics / r.vues * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %' : '—'}</td><td>${nf(r.clics_pc)}</td><td>${nf(r.clics_mobile)}</td><td>${nf(r.cliqueurs)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">Pas encore de vue ni de clic sur cette période.</p>');
  }
  $$('#st-periode button').forEach(b => b.addEventListener('click', () => {
    stJours = Number(b.dataset.j);
    $$('#st-periode button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    loadStats().catch(e => toast('Erreur : ' + e.message));
  }));
  async function refreshLive() {
    if (location.hash !== '#stats' || document.hidden) return;
    try { const d = await api('stats', { jours: stJours }); renderLive(d.en_ligne); } catch (e) { /* prochain essai */ }
  }


  // ---------------- Apporteurs d'affaires ----------------
  const SIGN = '\n\nBien à vous,\nSandra Chiha\nSovereignlife Immo – LLC Facile\nWhatsApp : +212 663 285 119';
  const AP_MSGS = [
    { t: 'Réponse à un candidat (commission, contrat, légalité)', m: `Bonjour [Prénom],

Merci pour votre message et votre intérêt 😊

1. La commission
Vous touchez 50 % du bénéfice de chaque contrat signé grâce à vous. Les commissions sont versées tous les 15 jours à compter de votre date de démarrage (deux fois par mois), après le paiement du client, avec un récapitulatif détaillé. Le paiement peut se faire par Cash Plus ou par virement.
Vous n'avez pas à chercher de clients : nous vous fournissons une liste de contacts à appeler. Vous travaillez depuis chez vous, à votre rythme, en tant qu'indépendant(e).

2. Le contrat
Oui, nous signons un contrat d'apporteur d'affaires indépendant. Je vous envoie le contrat type pour que vous puissiez le lire. Si vous êtes intéressé(e), j'établis ensuite votre contrat personnalisé, avec votre date de démarrage et vos dates de paiement.

3. La légalité
Oui, le service est légal. Créer une société aux États-Unis (LLC) est une démarche officielle et reconnue, que beaucoup d'entrepreneurs marocains font pour accéder à des outils comme Stripe. Nous accompagnons nos clients à chaque étape.

Vous pouvez découvrir notre service ici : https://llcfacile.com

Pour établir votre contrat, merci de m'envoyer :
- une copie de votre carte d'identité (CIN) ;
- vos nom et prénom ;
- votre date de naissance ;
- votre adresse.

N'hésitez pas si vous avez d'autres questions.` + SIGN },
    { t: 'Statut auto-entrepreneur', m: `Le statut d'auto-entrepreneur n'est pas obligatoire pour commencer : vous pouvez démarrer tout de suite. En revanche, vous êtes responsable de déclarer vos revenus (article 2 du contrat). Le statut d'auto-entrepreneur est simple à obtenir et c'est la solution la plus pratique si l'activité se développe.` },
    { t: 'Exemple de calcul de la commission', m: `Exemple de calcul (chiffres donnés à titre d'exemple) :
- Le client paie sa LLC : 5 000 DH
- Frais liés au dossier (enregistrement aux États-Unis, agent enregistré, frais bancaires et de paiement) : 2 000 DH
- Bénéfice net : 5 000 − 2 000 = 3 000 DH
- Votre commission (50 %) : 1 500 DH

Pour chaque contrat, vous recevez ce détail dans votre récapitulatif.` },
    { t: 'Envoi du contrat type', m: `Bonjour [Prénom],

Je vous joins le contrat type d'apporteur d'affaires de Sovereignlife Immo, pour notre offre LLC Facile.

Vous n'avez pas à chercher de clients : nous vous fournissons une liste de contacts à appeler. Votre rôle est de les contacter par téléphone ou WhatsApp, de présenter le service et de nous transmettre les personnes intéressées. Nous nous occupons de tout le reste.

Si tout vous convient, envoyez-moi une copie de votre CIN, vos nom et prénom, votre date de naissance et votre adresse : je vous prépare votre contrat personnalisé à signer, puis votre première liste de contacts.` + SIGN },
  ];
  function renderApporteurs() {
    const box = $('#ap-msgs'); if (box.dataset.ok) return; box.dataset.ok = '1';
    AP_MSGS.forEach((x) => {
      const it = document.createElement('div'); it.className = 'item';
      const top = document.createElement('div'); top.className = 'top-line';
      const b = document.createElement('b'); b.textContent = x.t;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn btn-gold'; btn.textContent = 'Copier';
      btn.addEventListener('click', async () => { try { await navigator.clipboard.writeText(x.m); toast('Message copié'); } catch (e) { toast('Copie impossible : sélectionnez le texte'); } });
      top.append(b, btn);
      const body = document.createElement('div'); body.className = 'msg-body'; body.textContent = x.m;
      it.append(top, body); box.append(it);
    });
  }

  // ---------------- Gestion des apporteurs (liste, fiche, commissions, documents) ----------------
  const dhf = (n) => Number(n || 0).toLocaleString('fr-FR') + ' DH';
  async function loadApList() {
    const d = await api('ap_liste');
    const tb = $('#ap-rows');
    tb.innerHTML = d.apporteurs.length ? d.apporteurs.map(a => `<tr>
      <td><a href="#ap/${a.id}">${esc(a.prenom)} ${esc(a.nom)}</a><span class="sub">${esc(a.code)}${a.actif ? '' : ' · désactivé'} · depuis le ${fdate(a.date_debut)}${a.derniere_connexion ? ' · vu ' + fdate(a.derniere_connexion, true) : ' · jamais connecté'}</span></td>
      <td>${a.clients}<span class="sub">${a.payes} payé(s)</span></td>
      <td><b>${dhf(a.a_verser_dh)}</b></td><td>${dhf(a.du_dh)}</td><td>${dhf(a.paye_dh)}</td></tr>`).join('')
      : '<tr><td colspan="5" class="empty">Aucun apporteur. Cliquez sur « + Nouvel apporteur ».</td></tr>';
  }
  const AP_F = [
    ['civilite', 'Civilité', 'select:|Mme|M.'], ['prenom', 'Prénom *'], ['nom', 'Nom *'], ['telephone', 'Téléphone WhatsApp'], ['email', 'E-mail (reçoit les alertes de paiement)'],
    ['cin', 'N° CIN / passeport'], ['date_naissance', 'Date de naissance', 'date'], ['lieu_naissance', 'Lieu de naissance'], ['adresse', 'Adresse'], ['ville', 'Ville'],
    ['statut_juridique', 'Statut (ex. auto-entrepreneur)'], ['if_ice', 'IF / ICE'], ['mode_paiement', 'Paiement', 'select:|Virement bancaire|Cash Plus|Autre'], ['rib', 'RIB ou n° Cash Plus'],
    ['date_debut', 'Date de début du contrat *', 'date'],
  ];
  function apForm(a = {}) {
    const c = { ultimate: 1700, ultimate_launch: 2600, premium: 3800, itin: 0, ...(a.commissions || {}) };
    const field = ([k, l, ty]) => {
      const v = a[k] == null ? (k === 'date_debut' ? new Date().toISOString().slice(0, 10) : '') : String(a[k]).slice(0, ty === 'date' ? 10 : 400);
      if (ty && ty.startsWith('select:')) return `<div class="f"><label for="ap-${k}">${l}</label><select id="ap-${k}" data-k="${k}">${ty.slice(7).split('|').map(o => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(o || '—')}</option>`).join('')}</select></div>`;
      return `<div class="f"><label for="ap-${k}">${l}</label><input id="ap-${k}" data-k="${k}" type="${ty || 'text'}" value="${esc(v)}"></div>`;
    };
    return `<div class="d-fields ap-grid">${AP_F.map(field).join('')}</div>
      <h3 style="margin:18px 0 8px;font-size:16px">Barème de commission (DH par contrat payé)</h3>
      <div class="d-fields ap-grid">${[['ultimate', 'Ultimate'], ['ultimate_launch', 'Ultimate Launch'], ['premium', 'Premium'], ['itin', 'Option ITIN']].map(([k, l]) => `<div class="f"><label for="apc-${k}">${l}</label><input id="apc-${k}" data-c="${k}" type="number" min="0" step="50" value="${Number(c[k] || 0)}"></div>`).join('')}</div>
      <div class="f" style="margin-top:12px"><label for="ap-notes">Notes internes</label><textarea id="ap-notes" data-k="notes">${esc(a.notes || '')}</textarea></div>`;
  }
  const apValues = () => {
    const o = {}; $$('#ap-fiche [data-k]').forEach(i => { o[i.dataset.k] = i.value; });
    o.commissions = {}; $$('#ap-fiche [data-c]').forEach(i => { o.commissions[i.dataset.c] = Number(i.value) || 0; });
    return o;
  };
  function showAcces(code, mdp, prenom) {
    const msg = `Bonjour ${prenom},\n\nVoici vos accès à votre espace apporteur LLC Facile :\n👉 https://llcfacile.com/espace-apporteur\nCode : ${code}\nMot de passe : ${mdp}\n\nDans votre espace, vous pouvez inscrire un client pendant l'appel (il reçoit son lien de paiement par e-mail et WhatsApp), suivre vos clients et vos commissions, et retrouver vos documents.\n\nGardez votre mot de passe pour vous. Votre code, lui, peut être donné aux clients : ils le saisissent dans le formulaire du site.` + SIGN;
    const box = document.createElement('div'); box.className = 'panel'; box.style.borderColor = '#E8A33D';
    box.innerHTML = `<h2>Accès de l'apporteur</h2><p>Code : <b dir="ltr">${esc(code)}</b> · Mot de passe : <b dir="ltr">${esc(mdp)}</b></p><p class="hint">Le mot de passe ne sera plus affiché : envoyez-le maintenant.</p><div class="msg-body">${esc(msg)}</div><button type="button" class="btn btn-gold" style="margin-top:10px">Copier le message</button>`;
    box.querySelector('button').addEventListener('click', async () => { try { await navigator.clipboard.writeText(msg); toast('Message copié'); } catch (e) { toast('Copie impossible'); } });
    $('#ap-fiche').prepend(box);
  }
  async function loadAp(id) {
    const box = $('#ap-fiche');
    if (id === 'nouveau') {
      box.innerHTML = `<h1>Nouvel apporteur</h1><p class="hint">Remplissez avec les infos de sa CIN. Le code et le mot de passe sont créés automatiquement.</p><div class="panel">${apForm()}<button type="button" class="btn btn-gold" id="ap-create" style="margin-top:14px">Créer l'apporteur</button></div>`;
      $('#ap-create').addEventListener('click', async () => {
        const v = apValues(); if (!v.prenom || !v.nom) return toast('Prénom et nom obligatoires');
        try { const d = await api('ap_creer', v); location.hash = 'ap/' + d.id; setTimeout(() => showAcces(d.code, d.mdp, v.prenom), 600); toast('Apporteur créé : ' + d.code); }
        catch (e) { toast('Erreur : ' + e.message); }
      });
      return;
    }
    const d = await api('ap_detail', { id });
    const a = d.apporteur;
    const today = new Date().toISOString().slice(0, 10);
    const due = d.commissions.filter(k => k.statut === 'due');
    const aVerser = due.filter(k => k.echeance && k.echeance.slice(0, 10) <= today);
    const etat = (c) => c.statut === 'annulee' ? 'Annulé' : c.paye_le ? 'Payé' + (c.itin_paye_le ? ' + ITIN' : '') : c.finalise_le ? 'Complété, non payé' : 'Lien envoyé';
    box.innerHTML = `
      <div class="d-head"><div><h1>${esc(a.prenom)} ${esc(a.nom)}</h1><p class="meta">Code <b dir="ltr">${esc(a.code)}</b> · contrat ${esc(a.ref_contrat || '—')} · début le ${fdate(a.date_debut)} · ${a.derniere_connexion ? 'dernière connexion ' + fdate(a.derniere_connexion, true) : 'jamais connecté'}</p></div>
      <span class="tag ${a.actif ? 't-payee' : 't-annulee'}">${a.actif ? 'Actif' : 'Désactivé'}</span></div>
      <div class="d-grid">
        <div>
          <div class="panel"><h2>Commissions</h2>
            <p class="hint">Versements tous les 15 jours à partir du ${fdate(a.date_debut)} : ${d.dates.map(x => fdate(x)).join(' · ')}. <b>À verser maintenant : ${dhf(aVerser.reduce((s, k) => s + k.montant_dh, 0))}</b></p>
            ${d.commissions.length ? `<div class="table-wrap"><table class="admin-table"><thead><tr><th>Client</th><th>Montant (DH)</th><th>Échéance</th><th>Statut</th></tr></thead><tbody>
            ${d.commissions.map(k => `<tr><td><a href="#d/${esc(k.reference)}">${esc(k.prenom)} ${esc(k.nom)}</a><span class="sub">${k.type === 'itin' ? 'Option ITIN' : esc(NOMS[k.formule]) + (k.type === 'manager' ? ' · part manager' : k.type === 'associe' ? ' · part associée' : '')} · client payé le ${fdate(k.client_paye_le)}</span></td>
              <td><input type="number" min="0" step="10" value="${k.montant_dh}" data-cm="${k.id}" style="width:100px" aria-label="Montant"></td>
              <td><input type="date" value="${esc(k.echeance ? k.echeance.slice(0, 10) : '')}" data-ce="${k.id}" aria-label="Échéance"></td>
              <td><select data-cs="${k.id}" aria-label="Statut"><option value="due" ${k.statut === 'due' ? 'selected' : ''}>À verser</option><option value="payee" ${k.statut === 'payee' ? 'selected' : ''}>Payée</option><option value="annulee" ${k.statut === 'annulee' ? 'selected' : ''}>Annulée</option></select>
              <span class="sub">${k.statut === 'payee' ? 'le ' + fdate(k.payee_le) + (k.mode ? ' · ' + esc(k.mode) : '') : ''}${k.note ? ' · ' + esc(k.note) : ''}</span></td></tr>`).join('')}
            </tbody></table></div>` : '<p class="hint">Aucune commission pour l’instant : elles se créent toutes seules quand un client de cet apporteur paie.</p>'}
          </div>
          <div class="panel"><h2>Clients (${d.clients.length})</h2>
            ${d.clients.length ? `<ul class="files">${d.clients.map(c => `<li><span><a href="#d/${esc(c.reference)}">${esc(c.prenom)} ${esc(c.nom)}</a><br><span class="k">${esc(c.reference)} · ${esc(NOMS[c.formule])}${c.option_itin ? ' + ITIN' : ''} · ${fdate(c.created_at)} · ${c.source === 'site_code' ? 'via son code' : 'inscrit par lui'}</span></span><span>${etat(c)}</span></li>`).join('')}</ul>` : '<p class="hint">Aucun client.</p>'}
          </div>
          <div class="panel"><h2>Documents de l'apporteur</h2>
            <p class="hint">Contrat signé, kit de démarrage, relevés… Ils apparaissent dans son espace, rubrique « Mes documents ».</p>
            <ul class="files">${d.documents.map(f => `<li><span>${esc(f.nom)}<br><span class="k">${fdate(f.date, true)}</span></span><span><button type="button" class="btn-link" data-apdoc="${esc(f.path)}">Ouvrir</button> · <button type="button" class="btn-link" data-apdel="${esc(f.path)}">Retirer</button></span></li>`).join('') || '<li>Aucun document.</li>'}</ul>
            <div class="f" style="margin-top:12px"><label for="ap-up">Ajouter un document (PDF, image, Word, Excel)</label><input id="ap-up" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xlsx"></div>
          </div>
        </div>
        <div>
          <div class="panel"><h2>Accès</h2>
            <p class="hint">Espace : llcfacile.com/espace-apporteur · lien client : llcfacile.com/commander?code=${esc(a.code)}</p>
            <div class="row" style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn btn-navy" id="ap-reset">Nouveau mot de passe</button>
            <button type="button" class="btn btn-line" id="ap-toggle">${a.actif ? 'Désactiver l’accès' : 'Réactiver l’accès'}</button></div>
          </div>
          <div class="panel"><h2>Fiche</h2>${apForm(a)}<button type="button" class="btn btn-gold" id="ap-save" style="margin-top:14px">Enregistrer</button></div>
        </div>
      </div>`;
    $('#ap-save').addEventListener('click', async () => { try { await api('ap_maj', { id, ...apValues() }); toast('Fiche enregistrée'); loadAp(id); } catch (e) { toast('Erreur : ' + e.message); } });
    $('#ap-toggle').addEventListener('click', async () => { try { await api('ap_maj', { id, actif: !a.actif }); toast(a.actif ? 'Accès désactivé' : 'Accès réactivé'); loadAp(id); } catch (e) { toast('Erreur : ' + e.message); } });
    $('#ap-reset').addEventListener('click', async () => {
      if (!confirm('Créer un nouveau mot de passe ? L’ancien ne marchera plus.')) return;
      try { const r = await api('ap_mdp', { id }); showAcces(a.code, r.mdp, a.prenom); window.scrollTo(0, 0); } catch (e) { toast('Erreur : ' + e.message); }
    });
    const comMaj = async (id2, data) => { try { await api('com_maj', { id: id2, ...data }); toast('Commission mise à jour'); loadAp(id); } catch (e) { toast('Erreur : ' + e.message); } };
    $$('[data-cm]').forEach(i => i.addEventListener('change', () => comMaj(i.dataset.cm, { montant_dh: i.value })));
    $$('[data-ce]').forEach(i => i.addEventListener('change', () => comMaj(i.dataset.ce, { echeance: i.value })));
    $$('[data-cs]').forEach(i => i.addEventListener('change', () => {
      const extra = {};
      if (i.value === 'payee') { const m = prompt('Payée comment ? (ex. virement, Cash Plus)', a.mode_paiement || 'Virement'); if (m === null) { i.value = 'due'; return; } extra.mode = m; }
      comMaj(i.dataset.cs, { statut: i.value, ...extra });
    }));
    $$('[data-apdoc]').forEach(b => b.addEventListener('click', async () => {
      const w = window.open('', '_blank');
      try { const r = await api('ap_doc_lien', { path: b.dataset.apdoc }); if (w) w.location = r.url; else location.href = r.url; } catch (e) { if (w) w.close(); toast('Erreur : ' + e.message); }
    }));
    $$('[data-apdel]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Retirer ce document de l’espace de l’apporteur ?')) return;
      try { await api('ap_doc_suppr', { path: b.dataset.apdel }); toast('Document retiré'); loadAp(id); } catch (e) { toast('Erreur : ' + e.message); }
    }));
    $('#ap-up').addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      if (f.size > 10 * 1024 * 1024) return toast('Fichier trop lourd (10 Mo max)');
      try {
        const r = await api('ap_doc_depot', { id, nom: f.name });
        const up = await fetch(r.url, { method: 'PUT', headers: { 'content-type': f.type || 'application/octet-stream', 'x-upsert': 'true' }, body: f });
        if (!up.ok) throw new Error('envoi');
        toast('Document ajouté'); loadAp(id);
      } catch (e) { toast('Erreur : ' + e.message); }
    });
  }

  // ---------------- Contrats (une page rien que pour eux) ----------------
  async function loadContrats() {
    const box = $('#ct-list');
    const d = await api('ap_liste');
    if (!d.apporteurs.length) { box.innerHTML = '<p class="empty">Aucun apporteur pour l’instant.</p>'; return; }
    const fiches = await Promise.all(d.apporteurs.map(a => api('ap_detail', { id: a.id }).then(x => ({ a, docs: (x.documents || []).filter(f => /contrat|avenant|fin-de/i.test(f.nom)) })).catch(() => ({ a, docs: [] }))));
    box.innerHTML = fiches.map(({ a, docs }) => `<div class="item"><div class="top-line"><b>${esc(a.prenom)} ${esc(a.nom)}</b><span class="ct-badge ${docs.length ? 'ok' : 'wait'}">${docs.length ? 'Contrat déposé' : 'Contrat à déposer'}</span></div>
      <p class="msg-body">Code ${esc(a.code)} · début le ${fdate(a.date_debut)}${a.actif ? '' : ' · désactivé'}</p>
      <ul class="files">${docs.map(f => `<li><span>${esc(f.nom)}<br><span class="k">${fdate(f.date, true)}</span></span><button type="button" class="btn-link" data-apdoc="${esc(f.path)}">Ouvrir</button></li>`).join('') || '<li>Aucun contrat déposé.</li>'}</ul>
      <div class="doc-btns"><label class="btn btn-gold">Déposer le contrat signé<input type="file" accept="application/pdf,image/*" data-ctup="${a.id}" hidden></label><a class="btn btn-line" href="#ap/${a.id}">Fiche de l’apporteur</a></div></div>`).join('');
    $$('#ct-list [data-apdoc]').forEach(b => b.addEventListener('click', async () => {
      const w = window.open('', '_blank');
      try { const r = await api('ap_doc_lien', { path: b.dataset.apdoc }); if (w) w.location = r.url; else location.href = r.url; } catch (e) { if (w) w.close(); toast('Erreur : ' + e.message); }
    }));
    $$('#ct-list [data-ctup]').forEach(i => i.addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      if (f.size > 10 * 1024 * 1024) return toast('Fichier trop lourd (10 Mo max)');
      const nom = /contrat/i.test(f.name) ? f.name : 'Contrat-signe-' + f.name;
      try {
        const r = await api('ap_doc_depot', { id: i.dataset.ctup, nom });
        const up = await fetch(r.url, { method: 'PUT', headers: { 'content-type': f.type || 'application/octet-stream', 'x-upsert': 'true' }, body: f });
        if (!up.ok) throw new Error('envoi');
        toast('Contrat déposé'); loadContrats();
      } catch (e) { toast('Erreur : ' + e.message); }
    }));
  }

  // ---------------- Documents (tout au même endroit) ----------------
  async function loadDocs() {
    const box = $('#docs-ap');
    const d = await api('ap_liste');
    if (!d.apporteurs.length) { box.innerHTML = '<p class="empty">Aucun apporteur pour l’instant.</p>'; return; }
    const fiches = await Promise.all(d.apporteurs.map(a => api('ap_detail', { id: a.id }).then(x => ({ a, docs: x.documents || [] })).catch(() => ({ a, docs: [] }))));
    box.innerHTML = fiches.map(({ a, docs }) => `<div class="item"><div class="top-line"><b>${esc(a.prenom)} ${esc(a.nom)}</b><span>${esc(a.code)}${a.actif ? '' : ' · désactivé'}</span></div>
      <ul class="files">${docs.map(f => `<li><span>${esc(f.nom)}<br><span class="k">${fdate(f.date, true)}</span></span><button type="button" class="btn-link" data-apdoc="${esc(f.path)}">Ouvrir</button></li>`).join('') || '<li>Aucun document déposé.</li>'}</ul>
      <p style="margin-top:8px"><a class="btn-link" href="#ap/${a.id}">Ouvrir la fiche / ajouter un document</a></p></div>`).join('');
    $$('#docs-ap [data-apdoc]').forEach(b => b.addEventListener('click', async () => {
      const w = window.open('', '_blank');
      try { const r = await api('ap_doc_lien', { path: b.dataset.apdoc }); if (w) w.location = r.url; else location.href = r.url; } catch (e) { if (w) w.close(); toast('Erreur : ' + e.message); }
    }));
  }


  // ---------------- Candidatures d'apporteurs ----------------
  const CAND_ST = { nouvelle: 'Nouvelle', acceptee: 'Acceptée', refusee: 'Refusée' };
  async function loadCands() {
    const box = $('#cand-box');
    const d = await api('cand_liste');
    const n = d.candidatures.filter(c => c.statut === 'nouvelle').length;
    const cc = $('#cand-count'); if (cc) { cc.textContent = n; cc.hidden = !n; }
    box.innerHTML = `<div class="panel"><div class="table-wrap"><table class="admin-table"><thead><tr><th>Date</th><th>Candidat</th><th>Ville</th><th>Disponibilité</th><th>Statut</th></tr></thead><tbody>
      ${d.candidatures.map(c => `<tr data-cand="${esc(c.id)}" style="cursor:pointer"><td>${fdate(c.created_at, true)}</td><td><b>${esc(c.prenom)} ${esc(c.nom)}</b><span class="sub" dir="ltr">${esc(c.telephone)} · ${esc(c.email)}</span></td><td>${esc(c.ville || '')}${c.pays ? ', ' + esc(c.pays) : ''}</td><td>${esc(c.disponibilite || '—')}</td><td><span class="tag ${c.statut === 'acceptee' ? 't-payee' : c.statut === 'refusee' ? 't-annulee' : 't-nouvelle'}">${CAND_ST[c.statut] || esc(c.statut)}</span></td></tr>`).join('') || '<tr><td colspan="5" class="empty">Aucune candidature pour l’instant.</td></tr>'}
      </tbody></table></div></div>`;
    $$('#cand-box [data-cand]').forEach(tr => tr.addEventListener('click', () => { location.hash = 'cand/' + tr.dataset.cand; }));
  }
  async function loadCand(id) {
    const box = $('#cand-box');
    const d = await api('cand_detail', { id });
    const c = d.candidature;
    const L = [['Civilité', c.civilite], ['Prénom', c.prenom], ['Nom', c.nom], ['Date de naissance', fdate(c.date_naissance)], ['Lieu de naissance', c.lieu_naissance], ['Nationalité', c.nationalite],
      ['Pièce', c.type_piece], ['N° de pièce', c.numero_piece], ['Adresse', [c.adresse, c.code_postal, c.ville, c.pays].filter(Boolean).join(', ')], ['Téléphone', c.telephone], ['E-mail', c.email],
      ['Statut', c.statut_juridique], ['IF / ICE / SIRET', c.if_ice], ['Paiement', c.mode_paiement], ['RIB / Cash Plus', c.rib], ['Disponibilité', c.disponibilite], ['Expérience', c.experience], ['Message', c.message]];
    const tel = String(c.telephone || '').replace(/[^0-9]/g, '');
    const piece = (k, t) => d.liens[k] ? `<a class="btn btn-line" href="${esc(d.liens[k])}" target="_blank" rel="noopener">${t}</a>` : '';
    box.innerHTML = `<p><a href="#candidatures">← Toutes les candidatures</a></p>
      <div class="d-head"><div><h1>${esc(c.prenom)} ${esc(c.nom)}</h1><p class="meta">Candidature du ${fdate(c.created_at, true)}</p></div><span class="tag ${c.statut === 'acceptee' ? 't-payee' : c.statut === 'refusee' ? 't-annulee' : 't-nouvelle'}">${CAND_ST[c.statut]}</span></div>
      <div class="panel"><h2>Informations pour le contrat</h2><dl class="recap">${L.filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <div class="doc-btns" style="margin-top:12px">${piece('piece_recto_path', 'Pièce d’identité (recto)')}${piece('piece_verso_path', 'Pièce d’identité (verso)')}${tel ? `<a class="btn btn-navy" href="https://wa.me/${tel}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div></div>
      <div class="panel"><h2>Décision</h2>
        ${c.apporteur_id ? `<p>Apporteur créé. <a href="#ap/${esc(c.apporteur_id)}">Ouvrir sa fiche</a></p>` : `
        <div class="f" style="max-width:260px"><label for="cand-debut">Date de début du contrat</label><input id="cand-debut" type="date" value="${new Date().toISOString().slice(0, 10)}"></div>
        <div class="doc-btns" style="margin-top:12px"><button type="button" class="btn btn-gold" id="cand-ok">Accepter et créer l’apporteur</button><button type="button" class="btn btn-line" id="cand-no">${c.statut === 'refusee' ? 'Remettre en attente' : 'Refuser'}</button></div>`}
        <div class="f" style="margin-top:14px"><label for="cand-notes">Notes internes</label><textarea id="cand-notes">${esc(c.notes || '')}</textarea></div></div>`;
    $('#cand-notes').addEventListener('change', async (ev) => { try { await api('cand_maj', { id, notes: ev.target.value }); toast('Note enregistrée'); } catch (e) { toast('Erreur : ' + e.message); } });
    const no = $('#cand-no');
    if (no) no.addEventListener('click', async () => { try { await api('cand_maj', { id, statut: c.statut === 'refusee' ? 'nouvelle' : 'refusee' }); loadCand(id); } catch (e) { toast('Erreur : ' + e.message); } });
    const ok = $('#cand-ok');
    if (ok) ok.addEventListener('click', async () => {
      if (!confirm(`Créer l'apporteur ${c.prenom} ${c.nom} ? Son code et son mot de passe seront générés.`)) return;
      try {
        const r = await api('cand_accepter', { id, date_debut: $('#cand-debut').value });
        location.hash = 'ap/' + r.id; setTimeout(() => showAcces(r.code, r.mdp, c.prenom), 700); toast('Apporteur créé : ' + r.code);
      } catch (e) { toast('Erreur : ' + e.message); }
    });
  }


  // ---------------- Application « Ma compta » (codes d'accès clients) ----------------
  let cpData = null;
  const cpMsg = (prenom, societe, code, jusqua) => `Bonjour ${prenom || ''},\n\nBonne nouvelle : en tant que client LLC Facile, vous avez accès gratuitement à « Ma compta », notre application pour suivre la comptabilité de ${societe} : vos ventes, vos dépenses et toutes vos factures (photo ou PDF), au même endroit.\n\n👉 https://llcfacile.com/compta\nVotre code d'accès : ${code}\nAccès offert jusqu'au ${fdate(jusqua)}.\n\nAstuce : sur ordinateur ou téléphone, vous pouvez l'installer comme une application (bouton « Installer » dans l'onglet Comptable).\nEn fin d'année, un clic suffit pour envoyer le dossier complet à votre comptable.\n\nGardez ce code pour vous.` + SIGN;
  function cpShow(row, code) {
    const msg = cpMsg(row.prenom, row.societe, code, row.acces_jusqua);
    const tel = String(row.telephone || '').replace(/[^\d]/g, '');
    $('#cp-new').innerHTML = `<div class="panel" style="border-color:#E8A33D"><h2>Code d'accès de ${esc(row.societe)}</h2>
      <p style="font:700 22px ui-monospace,Consolas,monospace;letter-spacing:.05em" dir="ltr">${esc(code)}</p>
      <p class="hint">Ce code ne sera plus affiché : envoyez-le maintenant.</p><div class="msg-body" style="white-space:pre-wrap;background:#F4F2EE;border-radius:10px;padding:12px;font-size:14px">${esc(msg)}</div>
      <div class="doc-btns" style="margin-top:10px"><button type="button" class="btn btn-gold" id="cp-copy">Copier le message</button>${tel ? `<a class="btn btn-line" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(msg)}">Envoyer sur WhatsApp</a>` : ''}</div></div>`;
    $('#cp-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(msg); toast('Message copié'); } catch (e) { toast('Copie impossible'); } });
    window.scrollTo(0, 0);
  }
  function cpRender() {
    const q = ($('#cp-q').value || '').toLowerCase();
    const today = new Date().toISOString().slice(0, 10);
    const rows = cpData.comptes.filter(c => !q || [c.societe, c.prenom, c.nom, c.reference, c.email].some(x => String(x || '').toLowerCase().includes(q)));
    $('#cp-rows').innerHTML = rows.length ? rows.map(c => {
      const fin = String(c.acces_jusqua).slice(0, 10), exp = fin < today;
      return `<tr data-cp="${c.id}"><td><b>${esc(c.societe)}</b><span class="sub">${esc([c.prenom, c.nom].filter(Boolean).join(' '))}${c.reference ? ` · <a href="#d/${esc(c.reference)}">${esc(c.reference)}</a>` : ''}${c.actif ? '' : ' · <b style="color:#B5452F">désactivé</b>'}</span></td>
        <td>${c.operations} opération${c.operations > 1 ? 's' : ''} · ${c.pieces} facture${c.pieces > 1 ? 's' : ''}<span class="sub">${c.derniere_connexion ? 'vu le ' + fdate(c.derniere_connexion, true) : 'jamais connecté'}${c.comptable ? ' · 👤 comptable invité' : ''}</span></td>
        <td><input type="date" value="${fin}" data-cpd="${c.id}" aria-label="Accès jusqu'au"> ${exp ? '<span class="tag t-annulee">Terminé</span>' : ''}<div style="margin-top:4px"><button type="button" class="btn-link" data-cpy="${c.id}">+1 an</button></div></td>
        <td dir="ltr">…${esc(c.code_indice)}</td>
        <td style="white-space:nowrap"><button type="button" class="btn btn-gold" style="padding:6px 12px;font-size:13px;margin-bottom:4px" data-cpo="${c.id}">Ouvrir l'application</button><br><button type="button" class="btn-link" data-cpc="${c.id}">Nouveau code</button><br><button type="button" class="btn-link" data-cpa="${c.id}">${c.actif ? 'Désactiver' : 'Réactiver'}</button></td></tr>`;
    }).join('') : '<tr><td colspan="5" class="empty">Aucun accès pour le moment.</td></tr>';
    $('#cp-sans').innerHTML = cpData.sans_acces.length ? cpData.sans_acces.map(c => `<tr><td>${esc(c.prenom)} ${esc(c.nom)}<span class="sub">${esc(c.reference)} · ${esc(NOMS[c.formule] || c.formule)}</span></td>
      <td>${esc([c.nom_retenu || c.nom_societe_1, c.suffixe].filter(Boolean).join(' '))}</td><td><button type="button" class="btn btn-gold" data-cpn="${esc(c.reference)}">Créer l'accès</button></td></tr>`).join('')
      : '<tr><td colspan="3" class="empty">Tous les clients payés ont leur accès.</td></tr>';
  }
  async function loadCompta() { cpData = await api('compta_liste'); cpRender(); }
  async function cpMaj(id, data, msg) { try { await api('compta_maj', { id, ...data }); toast(msg); await loadCompta(); } catch (e) { toast('Erreur : ' + e.message); } }
  $('#cp-q').addEventListener('input', () => cpData && cpRender());
  $('#v-compta').addEventListener('change', (e) => { const d = e.target.dataset.cpd; if (d) cpMaj(d, { acces_jusqua: e.target.value }, 'Date de fin enregistrée'); });
  $('#v-compta').addEventListener('click', async (e) => {
    const t = e.target, find = (id) => cpData.comptes.find(c => c.id === id);
    if (t.dataset.cpy) {
      const c = find(t.dataset.cpy); const base = String(c.acces_jusqua).slice(0, 10), today = new Date().toISOString().slice(0, 10);
      const d = new Date((base > today ? base : today) + 'T12:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() + 1);
      return cpMaj(c.id, { acces_jusqua: d.toISOString().slice(0, 10) }, 'Accès prolongé d’un an');
    }
    if (t.dataset.cpo) {
      const w = window.open('about:blank', '_blank');
      try { const r = await api('compta_ouvrir', { id: t.dataset.cpo }); if (w) w.location = `/compta/#j=${r.jeton}`; else location.href = `/compta/#j=${r.jeton}`; }
      catch (x) { if (w) w.close(); toast('Erreur : ' + x.message); }
      return;
    }
    if (t.dataset.cpa) { const c = find(t.dataset.cpa); return cpMaj(c.id, { actif: !c.actif }, c.actif ? 'Accès désactivé' : 'Accès réactivé'); }
    if (t.dataset.cpc) {
      const c = find(t.dataset.cpc);
      if (!confirm(`Créer un nouveau code pour ${c.societe} ? L'ancien ne marchera plus.`)) return;
      try { const r = await api('compta_code', { id: c.id }); cpShow(c, r.code); } catch (x) { toast('Erreur : ' + x.message); }
      return;
    }
    if (t.dataset.cpn) {
      t.disabled = true;
      try {
        const r = await api('compta_creer', { reference: t.dataset.cpn });
        await loadCompta(); const c = cpData.comptes.find(x => x.id === r.id); cpShow(c, r.code); toast('Accès créé');
      } catch (x) { toast(x.message === 'deja' ? 'Ce client a déjà un accès' : 'Erreur : ' + x.message); t.disabled = false; }
    }
  });
  $('#cpn-go').addEventListener('click', async () => {
    const v = { societe: $('#cpn-societe').value.trim(), prenom: $('#cpn-prenom').value.trim(), nom: $('#cpn-nom').value.trim(), telephone: $('#cpn-tel').value.trim(), devise: $('#cpn-dev').value };
    if (!v.societe) return toast('Indiquez le nom de la société');
    try {
      const r = await api('compta_creer', v);
      ['societe', 'prenom', 'nom', 'tel'].forEach(k => { $('#cpn-' + k).value = ''; });
      await loadCompta(); cpShow(cpData.comptes.find(x => x.id === r.id), r.code); toast('Accès créé');
    } catch (x) { toast('Erreur : ' + x.message); }
  });

  // ---------------- Vente payée en espèces ----------------
  // Prix [EUR, MAD, CHF] (mêmes chiffres que PRIX / REMISE / ITIN de la fonction llcfacile-commande)
  const CA_PRIX = { ultimate: [499, 5390, 479], ultimate_launch: [699, 7590, 669], premium: [999, 10850, 959], ultimate_nm: [399, 4310, 385], launch_nm: [549, 5930, 525], premium_nm: [799, 8630, 765] };
  const CA_REMISE = { ultimate_launch: [629, 6830, 602], premium: [899, 9770, 863], premium_nm: [719, 7770, 689] };
  const CA_ITIN = [249, 2690, 239];
  const caIdx = () => ({ EUR: 0, MAD: 1, CHF: 2 })[$('#ca-devise').value] ?? 0;
  function caPrix() {
    const f = $('#ca-formule').value, i = caIdx(), dev = $('#ca-devise').value, itin = $('#ca-itin').value === '1' ? CA_ITIN[i] : 0;
    const normal = CA_PRIX[f][i] + itin, remise = CA_REMISE[f] ? CA_REMISE[f][i] + itin : null;
    const total = remise ?? normal;
    $('#ca-total').value = total; $('#ca-recu').value = total;
    $('#ca-prixinfo').textContent = remise ? `Prix payé en une fois (−10 %) : ${remise} ${dev} · prix normal : ${normal} ${dev}${itin ? ' (ITIN compris)' : ''}. Modifiez le prix total si besoin.` : `Prix : ${normal} ${dev}${itin ? ' (ITIN compris)' : ''}. Modifiez le prix total si besoin.`;
  }
  let caReady = false;
  async function loadCash() {
    if (!caReady) {
      caReady = true;
      ['#ca-formule', '#ca-devise', '#ca-itin'].forEach(sel => $(sel).addEventListener('change', caPrix));
      $('#ca-go').addEventListener('click', caSave);
    }
    if (!$('#ca-date').value) $('#ca-date').value = new Date().toISOString().slice(0, 10);
    if (!$('#ca-total').value) caPrix();
    try {
      const d = await api('ap_liste');
      const cur = $('#ca-ap').value;
      $('#ca-ap').innerHTML = '<option value="">Aucun</option>' + d.apporteurs.filter(a => a.actif).map(a => `<option value="${esc(a.id)}">${esc(a.prenom || '')} ${esc(a.nom || '')} (${esc(a.code)})</option>`).join('');
      $('#ca-ap').value = cur;
    } catch (e) { /* la liste des apporteurs est facultative */ }
  }
  async function caSave() {
    const v = (id) => $('#ca-' + id).value.trim();
    const data = {
      formule: v('formule'), devise: v('devise'), option_itin: v('itin') === '1', montant_total: Number(v('total')), montant_recu: Number(v('recu')),
      date_paiement: v('date'), recu_par: v('par'), apporteur_id: v('ap'),
      civilite: v('civilite'), prenom: v('prenom'), nom: v('nom'), telephone: v('tel'), email: v('email'), date_naissance: v('dn'),
      nationalite: v('nat'), pays_residence: v('pays'), ville: v('ville'), adresse: v('adresse'), code_postal: v('cp'), langue: v('langue'),
      nom_societe_1: v('soc1'), nom_societe_2: v('soc2'), nom_societe_3: v('soc3'), suffixe: v('suffixe'), activite: v('activite'),
      accepte_cgv: v('cgv') === '1', description_activite: v('desc'), notes: v('notes'),
    };
    if (!data.prenom || !data.nom || !data.telephone || !data.nom_societe_1) return toast('Prénom, nom, téléphone et nom de la société sont obligatoires');
    if (!data.montant_total || !data.montant_recu) return toast('Indiquez le prix total et le montant reçu');
    const btn = $('#ca-go'); btn.disabled = true;
    try {
      const { data: { session } } = await sb.auth.getSession();
      const res = await fetch(SB_URL + '/functions/v1/llcfacile-cash', { method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token, apikey: SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'cash_creer', ...data }) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || 'erreur');
      toast(r.complet ? 'Vente enregistrée : dossier payé' : 'Vente enregistrée : acompte reçu');
      $$('#v-cash input:not([type=date]), #v-cash textarea').forEach(el => { if (el.id !== 'ca-pays') el.value = ''; });
      caPrix();
      location.hash = 'd/' + r.reference;
    } catch (e) { toast('Erreur : ' + e.message); }
    finally { btn.disabled = false; }
  }

  // ---------------- Application « Gestion Conciergerie » (fonction llcfacile-conciergerie) ----------------
  let cgData = [];
  async function cgApi(action, data = {}) {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(SB_URL + '/functions/v1/llcfacile-conciergerie', { method: 'POST', headers: { Authorization: 'Bearer ' + (session?.access_token || ''), apikey: SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ action, ...data }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.message || d.error || 'erreur'), { code: r.status });
    return d;
  }
  function cgShow(c, code) {
    const msg = `Bonjour ${c.prenom || ''},\n\nVoici votre accès à « Gestion Conciergerie » pour ${c.societe} : vos biens, vos réservations, votre équipe et l'argent des propriétaires, au même endroit.\n\n👉 https://llcfacile.com/conciergerie/\nVotre code d'accès : ${code}\nAccès jusqu'au ${fdate(c.acces_jusqua)}.\n\nGardez ce code pour vous. Vos employés auront chacun leur propre lien, à créer dans « Équipe ».` + SIGN;
    const n = String(c.telephone || '').replace(/\D/g, '').replace(/^00/, '').replace(/^0/, '212');
    $('#cg-new').innerHTML = `<div class="panel"><h2>Code de ${esc(c.societe)} : ${esc(code)}</h2><p class="hint">Affiché une seule fois. Envoyez-le maintenant.</p><textarea rows="9" readonly style="width:100%" aria-label="Message">${esc(msg)}</textarea><div class="doc-btns" style="margin-top:10px">${n ? `<a class="btn btn-gold" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${encodeURIComponent(msg)}">Envoyer sur WhatsApp</a>` : ''}<button type="button" class="btn btn-line" data-cgcopy>Copier le message</button></div></div>`;
    window.scrollTo(0, 0);
  }
  async function loadConciergerie() {
    cgData = (await cgApi('admin_liste')).comptes;
    $('#cg-rows').innerHTML = cgData.map(c => `<tr><td><b>${esc(c.societe)}</b><span class="sub">${esc([c.prenom, c.telephone].filter(Boolean).join(' · '))}${c.actif ? '' : ' · désactivé'}</span></td><td>${c.biens} bien${c.biens > 1 ? 's' : ''} · ${c.reservations} réservation${c.reservations > 1 ? 's' : ''}<span class="sub">${c.derniere_connexion ? 'vu le ' + fdate(c.derniere_connexion, true) : 'jamais connecté'}</span></td><td><input type="date" value="${esc(String(c.acces_jusqua).slice(0, 10))}" data-cgd="${c.id}" aria-label="Accès jusqu'au"></td><td>…${esc(c.code_indice)}</td><td><div class="doc-btns"><button type="button" class="btn btn-line" data-cgo="${c.id}">Ouvrir</button><button type="button" class="btn btn-line" data-cgc="${c.id}">Nouveau code</button><button type="button" class="btn btn-line" data-cga="${c.id}">${c.actif ? 'Désactiver' : 'Réactiver'}</button></div></td></tr>`).join('') || '<tr><td colspan="5">Aucun client pour le moment.</td></tr>';
  }
  $('#v-conciergerie').addEventListener('change', async (e) => { const id = e.target.dataset.cgd; if (!id) return; try { await cgApi('admin_maj', { id, acces_jusqua: e.target.value }); toast('Date de fin enregistrée'); } catch (x) { toast('Erreur : ' + x.message); } });
  $('#v-conciergerie').addEventListener('click', async (e) => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    try {
      if (t.id === 'cg-go') { if (!$('#cg-societe').value.trim()) return toast('Indiquez le nom de la société'); const r = await cgApi('admin_creer', { societe: $('#cg-societe').value, prenom: $('#cg-prenom').value, telephone: $('#cg-tel').value, devise: $('#cg-dev').value }); ['societe', 'prenom', 'tel'].forEach(k => { $('#cg-' + k).value = ''; }); cgShow(r.compte, r.code); await loadConciergerie(); }
      else if ('cgcopy' in d) { await navigator.clipboard.writeText($('#cg-new textarea').value); toast('Message copié'); }
      else if (d.cgo) { const w = window.open('', '_blank'); try { const r = await cgApi('admin_ouvrir', { id: d.cgo }); const u = '/conciergerie/#j=' + r.jeton; if (w) w.location = u; else location.href = u; } catch (x) { w?.close(); throw x; } }
      else if (d.cgc) { if (!confirm('Créer un nouveau code ? L\'ancien ne marchera plus.')) return; const r = await cgApi('admin_code', { id: d.cgc }); cgShow(r.compte, r.code); await loadConciergerie(); }
      else if (d.cga) { const c = cgData.find(x => x.id === d.cga); await cgApi('admin_maj', { id: c.id, actif: !c.actif }); toast(c.actif ? 'Accès désactivé' : 'Accès réactivé'); await loadConciergerie(); }
    } catch (x) { toast('Erreur : ' + x.message); }
  });

  // ---------------- Application « Gestion Voyages » (fonction llcfacile-voyages) ----------------
  let vyData = [];
  async function vyApi(action, data = {}) {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(SB_URL + '/functions/v1/llcfacile-voyages', { method: 'POST', headers: { Authorization: 'Bearer ' + (session?.access_token || ''), apikey: SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ action, ...data }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.message || d.error || 'erreur'), { code: r.status });
    return d;
  }
  function vyShow(c, code) {
    const msg = `Bonjour ${c.prenom || ''},\n\nVoici votre accès à « Gestion Voyages » pour ${c.societe} : vos départs, vos clients, vos dossiers, votre équipe et votre argent, au même endroit.\n\n👉 https://llcfacile.com/voyages/\nVotre code d'accès : ${code}\nAccès jusqu'au ${fdate(c.acces_jusqua)}.\n\nGardez ce code pour vous. Vos guides et chauffeurs auront chacun leur propre lien, à créer dans « Équipe ».` + SIGN;
    const n = String(c.telephone || '').replace(/\D/g, '').replace(/^00/, '').replace(/^0/, '212');
    $('#vy-new').innerHTML = `<div class="panel"><h2>Code de ${esc(c.societe)} : ${esc(code)}</h2><p class="hint">Affiché une seule fois. Envoyez-le maintenant.</p><textarea rows="9" readonly style="width:100%" aria-label="Message">${esc(msg)}</textarea><div class="doc-btns" style="margin-top:10px">${n ? `<a class="btn btn-gold" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${encodeURIComponent(msg)}">Envoyer sur WhatsApp</a>` : ''}<button type="button" class="btn btn-line" data-vycopy>Copier le message</button></div></div>`;
    window.scrollTo(0, 0);
  }
  async function loadVoyages() {
    vyData = (await vyApi('admin_liste')).comptes;
    $('#vy-rows').innerHTML = vyData.map(c => `<tr><td><b>${esc(c.societe)}</b><span class="sub">${esc([c.prenom, c.telephone].filter(Boolean).join(' · '))}${c.actif ? '' : ' · désactivé'}</span></td><td>${{ tourisme: 'Agence touristique', voyage: 'Agence de voyage', deux: 'Les deux métiers' }[c.metier]}<span class="sub">${c.departs} départ${c.departs > 1 ? 's' : ''} · ${c.resas} réservation${c.resas > 1 ? 's' : ''} · ${c.dossiers} dossier${c.dossiers > 1 ? 's' : ''}</span><span class="sub">${c.derniere_connexion ? 'vu le ' + fdate(c.derniere_connexion, true) : 'jamais connecté'}</span></td><td><input type="date" value="${esc(String(c.acces_jusqua).slice(0, 10))}" data-vyd="${c.id}" aria-label="Accès jusqu'au"></td><td>…${esc(c.code_indice)}</td><td><div class="doc-btns"><button type="button" class="btn btn-line" data-vyo="${c.id}">Ouvrir</button><button type="button" class="btn btn-line" data-vyc="${c.id}">Nouveau code</button><button type="button" class="btn btn-line" data-vya="${c.id}">${c.actif ? 'Désactiver' : 'Réactiver'}</button></div></td></tr>`).join('') || '<tr><td colspan="5">Aucun client pour le moment.</td></tr>';
  }
  $('#v-voyages').addEventListener('change', async (e) => { const id = e.target.dataset.vyd; if (!id) return; try { await vyApi('admin_maj', { id, acces_jusqua: e.target.value }); toast('Date de fin enregistrée'); } catch (x) { toast('Erreur : ' + x.message); } });
  $('#v-voyages').addEventListener('click', async (e) => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    try {
      if (t.id === 'vy-go') { if (!$('#vy-societe').value.trim()) return toast('Indiquez le nom de la société'); const r = await vyApi('admin_creer', { societe: $('#vy-societe').value, prenom: $('#vy-prenom').value, telephone: $('#vy-tel').value, devise: $('#vy-dev').value, metier: $('#vy-metier').value }); ['societe', 'prenom', 'tel'].forEach(k => { $('#vy-' + k).value = ''; }); vyShow(r.compte, r.code); await loadVoyages(); }
      else if ('vycopy' in d) { await navigator.clipboard.writeText($('#vy-new textarea').value); toast('Message copié'); }
      else if (d.vyo) { const w = window.open('', '_blank'); try { const r = await vyApi('admin_ouvrir', { id: d.vyo }); const u = '/voyages/#j=' + r.jeton; if (w) w.location = u; else location.href = u; } catch (x) { w?.close(); throw x; } }
      else if (d.vyc) { if (!confirm('Créer un nouveau code ? L\'ancien ne marchera plus.')) return; const r = await vyApi('admin_code', { id: d.vyc }); vyShow(r.compte, r.code); await loadVoyages(); }
      else if (d.vya) { const c = vyData.find(x => x.id === d.vya); await vyApi('admin_maj', { id: c.id, actif: !c.actif }); toast(c.actif ? 'Accès désactivé' : 'Accès réactivé'); await loadVoyages(); }
    } catch (x) { toast('Erreur : ' + x.message); }
  });

  // ---------------- Navigation ----------------
  async function route() {
    const h = location.hash.slice(1) || 'dossiers';
    try {
      if (h.startsWith('d/')) { show('v-dossier'); setNav(''); await loadDossier(h.slice(2)); }
      else if (h === 'cash') { show('v-cash'); setNav('cash'); await loadCash(); }
      else if (h === 'messages') { show('v-messages'); setNav('messages'); await loadMessages(); }
      else if (h === 'chat') { show('v-chat'); setNav('chat'); await loadChat(); }
      else if (h === 'demarches') { show('v-demarches'); setNav('demarches'); }
      else if (h === 'candidatures') { show('v-candidatures'); setNav('candidatures'); await loadCands(); }
      else if (h.startsWith('cand/')) { show('v-candidatures'); setNav('candidatures'); $('#cand-box').innerHTML = '<p class="loading">Chargement…</p>'; await loadCand(h.slice(5)); }
      else if (h === 'contrats') { show('v-contrats'); setNav('contrats'); await loadContrats(); }
      else if (h === 'compta') { show('v-compta'); setNav('compta'); $('#cp-new').innerHTML = ''; await loadCompta(); }
      else if (h === 'conciergerie') { show('v-conciergerie'); setNav('conciergerie'); $('#cg-new').innerHTML = ''; await loadConciergerie(); }
      else if (h === 'voyages') { show('v-voyages'); setNav('voyages'); $('#vy-new').innerHTML = ''; await loadVoyages(); }
      else if (h === 'documents') { show('v-documents'); setNav('documents'); await loadDocs(); }
      else if (h === 'apporteurs') { show('v-apporteurs'); setNav('apporteurs'); renderApporteurs(); await loadApList(); }
      else if (h.startsWith('ap/')) { show('v-ap'); setNav('apporteurs'); $('#ap-fiche').innerHTML = '<p class="loading">Chargement…</p>'; await loadAp(h.slice(3)); }
      else if (h === 'stats') { show('v-stats'); setNav('stats'); await loadStats(); clearInterval(stTimer); stTimer = setInterval(refreshLive, 15000); }
      else { show('v-dossiers'); setNav('dossiers'); await loadList(); }
      window.scrollTo(0, 0);
    } catch (e) {
      if (e.code === 401) boot(); else if (e.code === 403) { show('v-denied'); } else toast('Erreur : ' + e.message);
    }
  }
  async function start() {
    try { await api('moi'); } catch (e) { if (e.code === 403) { $('#admin-nav').hidden = true; return show('v-denied'); } return show('v-login'); }
    $('#admin-nav').hidden = false;
    route();
    api('cand_liste').then(d => { const n = d.candidatures.filter(c => c.statut === 'nouvelle').length; const cc = $('#cand-count'); if (cc) { cc.textContent = n; cc.hidden = !n; } }).catch(() => {});
  }
  async function boot() {
    const { data: { session } } = await sb.auth.getSession();
    $('#admin-nav').hidden = true;
    if (!session) return show('v-login');
    start();
  }
  window.addEventListener('hashchange', () => { if (!$('#admin-nav').hidden) route(); });
  boot();
}
