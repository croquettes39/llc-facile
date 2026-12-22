/* Atlas Clés : modèle de site. Aucun envoi, aucun paiement : tout reste dans la page. */
(() => {
const A = window.ATLAS, T = A.t, L = A.logements, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const V = A.lang === 'ar' ? '، ' : ', ', f = (s, ...v) => { let i = 0; return s.replace(/\{\}/g, () => v[i++]); };
const mem = { g(k) { try { return sessionStorage.getItem('atlas-' + k) } catch { return null } }, s(k, v) { try { sessionStorage.setItem('atlas-' + k, v) } catch {} } };
/* --- prix --- */
let dev = mem.g('dev') || 'MAD';
const nombre = n => Math.round(n).toLocaleString(A.lang === 'en' ? 'en-GB' : 'fr-FR').replace(/\u202f/g, '\u00a0');
const prix = n => dev === 'EUR' ? (A.lang === 'en' ? '€' + nombre(n / A.eur) : nombre(n / A.eur) + '\u00a0€') : nombre(n) + '\u00a0' + (A.lang === 'ar' ? 'درهم' : 'DH');
const P = n => `<bdi class="prix" data-mad="${n}">${prix(n)}</bdi>`;
const majPrix = () => { $$('.prix').forEach(x => x.textContent = prix(+x.dataset.mad)); $$('.dev span').forEach(x => x.classList.toggle('on', x.dataset.d === dev)); document.dispatchEvent(new Event('devise')) };
/* --- dates (clé AAAA-MM-JJ, calculs en UTC) --- */
const J = 864e5, cle = d => d.toISOString().slice(0, 10), date = k => new Date(k + 'T00:00:00Z'), plus = (k, n) => cle(new Date(+date(k) + n * J));
const n0 = new Date(), AUJ = cle(new Date(Date.UTC(n0.getFullYear(), n0.getMonth(), n0.getDate()))), nuits = (a, b) => Math.round((date(b) - date(a)) / J);
const loc = { fr: 'fr-FR', ar: 'ar-MA', en: 'en-GB' }[A.lang], dj = k => new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', timeZone: 'UTC', numberingSystem: 'latn' }).format(date(k));
const nb = (k, n) => n === 1 ? T[k + '1'] : f(T[k], n), txtNuits = n => n === 1 ? T.r_nuit1 : f(T.r_nuits, n);
/* disponibilités d'exemple : fixes pour un même jour du calendrier */
const pris = (h, k) => { const s = Math.floor(+date(k) / J), g = L.indexOf(h) * 5, c = ((s + g) % 23 + 23) % 23, d = ((s + g * 3) % 37 + 37) % 37; return c < 4 || (d > 20 && d < 24) };
const libre = (h, a, b) => { for (let k = a; k < b; k = plus(k, 1)) if (pris(h, k)) return false; return true };
const total = (h, a, b) => nuits(a, b) * h.prix + h.menage;
/* --- état partagé (adresse puis mémoire) --- */
const q = new URLSearchParams(location.search), ok = k => /^\d{4}-\d\d-\d\d$/.test(k || '') && k >= AUJ ? k : '';
const E = { a: ok(q.get('a')) || ok(mem.g('a')), b: ok(q.get('b')) || ok(mem.g('b')), p: Math.min(10, +(q.get('p') || mem.g('p')) || 2) };
if (!E.a || !E.b || E.b <= E.a) E.a = E.b = '';
const garde = () => { mem.s('a', E.a); mem.s('b', E.b); mem.s('p', E.p) }; garde();
const adr = (h, a = E.a, b = E.b, p = E.p) => `${A.base}/logements/${h.slug}` + (a && b ? `?a=${a}&b=${b}&p=${p}` : '');
/* --- calendrier --- */
function calendrier(el, h, etat, change) {
  let m = (etat.a || AUJ).slice(0, 7);
  const suiv = (x, n) => { const [y, z] = x.split('-').map(Number); return cle(new Date(Date.UTC(y, z - 1 + n, 1))).slice(0, 7) };
  const js = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(loc, { weekday: A.lang === 'ar' ? 'narrow' : 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))).slice(0, 3));
  const mois = x => { const d = date(x + '-01'), dec = (d.getUTCDay() + 6) % 7, n = nuits(x + '-01', suiv(x, 1) + '-01'); let o = `<div class="mois"><h4>${new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' }).format(d)}</h4><div class="jours">${js.map(j => `<span>${j}</span>`).join('')}${'<i></i>'.repeat(dec)}`;
    for (let i = 1; i <= n; i++) { const k = `${x}-${String(i).padStart(2, '0')}`, passe = k < AUJ, choisitFin = etat.a && !etat.b && k > etat.a, p = h && pris(h, k) && !(choisitFin && libre(h, etat.a, k)); o += `<button type="button" data-k="${k}" ${passe || p ? 'disabled' : ''} class="${passe ? 'passe ' : ''}${k === etat.a ? 'deb ' + (etat.b ? '' : 'seul ') : ''}${k === etat.b ? 'fin ' : ''}${etat.b && k > etat.a && k < etat.b ? 'dans' : ''}" aria-label="${dj(k)}${p ? ', ' + T.pris : ''}">${i}</button>` }
    return o + '</div></div>' };
  const des = () => { el.innerHTML = `<div class="cal"><button type="button" class="fl-m p" aria-label="${T.prec}" ${m <= AUJ.slice(0, 7) ? 'disabled' : ''}>‹</button>${mois(m)}${el.dataset.un ? '' : mois(suiv(m, 1))}<button type="button" class="fl-m s" aria-label="${T.suiv}">›</button></div>` };
  el.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.classList.contains('fl-m')) { m = suiv(m, b.classList.contains('p') ? -1 : 1); return des() } const k = b.dataset.k; if (!k) return;
    if (!etat.a || etat.b || k <= etat.a) { etat.a = k; etat.b = '' } else if (h && !libre(h, etat.a, k)) { etat.a = k; etat.b = '' } else etat.b = k; des(); $(`[data-k="${k}"]`, el)?.focus({ preventScroll: true }); change() };
  des(); return des;
}
/* --- fenêtres --- */
function fenetre(html, cls = '') { const d = document.createElement('dialog'); d.className = cls; d.innerHTML = html; document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) d.close() }); d.showModal(); return d }
const tete = t => `<div class="d-tete"><h2>${esc(t)}</h2><button type="button" class="x" aria-label="${T.fermer}">×</button></div>`;
/* --- entête --- */
$('.dev').onclick = () => { dev = dev === 'MAD' ? 'EUR' : 'MAD'; mem.s('dev', dev); majPrix() };
const bur = $('.burger'), nav = $('#nav'), menu = o => { nav.style.insetBlockStart = $('header').getBoundingClientRect().bottom + 'px'; nav.classList.toggle('ouvert', o); bur.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : '' };
bur.onclick = () => menu(!nav.classList.contains('ouvert')); nav.onclick = e => e.target.closest('a') && menu(false); addEventListener('keydown', e => e.key === 'Escape' && menu(false));
/* --- accueil : recherche et filtres --- */
const rech = $('#recherche');
if (rech) {
  let filtre = 'tous'; const sel = $('#ch-pers'), dates = $('#ch-dates b'), grille = $('.grille'), cartes = $$('.carte', grille); sel.value = E.p;
  const maj = () => {
    const d = E.a && E.b; dates.textContent = d ? `${dj(E.a)} – ${dj(E.b)}` : T.dates_v; let n = 0;
    cartes.forEach(c => { const h = L.find(x => x.slug === c.dataset.slug), v = h.pers >= E.p && (!d || (libre(h, E.a, E.b) && nuits(E.a, E.b) >= h.min)) && (filtre === 'tous' || (filtre === 'gueliz' ? h.q === 'gueliz' : h.eq.includes(filtre))); c.hidden = !v; n += v; c.href = adr(h);
      $('.tot', c).innerHTML = P(d ? total(h, E.a, E.b) : h.prix); $('.unite', c).textContent = d ? txtNuits(nuits(E.a, E.b)) : T.nuit });
    grille.classList.toggle('egal', n < L.length); $('.vide').hidden = n > 0; $('.compte').textContent = n ? (n === 1 ? T.l_1 : f(T.l_n, n)) + (d ? V + f(T.l_libres, dj(E.a), dj(E.b)) : '') : ''; garde() };
  const bascule = () => document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches ? document.startViewTransition(maj) : maj();
  sel.onchange = () => { E.p = +sel.value; bascule() };
  $('#ch-dates').onclick = () => { const x = { a: E.a, b: E.b }, d = fenetre(`<div class="d-corps">${tete(T.dates)}<div class="c"></div><div class="d-pied"><button type="button" class="bt nu ef">${T.effacer}</button><button type="button" class="bt va" disabled>${T.chercher}</button></div></div>`);
    const v = $('.va', d), ch = () => v.disabled = !x.b; calendrier($('.c', d), null, x, ch); ch(); v.onclick = () => { E.a = x.a; E.b = x.b; d.close(); bascule(); $('#logements').scrollIntoView() }; $('.ef', d).onclick = () => { E.a = E.b = ''; d.close(); bascule() } };
  rech.onsubmit = e => { e.preventDefault(); $('#logements').scrollIntoView() };
  $('.filtres').onclick = e => { const b = e.target.closest('button'); if (!b) return; filtre = b.dataset.f; $$('.filtres button').forEach(x => x.setAttribute('aria-pressed', x === b)); bascule() };
  maj();
}
/* --- fiche : photos --- */
const ici = L.find(h => h.slug === document.body.dataset.slug);
$$('[data-photo]').forEach(b => b.onclick = () => {
  const d = fenetre(`<button type="button" class="x" aria-label="${T.fermer}">×</button><button type="button" class="nav p" aria-label="‹">‹</button><button type="button" class="nav s" aria-label="›">›</button><div class="rail" tabindex="0">${ici.ph.map((p, i) => `<figure><img src="${A.racine}/img/${ici.slug}-${i + 1}-1400.webp" alt="${esc(p)}" loading="lazy"><figcaption>${esc(p)}, ${i + 1}/${ici.ph.length}</figcaption></figure>`).join('')}</div>`, 'photos'), r = $('.rail', d), s = document.dir === 'rtl' ? -1 : 1;
  r.scrollLeft = s * r.clientWidth * (b.dataset.photo - 1); const va = n => r.scrollBy({ left: s * n * r.clientWidth, behavior: 'smooth' }); $('.nav.p', d).onclick = () => va(-1); $('.nav.s', d).onclick = () => va(1);
  d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); va(s) } if (e.key === 'ArrowLeft') { e.preventDefault(); va(-s) } }) });
