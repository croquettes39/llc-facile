/* LLC Facile — menu mobile, choix de devise, formulaire de commande */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lang = document.documentElement.lang;

  // Menu mobile
  const burger = $('.burger'), menu = $('#menu');
  if (burger && menu) burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // Menus déroulants (Offres, Infos) : clic pour ouvrir/fermer, clic ailleurs ou Échap pour fermer
  const dds = $$('.dd');
  const closeDd = (except) => dds.forEach(d => { if (d !== except) { d.classList.remove('open'); $('.dd-b', d).setAttribute('aria-expanded', 'false'); } });
  dds.forEach(d => {
    const b = $('.dd-b', d);
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const open = !d.classList.contains('open');
      closeDd(d);
      d.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  document.addEventListener('click', (ev) => { if (!ev.target.closest('.dd')) closeDd(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeDd(); });

  // Devise (EUR / MAD / CHF), mémorisée pour le visiteur
  // Darija : toujours en dirhams à l'arrivée. Le choix du visiteur est retenu par langue.
  const CUR_KEY = 'llcf-cur-' + lang;
  let cur = (lang === 'ar' || document.querySelector('[data-cur-default="MAD"]')) ? 'MAD' : 'EUR';
  try { const sv = localStorage.getItem(CUR_KEY); if (['EUR', 'MAD', 'CHF'].includes(sv)) cur = sv; } catch (e) { /* stockage indisponible */ }
  const setCur = (c) => {
    cur = c;
    try { localStorage.setItem(CUR_KEY, c); } catch (e) { /* rien */ }
    $$('.cur button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cur === c ? 'true' : 'false'));
    $$('.price[data-eur]').forEach(p => { p.textContent = p.dataset[c.toLowerCase()] || p.dataset.eur; });
    const dv = $('#order [name=devise]'); if (dv) dv.value = c;
    updateTotal();
  };
  $$('.cur button').forEach(b => b.addEventListener('click', () => setCur(b.dataset.cur)));

  // Formulaire de commande
  const form = $('#order');
  // Codes courts, faciles à dire en live, remplacés par le vrai code apporteur (l'ancien code marche toujours)
  const CODES_COURTS = { KATIA: 'KATIA-JWJY' };
  const vraiCode = (c) => { const k = String(c || '').trim().toUpperCase(); return CODES_COURTS[k] || k; };
  // Code conseiller transmis dans le lien (?code=…) par un apporteur d'affaires
  try {
    const code = new URLSearchParams(location.search).get('code') && vraiCode(new URLSearchParams(location.search).get('code'));
    const inp = form && $('[name=code_apporteur]', form);
    if (code && inp) { inp.value = code.toUpperCase().slice(0, 40); localStorage.setItem('llcf-code-ap', inp.value); }
    else if (inp) { const sv = localStorage.getItem('llcf-code-ap'); if (sv) inp.value = sv; }
  } catch (e) { /* rien */ }
  const i18n = (() => { try { return JSON.parse($('#i18n').textContent); } catch (e) { return {}; } })();
  function updateTotal() {
    if (!form) return;
    const f = $('[name=formule]:checked', form);
    if (!f) return;
    const itin = $('[name=option_itin]', form).checked;
    const base = Number(f.dataset[cur.toLowerCase()] || f.dataset.eur);
    let itinP = { EUR: 249, MAD: 2690, CHF: 239 };
    try { itinP = JSON.parse(f.dataset.itin) || itinP; } catch (e) { /* défaut */ }
    const add = itin ? (itinP[cur] || 0) : 0;
    const fmt = (v) => { const s = Number(v).toLocaleString('fr-FR').replace(/\s/g, ' '); return cur === 'EUR' ? s + ' €' : s + ' ' + cur; };
    // Paiement en 2 fois (Ultimate Launch et Premium) : acompte aujourd'hui, solde avant la livraison de la boutique
    let SP = {}; try { SP = JSON.parse($('#split-data').textContent); } catch (e) { /* rien */ }
    const pm = $('#paymode'), sp = SP[f.value];
    if (pm) pm.hidden = !sp;
    if (!sp) { const u = $('[name=paiement_mode][value=unique]', form); if (u) u.checked = true; }
    const deux = !!sp && $('[name=paiement_mode][value=deux_fois]', form).checked;
    // -10 % si la formule est payée en une fois (Ultimate Launch, Premium, Premium Nouveau-Mexique)
    const once = sp && sp.o ? sp.o[cur] : base;
    if (sp) {
      $('#pm-1-d').textContent = fmt(once + add) + (sp.o ? ' ' + (i18n.pm_once || '(-10 %)') : '');
      $('#pm-2-d').textContent = String(i18n.pm_2d || '{a} + {b}').replace('{a}', fmt(sp.a[cur] + add)).replace('{b}', fmt(sp.b[cur]));
    }
    const lab = $('#total-label');
    if (lab) lab.textContent = deux ? lab.dataset.today : lab.dataset.full;
    $('#total').textContent = fmt(deux ? sp.a[cur] + add : once + add);
    // Stripe encaisse en euros : on affiche aussi le montant réellement débité
    if (cur !== 'EUR') {
      const eur = (deux ? sp.a.EUR : (sp && sp.o ? sp.o.EUR : Number(f.dataset.eur))) + (itin ? (itinP.EUR || 0) : 0);
      $('#total').textContent += ` (${eur} € ${i18n.eur_card || 'par carte'})`;
    }
  }

  // Offres limitées dans le temps (data-until="AAAA-MM-JJ", dernier jour inclus) : retirées après la date
  document.querySelectorAll('[data-until]').forEach(el => {
    if (new Date() > new Date(el.dataset.until + 'T23:59:59')) el.remove();
  });

  if (form) {
    const qp = new URLSearchParams(location.search).get('formule');
    const pre = qp && $(`[name=formule][value="${CSS.escape(qp)}"]`, form);
    if (pre) pre.checked = true;
    $$('[name=formule], [name=option_itin], [name=paiement_mode]', form).forEach(el => el.addEventListener('change', updateTotal));

    // Associés
    const box = $('#partners'), rows = $('#partner-rows'), tpl = $('#partner-tpl');
    const addRow = () => {
      const r = tpl.content.firstElementChild.cloneNode(true);
      $('button', r).addEventListener('click', () => { r.remove(); if (!rows.children.length) addRow(); });
      rows.appendChild(r);
    };
    $$('[name=type_associes]', form).forEach(el => el.addEventListener('change', () => {
      const many = $('[name=type_associes]:checked', form).value === 'plusieurs';
      box.hidden = !many;
      if (many && !rows.children.length) { addRow(); addRow(); }
    }));
    $('#add-partner').addEventListener('click', addRow);

    const err = $('#form-err');
    const fail = (msg, el) => {
      err.textContent = msg; err.hidden = false;
      (el || err).focus({ preventScroll: false });
      if (el) el.scrollIntoView({ block: 'center' });
    };

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      err.hidden = true;
      $$('[aria-invalid]', form).forEach(el => el.removeAttribute('aria-invalid'));

      const bad = $$('[required]', form).filter(el => el.type !== 'checkbox' && el.type !== 'radio' && el.type !== 'file' && !el.value.trim());
      bad.forEach(el => el.setAttribute('aria-invalid', 'true'));
      if (bad.length) return fail(i18n.err_req, bad[0]);
      const em = $('[name=email]', form);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) { em.setAttribute('aria-invalid', 'true'); return fail(i18n.err_email, em); }
      const file = $('[name=piece_identite]', form);
      const fl = file.files[0];
      if (!fl || fl.size > 10 * 1024 * 1024 || !/^(image\/(jpeg|png|webp|heic)|application\/pdf)$/.test(fl.type)) {
        file.setAttribute('aria-invalid', 'true'); return fail(i18n.err_file, file);
      }
      let associes = [];
      if ($('[name=type_associes]:checked', form).value === 'plusieurs') {
        associes = $$('.partner', rows).map(r => ({ nom: $('[data-k=nom]', r).value.trim(), part: Number($('[data-k=part]', r).value) }))
          .filter(a => a.nom);
        const sum = associes.reduce((s, a) => s + (a.part || 0), 0);
        if (associes.length < 2 || sum !== 100) return fail(i18n.err_share, $('[data-k=nom]', rows));
      }
      $('[name=associes]', form).value = JSON.stringify(associes);
      const cgv = $('[name=accepte_cgv]', form);
      if (!cgv.checked) return fail(i18n.err_cgv, cgv);

      const btn = $('#submit'), label = btn.innerHTML;
      btn.disabled = true; btn.textContent = i18n.sending;
      try {
        const fd = new FormData(form); fd.set('code_apporteur', vraiCode(fd.get('code_apporteur')));
        const res = await fetch(form.dataset.endpoint, { method: 'POST', body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          if (data.error === 'champs' && data.champs) {
            const el = $(`[name="${data.champs[0]}"]`, form);
            if (el) el.setAttribute('aria-invalid', 'true');
            return fail(i18n.err_req, el);
          }
          return fail(i18n.err_net);
        }
        const done = $('#done');
        $('#done-ref').textContent = data.reference;
        const wa = lang === 'ar' || $('[name=telephone]', form).value.trim().startsWith('+212') ? '212663285119' : '33780803130';
        $('#done-wa').href = `https://wa.me/${wa}?text=${encodeURIComponent(i18n.wa_ref + ' ' + data.reference)}`;
        if (data.paiement) { const p = $('#done-pay'); p.href = data.paiement; p.hidden = false; }
        else { $('#done-pay-text').hidden = true; $('#done-nopay').hidden = false; }
        if (data.paiement_itin) { const p2 = $('#done-pay-itin'); p2.href = data.paiement_itin; p2.hidden = false; $('#done-itin-text').hidden = false; }
        // Sans option ITIN : on envoie directement le client sur la page de paiement Stripe.
        // Avec l'option ITIN (deux paiements), on reste sur la page avec les deux boutons.
        if (data.paiement && !data.paiement_itin) {
          try { sessionStorage.setItem('llcf_ref', data.reference); } catch (_) {}
          btn.textContent = i18n.redirect || i18n.sending;
          location.href = data.paiement;
          return;
        }
        form.hidden = true; done.hidden = false; done.focus();
        done.scrollIntoView({ block: 'start' });
      } catch (e) {
        fail(i18n.err_net);
      } finally {
        btn.disabled = false; btn.innerHTML = label;
      }
    });
  }

  setCur(cur);
}

/* WhatsApp flottant, formulaire de contact, assistante Léa (texte + voix) */
{
  const $ = (s, r = document) => r.querySelector(s);
  const cfg = (() => { try { return JSON.parse($('#chat-i18n').textContent); } catch (e) { return null; } })();
  if (cfg) {
    const waBtn = $('.fab-wa'), waMenu = $('#wa-menu');
    waBtn.addEventListener('click', () => {
      const open = waMenu.hidden; waMenu.hidden = !open; waBtn.setAttribute('aria-expanded', String(open));
    });

    // Formulaire « Nous contacter »
    const cf = $('#contact-form');
    if (cf) cf.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const err = $('#contact-err'); err.hidden = true;
      const data = Object.fromEntries(new FormData(cf));
      if (!data.nom.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()) || !data.message.trim()) { err.hidden = false; err.focus(); return; }
      const btn = $('button[type=submit]', cf); btn.disabled = true;
      try {
        const r = await fetch(cf.dataset.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'message', lang: cf.dataset.lang, ...data }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok) throw new Error();
        cf.hidden = true; const ok = $('#contact-ok'); ok.hidden = false; ok.focus();
      } catch (e) { err.hidden = false; } finally { btn.disabled = false; }
    });

    // Formulaire « Laisser un avis » : arrive dans les messages de l'admin (sujet « avis »)
    const af = $('#avis-form'), ao = $('#avis-open');
    if (af && ao) {
      ao.addEventListener('click', () => { af.hidden = false; ao.hidden = true; ao.setAttribute('aria-expanded', 'true'); $('#a-nom').focus(); });
      af.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const err = $('#avis-err'); err.hidden = true;
        const d = Object.fromEntries(new FormData(af));
        if (!d.nom.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()) || !d.note || !d.avis.trim() || !d.accord) { err.hidden = false; err.focus(); return; }
        const btn = $('button[type=submit]', af); btn.disabled = true;
        const message = `Note : ${d.note}/5\nVille : ${d.ville.trim() || '-'}\nAccord de publication : oui\n\n${d.avis.trim()}`;
        try {
          const r = await fetch(af.dataset.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'message', lang: af.dataset.lang, sujet: 'avis', nom: d.nom, email: d.email, site_url: d.site_url, message }) });
          const x = await r.json().catch(() => ({}));
          if (!r.ok || !x.ok) throw new Error();
          af.hidden = true; const ok = $('#avis-ok'); ok.hidden = false; ok.focus();
        } catch (e) { err.hidden = false; } finally { btn.disabled = false; }
      });
    }

    // Assistante
    const chat = $('#chat'), log = $('#chat-log'), form = $('#chat-form'), input = $('#chat-input');
    const botBtn = $('.fab-bot'), voiceBtn = $('#chat-voice'), mic = $('#chat-mic'), chips = $('#chat-chips');
    const history = [];
    let session = '';
    try { session = sessionStorage.getItem('llcf-chat') || ''; } catch (e) { /* rien */ }
    if (!session) { session = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); try { sessionStorage.setItem('llcf-chat', session); } catch (e) { /* rien */ } }
    let voiceOn = true;
    try { voiceOn = localStorage.getItem('llcf-voice') !== 'off'; } catch (e) { /* rien */ }

    const linkify = (t) => {
      const div = document.createElement('div'); div.textContent = t;
      div.innerHTML = div.innerHTML
        .replace(/(https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
        .replace(/(?<![\/.])\b(llcfacile\.com(\/[a-z\-\/]*)?)/gi, (m) => `<a href="https://${m}">${m}</a>`)
        .replace(/(\+212 ?6 ?63 ?28 ?51 ?19)/g, `<a href="https://wa.me/${cfg.wa_ma}" target="_blank" rel="noopener">$1</a>`)
        .replace(/(\+33 ?7 ?80 ?80 ?31 ?30)/g, `<a href="https://wa.me/${cfg.wa_fr}" target="_blank" rel="noopener">$1</a>`);
      return div.innerHTML;
    };
    const add = (who, text, cls = '') => {
      const m = document.createElement('div'); m.className = `msg ${who} ${cls}`.trim();
      if (who === 'bot') m.innerHTML = linkify(text); else m.textContent = text;
      log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
    };

    // Voix féminine
    const synth = window.speechSynthesis;
    const FEM = /(am[eé]lie|audrey|aur[eé]lie|marie|julie|denise|hortense|virginie|c[eé]line|l[eé]a|charlotte|google fran[cç]ais|female|femme|samantha|karen|serena|sonia|libby|zira|aria|jenny|hoda|salma|laila|mariam|zariyah|fatima|amira)/i;
    const MALE = /(thomas|paul|henri|nicolas|daniel|claude|mathieu|male|homme|guy|ryan|george|naayf|hamed|tarik|jamal)/i;
    let voice = null;
    const pickVoice = () => {
      if (!synth) return;
      const want = cfg.speech.toLowerCase(), base = want.slice(0, 2);
      const vs = synth.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(base));
      voice = vs.find(v => v.lang.toLowerCase() === want && FEM.test(v.name))
        || vs.find(v => FEM.test(v.name)) || vs.find(v => !MALE.test(v.name)) || vs[0] || null;
    };
    if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }
    const speak = (text) => {
      if (!synth || !voiceOn) return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/https?:\/\/\S+/g, ''));
      u.lang = voice ? voice.lang : cfg.speech; if (voice) u.voice = voice;
      u.rate = 1; u.pitch = 1.1;
      synth.speak(u);
    };
    const setVoice = (on) => {
      voiceOn = on; voiceBtn.setAttribute('aria-pressed', String(on));
      voiceBtn.setAttribute('aria-label', on ? cfg.voice_off : cfg.voice_on);
      try { localStorage.setItem('llcf-voice', on ? 'on' : 'off'); } catch (e) { /* rien */ }
      if (!on && synth) synth.cancel();
    };
    if (!synth) voiceBtn.hidden = true; else setVoice(voiceOn);
    voiceBtn.addEventListener('click', () => setVoice(!voiceOn));

    const openChat = () => {
      chat.hidden = false; botBtn.setAttribute('aria-expanded', 'true');
      if (!log.children.length) { add('bot', cfg.hello); history.push({ role: 'assistant', content: cfg.hello }); }
      input.focus();
    };
    const closeChat = () => { chat.hidden = true; botBtn.setAttribute('aria-expanded', 'false'); if (synth) synth.cancel(); botBtn.focus(); };
    botBtn.addEventListener('click', () => (chat.hidden ? openChat() : closeChat()));
    $('#chat-close').addEventListener('click', closeChat);
    document.querySelectorAll('.open-chat').forEach(b => b.addEventListener('click', openChat));
    chat.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeChat(); });

    let busy = false;
    const ask = async (q) => {
      q = q.trim(); if (!q || busy) return;
      busy = true; chips.hidden = true; input.value = '';
      add('me', q); history.push({ role: 'user', content: q });
      const wait = add('bot', cfg.thinking, 'wait');
      // Réponse locale (base de connaissances assets/lea.js), sans IA externe
      let reply = cfg.fallback, rid = null;
      try { if (window.LEA) { const a = window.LEA.answer(q, cfg.lang); reply = a.text; rid = a.id; } } catch (e) { /* repli */ }
      await new Promise(r => setTimeout(r, 500 + Math.min(900, reply.length * 4)));
      // Journal anonyme des questions (panel admin « Questions à Léa »)
      try {
        fetch(cfg.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true,
          body: JSON.stringify({ type: 'chat_log', lang: cfg.lang, session, question: q, reponse: reply, sujet: rid || '' }) }).catch(() => {});
      } catch (e) { /* rien */ }
      wait.remove();
      add('bot', reply); history.push({ role: 'assistant', content: reply });
      speak(reply);
      busy = false; input.focus();
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
    chips.querySelectorAll('.chip-q').forEach(b => b.addEventListener('click', () => ask(b.textContent)));

    // Micro (dictée vocale) si le navigateur le permet
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      mic.hidden = false;
      let rec = null;
      mic.addEventListener('click', () => {
        if (rec) { rec.stop(); return; }
        if (synth) synth.cancel();
        rec = new SR(); rec.lang = cfg.speech; rec.interimResults = true; rec.maxAlternatives = 1;
        mic.classList.add('on'); input.placeholder = cfg.listening;
        let final = '';
        rec.onresult = (ev) => {
          let txt = '';
          for (const r of ev.results) { txt += r[0].transcript; if (r.isFinal) final = txt; }
          input.value = txt;
        };
        rec.onend = () => { mic.classList.remove('on'); input.placeholder = cfg.placeholder; rec = null; if (final) ask(final); };
        rec.onerror = () => { mic.classList.remove('on'); input.placeholder = cfg.placeholder; rec = null; };
        rec.start();
      });
    }
  }

  // Mesure d'audience anonyme (pages vues + visiteurs en ligne). Aucune donnée personnelle.
  (() => {
    if (!/llcfacile\.com$|llc-facile.*\.vercel\.app$/.test(location.hostname) || navigator.webdriver) return;
    const URL_STATS = 'https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-stats';
    const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
    const get = (st, k) => { try { let v = st.getItem(k); if (!v) { v = rid(); st.setItem(k, v); } return v; } catch (e) { return rid(); } };
    // Identifiant visiteur aléatoire, renouvelé tous les 13 mois au plus
    let v;
    try {
      const raw = JSON.parse(localStorage.getItem('llcf-vid') || 'null');
      if (raw && raw.id && Date.now() - raw.t < 395 * 864e5) v = raw.id;
      else { v = rid(); localStorage.setItem('llcf-vid', JSON.stringify({ id: v, t: Date.now() })); }
    } catch (e) { v = rid(); }
    const sid = get(sessionStorage, 'llcf-sid');
    const lg = (document.documentElement.lang || 'fr').slice(0, 2);
    const base = { v, s: sid, p: location.pathname, l: lg };
    const send = (t, extra = {}) => {
      const body = JSON.stringify({ t, ...base, ...extra });
      try { if (navigator.sendBeacon && navigator.sendBeacon(URL_STATS, body)) return; } catch (e) { /* repli */ }
      fetch(URL_STATS, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
    };
    let tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* rien */ }
    // Code pays (Vercel), mis en mémoire pour la session
    const pays = async () => {
      try { const c = sessionStorage.getItem('llcf-cc'); if (c !== null) return c; } catch (e) { /* rien */ }
      let c = '';
      try { const r = await fetch('/api/geo', { cache: 'no-store' }); c = ((await r.json()).c || '').slice(0, 2); } catch (e) { /* inconnu */ }
      try { sessionStorage.setItem('llcf-cc', c); } catch (e) { /* rien */ }
      return c;
    };
    pays().then((c) => {
      base.c = c;
      send('pv', { r: document.referrer, u: new URLSearchParams(location.search).get('utm_source') || '', tz, w: screen.width });
      setInterval(() => { if (document.visibilityState === 'visible') send('hb', { tz }); }, 25000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') send('hb', { tz }); });
    });
    addEventListener('pagehide', () => send('bye'));
  })();
}
