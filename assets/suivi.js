/* LLC Facile — page client « suivi de dossier » (lien personnel ?r=<référence>&t=<jeton>) : étapes, paiement, documents */
{
  const $ = (s, r = document) => r.querySelector(s);
  const root = $('#tr');
  const API = root.dataset.endpoint;
  const T = JSON.parse($('#tr-i18n').textContent);
  const q = new URLSearchParams(location.search);
  const r = (q.get('r') || '').trim(), t = (q.get('t') || '').trim();
  const lang = document.documentElement.lang;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = lang === 'ar' ? 'ar-MA' : lang === 'en' ? 'en-GB' : 'fr-FR';
  const fdate = (d) => d ? new Date(d).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const CODE = { basic: 'b', ultimate: 'u', ultimate_launch: 'l', premium: 'p', ultimate_nm: 'u', launch_nm: 'l', premium_nm: 'p' };

  // Garder le lien personnel quand on change de langue
  document.querySelectorAll('.langs a').forEach(a => {
    const map = { fr: '/suivi', ar: '/ar/suivi', en: '/en/tracking' };
    if (map[a.hreflang]) a.href = map[a.hreflang] + location.search;
  });

  const bad = () => { $('#tr-loading').hidden = true; $('#tr-bad').hidden = false; };

  (async () => {
    if (!r || !t) return bad();
    let d;
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ r, t }) });
      d = await res.json();
      if (!res.ok || !d.ok) return bad();
    } catch (e) { return bad(); }

    $('#tr-loading').hidden = true;
    $('#tr-main').hidden = false;
    const h = $('#tr-hello'); h.textContent = `${T.hello} ${d.prenom} 👋`; h.hidden = false;

    // WhatsApp avec le numéro de dossier
    const wa = $('#tr-wa'); wa.href = `https://wa.me/${T.wa_num}?text=${encodeURIComponent(`${T.wa} ${d.reference}`)}`;

    // Infos
    const info = [
      [T.ref, `<span dir="ltr">${esc(d.reference)}</span>`],
      [T.company, d.societe ? `<span dir="ltr">${esc(d.societe)}</span>${d.nom_valide ? '' : ` <small>${esc(T.pending_name)}</small>`}` : '—'],
      [T.plan, esc(T.plans[d.formule] || d.formule)],
    ];
    if (d.date_creation) info.push([T.created, esc(fdate(d.date_creation))]);
    if (d.ein) info.push([T.ein, `<span dir="ltr">${esc(d.ein)}</span>`]);
    $('#tr-info').innerHTML = info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('');

    // Étapes
    const code = CODE[d.formule] || 'u';
    const steps = T.list.filter(([, f, itin]) => f.includes(code) && (!itin || d.option_itin));
    const done = steps.filter(([k]) => k in d.etapes).length;
    const firstTodo = steps.findIndex(([k]) => !(k in d.etapes));
    const started = d.paiement.paye || d.paiement.acompte_paye;
    const pct = steps.length ? Math.round(done / steps.length * 100) : 0;
    $('#tr-pct').textContent = `${pct} % · ${done} ${T.of} ${steps.length}`;
    const bar = $('#tr-bar'); bar.setAttribute('aria-valuenow', pct); bar.querySelector('span').style.width = pct + '%';
    $('#tr-steps').innerHTML = steps.map(([k], i) => {
      const ok = k in d.etapes;
      const now = !ok && i === firstTodo && started && d.statut !== 'annulee';
      const cls = ok ? 'ok' : now ? 'now' : 'todo';
      const tag = ok ? (d.etapes[k] ? fdate(d.etapes[k]) : T.done) : now ? T.now : T.todo;
      return `<li class="${cls}"><span class="dot" aria-hidden="true">${ok ? '✓' : ''}</span><span class="lbl">${esc(T.steps[k] || k)}</span><span class="st">${esc(tag)}</span></li>`;
    }).join('');

    // Bandeau d'état
    const ban = $('#tr-banner');
    if (d.statut === 'annulee') { ban.textContent = T.cancel; ban.className = 'alert err'; ban.hidden = false; }
    else if (d.statut === 'terminee' || 'livraison' in d.etapes) { ban.textContent = T.finished; ban.className = 'alert ok'; ban.hidden = false; }

    // Paiement
    const p = d.paiement, pay = [];
    const li = (ok, txt, extra = '') => `<li class="${ok ? 'ok' : 'todo'}"><span class="dot" aria-hidden="true">${ok ? '✓' : '…'}</span><span>${txt}${extra}</span></li>`;
    if (p.deux_fois) {
      pay.push(li(p.acompte_paye, esc(p.acompte_paye ? T.dep : T.unpaid)));
      if (p.acompte_paye) {
        if (p.solde_paye) pay.push(li(true, esc(T.bal_paid)));
        else pay.push(li(false, `<strong>${esc(T.bal)}${p.solde_montant ? ` : ${esc(p.solde_montant)} €` : ''}</strong> ${esc(T.bal_due)}`,
          p.solde_lien ? `<br><a class="btn btn-gold tr-paybtn" href="${esc(p.solde_lien)}">${esc(T.bal_btn)}</a>` : ''));
      }
    } else pay.push(li(p.paye, esc(p.paye ? T.paid : T.unpaid)));
    if (d.option_itin) pay.push(li(p.itin_paye, esc(p.itin_paye ? T.itin_paid : T.itin_due)));
    $('#tr-pay').innerHTML = pay.join('');

    // Documents
    $('#tr-docs').innerHTML = d.documents.length
      ? `<ul class="tr-docs">${d.documents.map(f => `<li><span dir="auto">${esc(f.nom)}</span><a class="btn btn-line" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(T.dl)}</a></li>`).join('')}</ul><p class="hint">${esc(T.docs_note)}</p>`
      : `<p class="hint">${esc(T.docs_none)}</p>`;
  })();
}