/* --- fiche : réservation --- */
const resa = $('#resa');
if (resa && ici) {
  const R = { a: E.a, b: E.b, p: Math.min(E.p, ici.pers), x: new Set() }; let alerte = '';
  if (R.b && !libre(ici, R.a, R.b)) { alerte = T.r_occupe; R.a = R.b = '' }
  resa.innerHTML = `<div class="r-haut"><b>${P(ici.prix)}</b><span>${T.nuit}</span></div><div class="c" data-un="1"></div><div class="r-pers"><span>${T.voyageurs}</span><div class="pas"><button type="button" data-n="-1" aria-label="−">−</button><b></b><button type="button" data-n="1" aria-label="+">+</button></div></div><div class="suite" aria-live="polite"></div>`;
  const calc = () => { const n = nuits(R.a, R.b), l = [[`${txtNuits(n)}`, n * ici.prix], [T.r_menage, ici.menage]]; A.extras.forEach(x => R.x.has(x.k) && l.push([x.n, x.p * (x.u === 'pers_nuit' ? n * R.p : 1)])); return { l, t: l.reduce((s, x) => s + x[1], 0), n } };
  const suite = () => { $('.pas b', resa).textContent = R.p; $$('.pas button', resa).forEach(b => b.disabled = +b.dataset.n < 0 ? R.p <= 1 : R.p >= ici.pers); const z = $('.suite', resa);
    if (!R.b) { z.innerHTML = `${alerte ? `<p class="alerte">${alerte}</p>` : ''}<p class="r-note">${T.r_choix}</p>`; return }
    const c = calc(); if (c.n < ici.min) { z.innerHTML = `<p class="alerte">${f(T.r_min, ici.min)}</p>`; return }
    z.innerHTML = `<p style="font-weight:500;margin:10px 0 2px">${T.r_extras}</p>${A.extras.map(x => `<label class="option"><input type="checkbox" value="${x.k}" ${R.x.has(x.k) ? 'checked' : ''}><span>${esc(x.n)}<small>${esc(x.d)}</small></span>${P(x.p)}</label>`).join('')}<div style="margin-top:10px">${c.l.map(x => `<div class="r-ligne"><span>${esc(x[0])}</span>${P(x[1])}</div>`).join('')}<div class="r-ligne tot"><span>${T.r_total}</span>${P(c.t)}</div></div><button type="button" class="bt go">${T.r_b}</button><p class="r-note">${T.r_sans}</p>`;
    $$('.option input', z).forEach(i => i.onchange = () => { i.checked ? R.x.add(i.value) : R.x.delete(i.value); suite(); $(`[value=${i.value}]`, z).focus() }); $('.go', z).onclick = () => tunnel(R, calc()) };
  calendrier($('.c', resa), ici, R, () => { alerte = ''; if (R.b) { E.a = R.a; E.b = R.b; garde() } suite() });
  $$('.pas button', resa).forEach(b => b.onclick = () => { R.p += +b.dataset.n; E.p = R.p; garde(); suite() }); suite();
  const barre = $('.barre'); if (barre) new IntersectionObserver(x => { barre.classList.toggle('bas', x[0].isIntersecting); $('.flot').classList.toggle('attend', x[0].isIntersecting) }).observe(resa);
}
function tunnel(R, c) {
  const S = { nom: '', tel: '', mail: '', msg: '' }, d = fenetre('<div class="d-corps"></div>', 'etroit'), z = $('.d-corps', d), rec = `<p>${esc(ici.n)}${V}${dj(R.a)} – ${dj(R.b)}${V}<b>${P(c.t)}</b></p>`;
  const champ = (k, l, t, a, r = 1) => `<label class="ch">${l}${t === 'zone' ? `<textarea name="${k}" rows="2">${esc(S[k])}</textarea>` : `<input name="${k}" type="${t}" autocomplete="${a}" value="${esc(S[k])}" ${r ? 'required' : ''}>`}</label>`;
  const un = () => { z.innerHTML = `${tete(T.b1)}${rec}<form novalidate>${champ('nom', T.nom, 'text', 'name')}${champ('tel', T.tel, 'tel', 'tel')}${champ('mail', T.mail, 'email', 'email')}${champ('msg', T.b_msg, 'zone')}<p class="note">${T.b_demo}</p><div class="d-pied"><span></span><button class="bt">${T.continuer}</button></div></form>`;
    $('form', z).onsubmit = e => { e.preventDefault(); $$('.err', z).forEach(x => x.remove()); let m; $$('input,textarea', z).forEach(i => { S[i.name] = i.value.trim(); const mal = i.required && (!i.value.trim() || !i.checkValidity()); i.classList.toggle('mal', mal); if (mal) { i.insertAdjacentHTML('afterend', `<span class="err">${T.err}</span>`); m = m || i } }); m ? m.focus() : deux() } };
  const deux = () => { z.innerHTML = `${tete(T.b2)}<p>${T.b2_p}</p><p style="margin-top:12px"><a class="lien" href="/conciergerie/contrat?demo&l=${A.lang}" target="_blank" rel="noopener">${T.b2_l}</a></p><label class="option" style="margin-top:16px"><input type="checkbox"><span>${T.b2_c}</span></label><div class="d-pied"><button type="button" class="bt nu r">${T.retour}</button><button type="button" class="bt v" disabled>${T.continuer}</button></div>`; $('input', z).onchange = e => $('.v', z).disabled = !e.target.checked; $('.r', z).onclick = un; $('.v', z).onclick = trois };
  const trois = () => { z.innerHTML = `${tete(T.b3)}<p>${T.b3_p}</p><div class="modes"><label><input type="radio" name="m" checked>${T.carte}</label><label><input type="radio" name="m">PayPal</label></div><p class="note">${T.b_demo}</p><div class="d-pied"><button type="button" class="bt nu r">${T.retour}</button><button type="button" class="bt v">${f(T.b3_b, prix(c.t))}</button></div>`; $('.r', z).onclick = deux; $('.v', z).onclick = quatre };
  const quatre = () => { const p = S.nom.split(/\s+/)[0]; z.innerHTML = `${tete(f(T.b4, p))}<p>${T.b4_p}</p><div class="grandcle" style="--c:${ici.c}"><b>${esc(ici.n)}</b>${dj(R.a)} – ${dj(R.b)}<br>${nb('pers', R.p)}</div><p style="font-weight:500">${T.b4_w}</p><p class="msgwa">${esc(f(T.b4_m, p, ici.n, dj(R.a), dj(R.b)))}</p><p><a class="lien" href="/conciergerie/?demo&l=${A.lang}" target="_blank" rel="noopener">${T.b4_g}</a></p>${A.demo ? `<a class="bt" style="width:100%;margin-top:18px" href="${A.vente}" target="_blank" rel="noopener">${T.demo_cta}</a>` : ''}` };
  un();
}
document.addEventListener('input', e => { if (e.target.classList.contains('mal')) { e.target.classList.remove('mal'); e.target.nextElementSibling?.classList.contains('err') && e.target.nextElementSibling.remove() } });
/* --- WhatsApp --- */
const whats = () => { const m = ici ? (E.a && E.b ? f(T.w_mld, ici.n, dj(E.a), dj(E.b)) : f(T.w_ml, ici.n)) : T.w_m; fenetre(`<div class="d-corps">${tete(T.w_t)}<p>${T.w_p}</p><p class="msgwa">${esc(m)}</p><a class="bt vert" style="width:100%" href="${A.vente}" target="_blank" rel="noopener">${T.demo_cta}</a></div>`, 'etroit') };
/* --- Yasmine : comprend dates, nombre, budget, envies ; répond avec les vraies données du site --- */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u0655]/g, '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[’']/g, '.').replace(/(\d)[\s\u00a0\u202f,](?=\d{3}\b)/g, '$1').replace(/\s+/g, ' ').trim().replace(/\b(une|deux|trois|quatre|cinq|six|sept|one|two|three|four|five|seven) (?=nuit|night|jour|day)/g, (_, w) => ({ une: 1, one: 1, deux: 2, two: 2, trois: 3, three: 3, quatre: 4, four: 4, cinq: 5, five: 5, six: 6, sept: 7, seven: 7 })[w] + ' ');
const MOIS = ['janvier|january|jan|يناير', 'fevrier|february|feb|فبراير', 'mars|march|مارس', 'avril|april|ابريل', 'mai|may|ماي', 'juin|june|يونيو', 'juillet|july|يوليوز', 'aout|august|غشت', 'septembre|september|sept|شتنبر', 'octobre|october|oct|اكتوبر', 'novembre|november|nov|نونبر', 'decembre|december|dec|دجنبر'].map(x => x.split('|')), TM = MOIS.flat().sort((a, b) => b.length - a.length).join('|'), im = x => MOIS.findIndex(m => m.includes(x));
const jour = (d, m) => { const y = +AUJ.slice(0, 4), k = a => { const x = new Date(Date.UTC(a, m, d)); return x.getUTCMonth() === m ? cle(x) : '' }; const a = k(y); return !a ? '' : a >= AUJ ? a : k(y + 1) };
function lireDates(s) {
  const o = '(?:er|st|nd|rd|th)?(?: of)?', sep = '\\s*(?:jusqu.au|au|a|to|until|till|and|et|حتي ل|حتي|الي|ل|-|–)\\s*'; let m, a, b;
  const paire = (d1, m1, d2, m2) => { a = jour(d1, m1); b = a && jour(d2, m2); if (b && b <= a) b = ''; };
  if (m = s.match(new RegExp(`(\\d{1,2})${o}\\s*(${TM})?${sep}(\\d{1,2})${o}\\s*(${TM})`))) paire(+m[1], im(m[2] || m[4]), +m[3], im(m[4]));
  else if (m = s.match(new RegExp(`(${TM}) (\\d{1,2})${o}${sep}(?:(${TM}) )?(\\d{1,2})`))) paire(+m[2], im(m[1]), +m[4], im(m[3] || m[1]));
  else if (m = s.match(/(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\D{1,14}(\d{1,2})\/(\d{1,2})/)) paire(+m[1], m[2] - 1, +m[3], m[4] - 1);
  else { if ((m = s.match(new RegExp(`(\\d{1,2})${o}\\s*(${TM})`)))) a = jour(+m[1], im(m[2])); else if (m = s.match(new RegExp(`(${TM}) (\\d{1,2})\\b`))) a = jour(+m[2], im(m[1])); else if (/apres.demain|after tomorrow|بعد غدا/.test(s)) a = plus(AUJ, 2); else if (/demain|tomorrow|غدا/.test(s)) a = plus(AUJ, 1); else if (/ce soir|aujourd|tonight|today|اليوم|الليله/.test(s)) a = AUJ;
    else if (/week.?end|ويكاند/.test(s)) { const j = date(AUJ).getUTCDay(); a = plus(AUJ, (5 - j + 7) % 7 + (/prochain|next|الجاي/.test(s) ? 7 : 0)); b = plus(a, 2) } else if (/nouvel an|reveillon|new year|راس العام/.test(s)) { a = jour(30, 11); b = plus(a, 3) } else if (/noel|christmas/.test(s)) { a = jour(23, 11); b = plus(a, 4) }
    if (a && !b) { m = s.match(/(\d{1,2}) ?(?:nuit|night|jour|day|ليالي|ليله|يام)/); b = plus(a, m ? +m[1] : /semaine|week\b|سيمانه/.test(s) ? 7 : 0); if (b === a) b = '' } }
  return a ? { a, b } : null }
function lire(s) {
  const r = {}, d = lireDates(s); if (d) r.d = d; let m; const mots = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, two: 2, three: 3, four: 4, five: 5, seven: 7, eight: 8, nine: 9, ten: 10, جوج: 2, ثلاثه: 3, تلاته: 3, ربعه: 4, خمسه: 5, سته: 6, تمنيه: 8, ثمنيه: 8, عشره: 10 };
  const t = s.replace(/[a-z\u0600-\u06ff]+/g, w => mots[w] ?? (/^[لبو]/.test(w) ? mots[w.slice(1)] : null) ?? w), N = '(\\d{1,2})';
  if (m = t.match(new RegExp(`${N} (?:ديال )?(?:personne|pers\\b|adulte|voyageur|people|guest|adult|person|الناس|ناس|شخص|اشخاص|ضياف|كبار)`)) || t.match(new RegExp(`(?:on est|on sera|on serait|nous sommes|nous serons|we are|we.re|we.ll be|party of|group of|a|حنا) ${N}(?! ?(?:nuit|night|h\\b|chambre|bed|dh|mad|€|/|ليالي|${TM}))\\b`))) r.p = +m[1]; else if (/couple|amoureux|كوبل/.test(s)) r.p = 2;
  if ((m = t.match(new RegExp(`${N} (?:enfant|kid|child|دراري)`))) && r.p) r.p += +m[1];
  if ((m = t.match(/(?:moins de|max(?:imum)?(?: de)?|budget(?: de)?|jusqu.a|under|below|less than|up to|اقل من|حتي ل) ?(€|eur)? ?(\d{2,5}) ?(€|eur|dh|mad|درهم)?/))) { const e = (m[1] || m[3] || '').match(/€|eur/); if (+m[2] >= 30) r.max = +m[2] * (e ? A.eur : 1) }
  r.eq = []; if (/billard|billiard|pool table|بيار/.test(s)) r.eq.push('billard'); if (/piscine|\bpool\b(?! table)|swimming|بيسين|مسبح/.test(s)) r.eq.push('piscine'); if (/jardin|garden|pelouse|جرده|حديقه/.test(s) && !/appartement du jardin/.test(s)) r.eq.push('jardin');
  if (/gueliz|gare|centre.ville|city cent|ڭليز|جيليز|لاڭار/.test(s)) r.q = 'gueliz'; else if (/agdal|mohammed vi|calme|quiet|اڭدال|اكدال|هاديه/.test(s)) r.q = 'agdal';
  r.h = L.find(h => h.noms.some(n => s.includes(norm(n)))) || L.find(h => h.noms.slice(0, 1).some(n => s.includes(norm(n).replace(/^(villa|duplex|appartement)( du)? /, '')) && !/jardin|terrasse|atlas cles/.test(s)));
  return r }
