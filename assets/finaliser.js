/* LLC Facile — page client « finaliser » : vérifier le dossier ouvert par un conseiller, compléter, accepter les CGV, payer */
{
  const $ = (s, r = document) => r.querySelector(s);
  const root = $('#fin');
  const API = root.dataset.endpoint;
  const T = JSON.parse($('#fin-i18n').textContent);
  const q = new URLSearchParams(location.search);
  const r = q.get('r') || '', t = q.get('t') || '';
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lang = document.documentElement.lang;

  // Garder le lien personnel quand on change de langue
  document.querySelectorAll('.langs a').forEach(a => {
    const map = { fr: '/finaliser', ar: '/ar/finaliser', en: '/en/finalize' };
    if (map[a.hreflang]) a.href = map[a.hreflang] + location.search;
  });

  const bad = () => { $('#fin-loading').hidden = true; $('#fin-bad').hidden = false; };
  function showPay(d) {
    $('#fin-form').hidden = true;
    const p = $('#fin-pay'); p.hidden = false;
    if (d.paiement) { const a = $('#fin-pay-btn'); a.href = d.paiement; a.hidden = false; }
    if (d.paiement_acompte) { const a = $('#fin-pay-2x'); a.href = d.paiement_acompte; a.hidden = false; $('#fin-2x-hint').hidden = false; }
    if (d.paiement_itin) { const a = $('#fin-pay-itin'); a.href = d.paiement_itin; a.hidden = false; $('#fin-itin-hint').hidden = false; }
    p.focus();
  }

  (async () => {
    if (!r || !t) return bad();
    let d;
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'dossier_client', r, t }) });
      if (!res.ok) return bad();
      d = await res.json();
    } catch (e) { return bad(); }
    $('#fin-loading').hidden = true; $('#fin-main').hidden = false;
    const montant = lang === 'ar' ? `${d.montant_mad.toLocaleString('fr-FR')} DH (${d.montant_eur} €)` : `${d.montant_eur} €`;
    const rows = [[T.ref, d.reference], [T.client, `${d.prenom} ${d.nom}`], [T.plan, T.plans[d.formule] + (d.option_itin ? ' + ITIN' : '')], [T.amount, montant], [T.company, `${d.nom_societe_1} ${d.suffixe}`]];
    if (d.conseiller) rows.push([T.advisor, d.conseiller]);
    $('#fin-recap').innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd dir="auto">${esc(v)}</dd>`).join('');
    const f = $('#fin-form');
    ['adresse', 'code_postal', 'ville', 'nationalite'].forEach(k => { if (d[k]) f[k].value = d[k]; });
    if (d.date_naissance) f.date_naissance.value = String(d.date_naissance).slice(0, 10);
    if (d.piece_ok) $('#fin-doc-ok').hidden = false;

    const state = $('#fin-state');
    if (d.annulee) { f.hidden = true; state.hidden = false; state.innerHTML = `<p>${esc(T.cancel)}</p>`; return; }
    if ((d.paye || d.acompte_paye) && (!d.option_itin || d.itin_paye)) { f.hidden = true; state.hidden = false; state.innerHTML = `<p style="font-size:18px">${esc(T.paid)}</p>`; return; }
    if (d.finalise) showPay(d);

    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const err = $('#fin-err'); err.hidden = true;
      const miss = ['adresse', 'ville'].filter(k => !f[k].value.trim());
      miss.forEach(k => f[k].setAttribute('aria-invalid', 'true'));
      if (miss.length) { err.textContent = T.err_req; err.hidden = false; f[miss[0]].focus(); return; }
      if (!f.accepte_cgv.checked) { err.textContent = T.err_cgv; err.hidden = false; return; }
      const file = f.piece_identite.files[0];
      if (file && (file.size > 10 * 1024 * 1024 || !/^(image\/(jpeg|png|webp|heic)|application\/pdf)$/.test(file.type))) { err.textContent = T.err_file; err.hidden = false; return; }
      const fd = new FormData(f); fd.append('r', r); fd.append('t', t);
      const btn = $('#fin-submit'); const old = btn.innerHTML; btn.disabled = true; btn.textContent = T.sending;
      try {
        const res = await fetch(API, { method: 'POST', body: fd });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) {
          err.textContent = out.error === 'fichier_type' || out.error === 'fichier_taille' ? T.err_file : out.error === 'cgv' ? T.err_cgv : out.error === 'champs' ? T.err_req : T.err_net;
          err.hidden = false; return;
        }
        if (out.paiement && !out.paiement_itin && !out.paiement_acompte) { try { sessionStorage.setItem('llcf_ref', out.reference || r); } catch (_) {} btn.textContent = T.redirect || T.sending; location.href = out.paiement; return; }
        showPay(out);
      } catch (e) { err.textContent = T.err_net; err.hidden = false; }
      finally { btn.disabled = false; btn.innerHTML = old; }
    });
  })();
}
