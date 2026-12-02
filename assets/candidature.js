/* LLC Facile — formulaire « Je deviens apporteur d'affaires » (/devenir-apporteur) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const form = $('#cand');
  if (!form) return;
  const err = $('#cand-err');
  const MSG = {
    champs: 'Merci de remplir les champs obligatoires signalés.',
    email: 'Cette adresse e-mail ne semble pas valide.',
    conditions: 'Merci de cocher la case de validation.',
    fichier_type: 'Fichier refusé : JPG, PNG ou PDF uniquement.',
    fichier_taille: 'Fichier trop lourd : 10 Mo maximum.',
    trop: 'Trop d\'envois depuis cette connexion. Réessayez dans une heure ou écrivez-nous sur WhatsApp.',
    net: 'L\'envoi n\'a pas abouti. Vérifiez votre connexion et réessayez, ou écrivez-nous sur WhatsApp.',
  };
  const fail = (msg, el) => {
    err.textContent = msg; err.hidden = false;
    if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } else err.scrollIntoView({ block: 'center' });
  };
  form.addEventListener('input', (ev) => ev.target.removeAttribute('aria-invalid'));
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    err.hidden = true;
    for (const el of form.querySelectorAll('[required]')) {
      const empty = el.type === 'checkbox' ? !el.checked : el.type === 'file' ? !el.files.length : !el.value.trim();
      if (empty) return fail(el.type === 'checkbox' ? MSG.conditions : MSG.champs, el);
    }
    const mail = $('[name=email]', form);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) return fail(MSG.email, mail);
    for (const f of form.querySelectorAll('input[type=file]')) {
      if (f.files[0] && f.files[0].size > 10 * 1024 * 1024) return fail(MSG.fichier_taille, f);
    }
    const btn = $('#cand-submit'), label = btn.innerHTML;
    btn.disabled = true; btn.textContent = 'Envoi en cours…';
    try {
      const res = await fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) {
        const el = d.champs && d.champs[0] ? form.querySelector(`[name="${d.champs[0]}"]`) : null;
        return fail(MSG[d.error] || MSG.net, el);
      }
      form.hidden = true;
      const done = $('#cand-done'); done.hidden = false; done.focus(); done.scrollIntoView({ block: 'start' });
    } catch (e) {
      fail(MSG.net);
    } finally {
      btn.disabled = false; btn.innerHTML = label;
    }
  });
})();