let C = {}; try { C = JSON.parse(mem.g('ctx') || '{}') } catch {}
if (E.a && E.b && !C.d) C.d = { a: E.a, b: E.b };
const infos = () => (C.eq || []).filter(e => T['f_' + e]).map(e => ' ' + T['f_' + e].toLowerCase()).join('') + (C.max ? f(A.ui.moins, prix(C.max)) : '') + (C.d && C.d.b ? f(A.ui.du, dj(C.d.a), dj(C.d.b)) : '') + (C.p ? f(A.ui.pour, nb('pers', C.p)) : '');
function cherche(l) { const d = C.d && C.d.b ? C.d : null; return l.filter(h => (!C.p || h.pers >= C.p) && (!C.max || h.prix <= C.max) && (C.eq || []).every(e => h.eq.includes(e)) && (!C.q || h.q === C.q) && (!d || (libre(h, d.a, d.b) && nuits(d.a, d.b) >= h.min))).sort((a, b) => C.p ? a.pers - b.pers || a.prix - b.prix : a.prix - b.prix) }
function repond(txt) {
  const s = norm(txt), r = lire(s), U = A.ui, cartes = l => l.slice(0, 3).map(h => h.slug); let crit; const veut = /dispo|libre|chercher?|logement|villa|appart|maison|riad|louer|reserv|available|free|looking|house|home|stay|\brent|دار|فيلا|شقه|خاوي|نقلب|نكري|نحجز|بغيت/.test(s);
  const fixe = A.chat.find(c => new RegExp(c.m).test(s));
  if (fixe && !r.d && !r.p && !r.max && !(r.h && /prix|combien|tarif|dispo|libre|price|how much|شحال|ثمن|خاوي/.test(s)) && !(r.eq.length && !/animal|chien|pet|parking|petit|chauff|heat|سخ|دافي/.test(s)) && !(r.q && veut)) return { t: fixe.r, wa: fixe.wa, lien: fixe.lien };
  if (C.d && !C.d.b) { const m = s.match(/(\d{1,2}) ?(?:nuit|night|jour|day|ليالي|ليله|يام)/), j = s.match(/^(?:le |the |نهار )?(\d{1,2})$/); if (r.d && !r.d.b && r.d.a > C.d.a) r.d = { a: C.d.a, b: r.d.a }; else if (!r.d && m) r.d = { a: C.d.a, b: plus(C.d.a, +m[1]) }; else if (!r.d && j) { const x = C.d.a.slice(0, 8) + j[1].padStart(2, '0'); if (x > C.d.a) r.d = { a: C.d.a, b: x } } }
  crit = r.d || r.p || r.max || r.eq.length || r.q;
  const tarif = /prix|combien|tarif|price|how much|cost|شحال|ثمن/.test(s);
  if (r.p > 10) return { t: U.trop, wa: 1 };
  if (r.d) C.d = r.d; if (r.p) C.p = r.p; if (r.max) C.max = r.max; if (r.q) C.q = r.q; if (r.eq.length) C.eq = r.eq; mem.s('ctx', JSON.stringify(C));
  if (C.d?.b) { E.a = C.d.a; E.b = C.d.b } if (C.p) E.p = C.p; garde();
  if (C.d && !C.d.b && r.d) return { t: f(U.q_fin, dj(C.d.a)) };
  const h = r.h || (ici && (r.d || /prix|combien|tarif|dispo|libre|price|how much|cost|available|free|شحال|ثمن|خاوي/.test(s)) && !r.eq.length && !r.max && !r.q ? ici : null);
  if (h) { if (!C.d?.b) return { t: f(U.prix, h.n, prix(h.prix), prix(h.menage)), l: [h.slug] }; const { a, b } = C.d; if (nuits(a, b) < h.min) return { t: f(U.mini, h.n, h.min), l: [h.slug] }; if (libre(h, a, b)) return { t: (tarif ? f(U.tarif, h.n, prix(h.prix)) : '') + f(U.libre, h.n, dj(a), dj(b), prix(total(h, a, b))), l: [h.slug] }; const o = cherche(L.filter(x => x !== h)); return { t: (tarif ? f(U.tarif, h.n, prix(h.prix)) : '') + f(U.occupe, h.n), l: cartes(o.length ? o : L.filter(x => x !== h && libre(x, a, b))) } }
  if (crit || veut || /prix|tarif|combien|price|how much|شحال|ثمن/.test(s)) {
    if (!crit && !C.d && !C.p) return { t: U.q_dates, l: cartes(cherche(L)) };
    let l = cherche(L); if (!l.length) { const v = { ...C }; if (!r.eq.length) delete C.eq; if (!r.max) delete C.max; if (!r.q) delete C.q; l = cherche(L); if (!l.length) C = v } if (l.length) return { t: f(U.trouve, infos()), l: cartes(l) };
    if (r.eq.length && C.d) { const d = C.d; delete C.d; const o = cherche(L); C.d = d; if (o.length === 1) { const e0 = C.eq; delete C.eq; l = cherche(L); C.eq = e0; const t = f(U.occupe, o[0].n); delete C.eq; mem.s('ctx', JSON.stringify(C)); return { t, l: cartes(l) } } }
    const sv = { ...C }; for (const k of ['q', 'max', 'eq']) { delete C[k]; l = cherche(L); if (l.length) break } const t = l.length ? f(U.rien, infos()) : f(U.complet, infos()); C = sv; delete C.max; delete C.q; delete C.eq; mem.s('ctx', JSON.stringify(C)); return { t, l: cartes(l), wa: !l.length } }
  if (fixe) return { t: fixe.r, wa: fixe.wa, lien: fixe.lien };
  return { t: U.sais_pas, wa: 1 } }
window.ATLAS_TEST = { repond, oublie: () => { C = {} }, lireDates: s => lireDates(norm(s)) };
let chat; const fil0 = JSON.parse(mem.g('fil') || '[]');
function ouvreChat() {
  if (chat) { chat.hidden = false; $('.flot').hidden = true; $('.flot').style.display = 'none'; $('input', chat).focus(); return }
  chat = document.createElement('section'); chat.className = 'chat'; chat.setAttribute('role', 'dialog'); chat.setAttribute('aria-label', T.y_n);
  chat.innerHTML = `<div><span><b>${T.y_n}</b><small>${T.y_s}</small></span><button type="button" class="x" aria-label="${T.fermer}">×</button></div><div class="fil" aria-live="polite"></div><div class="puces">${A.ui.puces.map(p => `<button type="button">${esc(p)}</button>`).join('')}</div><form><input aria-label="${T.y_ph}" placeholder="${T.y_ph}" autocomplete="off" maxlength="400" enterkeyhint="send"><button class="bt">${T.y_env}</button></form>`;
  document.body.append(chat); const z = $('.fil', chat), bas = () => z.scrollTop = z.scrollHeight;
  const met = m => { const p = document.createElement('p'); p.className = m.v ? 'v' : 'y'; p.dir = 'auto'; p.textContent = m.t; z.append(p); (m.l || []).forEach(s => { const h = L.find(x => x.slug === s), d = m.a && m.b && libre(h, m.a, m.b); z.insertAdjacentHTML('beforeend', `<a class="mini" href="${d ? adr(h, m.a, m.b, Math.min(m.p || 2, h.pers)) : adr(h, '', '')}"><img src="${A.racine}/img/${s}-1-640.webp" alt=""><span><b>${esc(h.n)}</b>${nb('ch', h.ch)}${V}${nb('pers', h.pers)}<br><strong>${d ? f(A.ui.total, P(total(h, m.a, m.b))) : P(h.prix) + ' ' + T.nuit}</strong></span></a>`) });
    if (m.wa) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bt vert'; b.textContent = T.w_t; b.onclick = whats; z.append(b) } if (m.lien) z.insertAdjacentHTML('beforeend', `<a class="bt" href="${A.prop}">${T.po_b}</a>`) };
  const ajoute = m => { fil0.push(m); mem.s('fil', JSON.stringify(fil0.slice(-30))); met(m); bas() };
  const envoie = t => { t = t.trim(); if (!t) return; $('.puces', chat).hidden = true; $('.puces', chat).style.display = 'none'; ajoute({ v: 1, t }); z.insertAdjacentHTML('beforeend', '<p class="y tape"><i></i><i></i><i></i></p>'); bas(); setTimeout(() => { $('.tape', z)?.remove(); const r = repond(t); ajoute({ ...r, a: C.d?.b ? C.d.a : '', b: C.d?.b || '', p: C.p }) }, 550) };
  met({ t: A.ui.bonjour }); fil0.forEach(met); bas(); if (fil0.length) $('.puces', chat).style.display = 'none';
  $('.x', chat).onclick = () => { chat.hidden = true; $('.flot').hidden = false; $('.flot').style.display = ''; mem.s('ouvert', ''); $('.b-chat').focus() }; $('.puces', chat).onclick = e => e.target.matches('button') && envoie(e.target.textContent);
  $('form', chat).onsubmit = e => { e.preventDefault(); const i = $('input', chat); envoie(i.value); i.value = '' }; chat.addEventListener('keydown', e => e.key === 'Escape' && $('.x', chat).click()); $('.flot').style.display = 'none'; if (matchMedia('(min-width:701px)').matches) $('input', chat).focus() }
document.addEventListener('click', e => { const b = e.target.closest('[data-ouvre]'); if (b) b.dataset.ouvre === 'wa' ? whats() : ouvreChat() });
/* --- propriétaires --- */
const ip = $('#i-prix'); if (ip) { const nn = $('#i-nuits'), c = () => { const r = ip.value * nn.value, v = r * .8; $('#o-prix').textContent = prix(+ip.value); $('#o-nuits').textContent = nn.value; $('#r-vous').textContent = prix(v); $('#r-an').textContent = f(T.pr_an, prix(v * 12)); $('#r-rec').textContent = prix(r); $('#r-com').textContent = prix(r - v) }; ip.oninput = nn.oninput = c; document.addEventListener('devise', c); c();
  $('#f-prop').onsubmit = e => { e.preventDefault(); let m; $$('.err', e.target).forEach(x => x.remove()); $$('input', e.target).forEach(i => { const mal = !i.value.trim(); i.classList.toggle('mal', mal); if (mal) { i.insertAdjacentHTML('afterend', `<span class="err">${T.err}</span>`); m = m || i } }); $('.ok', e.target).hidden = !!m; m && m.focus() } }
majPrix();
if (rech) { const fl = $('.flot'), v = () => fl.classList.toggle('attend', scrollY < 260); addEventListener('scroll', v, { passive: true }); v() }
})();
