/* Sites modèles « excursions » et « agence de voyage ». Source : tools/modele-voyages/site.js (copié par build.py). Aucun envoi, aucun paiement : tout reste dans la page. */
(() => {
const A = window.SITE, T = A.t, U = A.ui, L = A.offres, EX = A.mode === 'ex', $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const V = A.lang === 'ar' ? '، ' : ', ', f = (s, ...v) => { let i = 0; return s.replace(/\{\}/g, () => v[i++]) };
const mem = { g(k) { try { return sessionStorage.getItem(A.racine + k) } catch { return null } }, s(k, v) { try { sessionStorage.setItem(A.racine + k, v) } catch {} } };
/* --- prix --- */
let dev = mem.g('dev') || 'MAD';
const nombre = n => Math.round(n).toLocaleString(A.lang === 'en' ? 'en-GB' : 'fr-FR').replace(/\u202f/g, '\u00a0');
const prix = n => dev === 'EUR' ? (A.lang === 'en' ? '€' + nombre(n / A.eur) : nombre(n / A.eur) + '\u00a0€') : nombre(n) + '\u00a0' + (A.lang === 'ar' ? 'درهم' : 'DH');
const P = n => `<bdi class="prix" data-mad="${n}">${prix(n)}</bdi>`;
const majPrix = () => { $$('.prix').forEach(x => x.textContent = prix(+x.dataset.mad)); $$('.dev span').forEach(x => x.classList.toggle('on', x.dataset.d === dev)); document.dispatchEvent(new Event('devise')) };
/* --- dates (AAAA-MM-JJ, calculs en UTC) --- */
const J = 864e5, cle = d => d.toISOString().slice(0, 10), date = k => new Date(k + 'T00:00:00Z'), plus = (k, n) => cle(new Date(+date(k) + n * J)), num = k => Math.round(+date(k) / J);
const n0 = new Date(), AUJ = cle(new Date(Date.UTC(n0.getFullYear(), n0.getMonth(), n0.getDate()))), HEURE = String(n0.getHours()).padStart(2, '0') + ':' + String(n0.getMinutes()).padStart(2, '0');
const loc = { fr: 'fr-FR', ar: 'ar-MA', en: 'en-GB' }[A.lang], fmt = (k, o) => new Intl.DateTimeFormat(loc, { timeZone: 'UTC', numberingSystem: 'latn', ...o }).format(date(k));
const dj = k => fmt(k, { day: 'numeric', month: 'long' }), djl = k => fmt(k, { weekday: 'long', day: 'numeric', month: 'long' }), moisN = m => fmt(m + '-01', { month: 'long' }), moisA = m => fmt(m + '-01', { month: 'long', year: 'numeric' });
const suivM = (x, n) => { const [y, z] = x.split('-').map(Number); return cle(new Date(Date.UTC(y, z - 1 + n, 1))).slice(0, 7) };
const nb = (k, n) => n === 1 ? T[k + '1'] : f(T[k], n), gens = (a, e) => nb('adu', a) + (e ? V + nb('enf', e) : '');
/* --- places d'exemple : toujours les mêmes pour un même jour --- */
const mod = (a, b) => (a % b + b) % b;
const reste = (o, k) => { const i = L.indexOf(o), d = num(k); if (EX) { if (k < AUJ || (k === AUJ && o.h <= HEURE)) return 0; return Math.min(o.places, mod(d * 5 + i * 7, 13)) } return Math.min(o.places, mod(d * 3 + i * 5, 19) + 1) };
const departs = o => { const r = [], pas = 14 + o.pas; let k = plus(AUJ, 24); while (mod(num(k) + L.indexOf(o) * 4, pas)) k = plus(k, 1); for (; r.length < 14; k = plus(k, pas)) r.push(k); return r };
const total = (o, R) => { const n = R.a + R.e, l = R.prive ? [[T.prive_l, o.prive]] : [[nb('adu', R.a), R.a * o.prix]]; if (!R.prive && R.e) l.push([nb('enf', R.e), R.e * o.enf]); if (!EX && R.a === 1 && !R.e) l.push([T.r_single, o.single]); A.extras.forEach(x => R.x && R.x.has(x.k) && l.push([x.n, x.p * (x.u === 'pers' ? n : 1)])); return { l, t: l.reduce((s, x) => s + x[1], 0) } };
/* --- état partagé --- */
const q = new URLSearchParams(location.search), ok = k => /^\d{4}-\d\d-\d\d$/.test(k || '') && k >= AUJ ? k : '';
const E = { d: ok(q.get('d')) || ok(mem.g('d')), a: Math.min(12, +(q.get('a') || mem.g('a')) || 2), e: Math.min(8, +(q.get('e') || mem.g('e')) || 0) };
const garde = () => { mem.s('d', E.d); mem.s('a', E.a); mem.s('e', E.e) };
const adr = (o, d, a = E.a, e = E.e) => `${A.base}/${A.dossier}/${o.slug}` + (d ? `?d=${d}&a=${a}&e=${e}` : '');
const ph = (o, t = 640, i = 0) => o.ph[i] ? `${A.racine}/img/${o.ph[i][0]}-${t}.webp` : '';
const vign = o => o.ph.length ? `<img src="${ph(o)}" alt="">` : `<span class="sansph" aria-hidden="true">${esc(o.n)}</span>`;
const sieges = (n, m) => `<span class="sieges" aria-hidden="true">${Array.from({ length: m }, (_, i) => `<i${i < n ? ' class="l"' : ''}></i>`).join('')}</span>`;
/* --- fenêtres --- */
function fenetre(html, cls = '') { const d = document.createElement('dialog'); d.className = cls; d.innerHTML = html; document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x')) d.close() }); d.showModal(); return d }
const tete = t => `<div class="d-tete"><h2>${esc(t)}</h2><button type="button" class="x" aria-label="${T.fermer}">×</button></div>`;
/* --- entête --- */
$('.dev').onclick = () => { dev = dev === 'MAD' ? 'EUR' : 'MAD'; mem.s('dev', dev); majPrix() };
const bur = $('.burger'), nav = $('#nav'), menu = o => { nav.style.insetBlockStart = $('header').getBoundingClientRect().bottom + 'px'; nav.classList.toggle('ouvert', o); bur.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : '' };
bur.onclick = () => menu(!nav.classList.contains('ouvert')); nav.onclick = e => e.target.closest('a') && menu(false); addEventListener('keydown', e => e.key === 'Escape' && menu(false));
/* --- accueil excursions : tableau des départs --- */
const tab = $('#tableau');
if (tab) {
  let j = L.filter(o => reste(o, AUJ)).length > 2 ? 0 : 1; const z = $('.lignes', tab), bts = $$('.jours3 button', tab);
  const des = () => { const k = plus(AUJ, j); bts.forEach((b, i) => b.setAttribute('aria-pressed', i === j)); $('.journ', tab).textContent = djl(k);
    z.innerHTML = [...L].sort((a, b) => a.h < b.h ? -1 : a.h > b.h ? 1 : 0).map(o => { const n = reste(o, k), p = k === AUJ && o.h <= HEURE; return `<a class="ligne${n ? '' : ' non'}" href="${adr(o, n ? k : '')}"><b class="h"><bdi>${o.h}</bdi></b><span class="q"><strong>${esc(o.n)}</strong><small>${esc(o.v)}</small></span><span class="r">${n ? sieges(n, o.places) : ''}<small>${p ? T.parti : n ? nb('pl', n) : T.complet}</small></span><span class="p">${P(o.prix)}</span></a>` }).join('') };
  bts.forEach((b, i) => b.onclick = () => { j = i; des() }); des();
}
/* --- accueil agence : la phrase à compléter --- */
const phr = $('#phrase');
if (phr) {
  const sd = $('[name=d]', phr), sm = $('[name=m]', phr), sp = $('[name=p]', phr), z = $('#propos'); let m0 = AUJ.slice(0, 7); sm.innerHTML = Array.from({ length: 9 }, (_, i) => suivM(m0, i + 1)).map(m => `<option value="${m}">${moisN(m)}</option>`).join(''); sp.value = Math.min(6, Math.max(2, E.a)); let touche = false; sm.addEventListener('change', () => touche = true);
  const taille = s => { const o = document.createElement('span'); o.className = 'mesure'; o.textContent = s.selectedOptions[0].textContent; s.after(o); s.style.width = o.offsetWidth + 'px'; o.remove() };
  const des = () => { const o = L.find(x => x.slug === sd.value), n = +sp.value, l = departs(o).filter(k => reste(o, k) >= n); if (!touche) sm.value = l[0].slice(0, 7); [sd, sm, sp].forEach(taille); const ici = l.find(k => k.startsWith(sm.value)), k = ici || l.slice().sort((a, b) => Math.abs(num(a) - num(sm.value + '-15')) - Math.abs(num(b) - num(sm.value + '-15')))[0], R = { a: n, e: 0 };
    E.a = n; E.e = 0; garde();
    z.innerHTML = `<a class="billet" href="${adr(o, k, n, 0)}"><span class="b-vue">${vign(o)}</span><span class="b-txt"><strong>${esc(o.n)}</strong><small>${esc(o.a)}</small><span class="b-inf"><span>${ici ? T.prochain : T.moisv}<b>${djl(k)}</b></span><span>${f(T.nuits, o.nuits)}<b>${nb('pl', reste(o, k))}</b></span></span></span><span class="b-prix"><b>${P(total(o, R).t)}</b><small>${nb('pers', n)}</small><span class="bt">${T.bil_v}</span></span></a>` };
  phr.onchange = des; phr.onsubmit = e => e.preventDefault(); des(); document.fonts?.ready.then(des);
}
/* --- accueil : filtres et prochaine date des cartes --- */
const gr = $('#liste');
if (gr) {
  $$('.carte', gr).forEach(c => { const o = L.find(x => x.slug === c.dataset.slug), z = $('.proch', c); let k; if (EX) { k = AUJ; while (!reste(o, k)) k = plus(k, 1); const n = num(k) - num(AUJ); z.textContent = (n < 3 ? [T.tab_a, T.tab_d, T.tab_ad][n] : dj(k)) + (A.lang === 'fr' ? ' : ' : ': ') + nb('pl', reste(o, k)) } else { k = departs(o)[0]; z.textContent = T.prochain + (A.lang === 'fr' ? ' : ' : ': ') + dj(k) } });
  const fl = $('.filtres'); fl.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', fl).forEach(x => x.setAttribute('aria-pressed', x === b)); const v = b.dataset.f, maj = () => { $$('.carte', gr).forEach(c => c.hidden = v !== 'tous' && !c.dataset.f.split(' ').includes(v)); gr.classList.toggle('filtre', v !== 'tous') }; document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches ? document.startViewTransition(maj) : maj() };
}
/* --- fiche : photos --- */
const ici = L.find(o => o.slug === document.body.dataset.slug);
$$('[data-photo]').forEach(b => b.onclick = () => { const d = fenetre(`<button type="button" class="x" aria-label="${T.fermer}">×</button><div class="rail" tabindex="0">${ici.ph.map((p, i) => `<figure><img src="${ph(ici, 1400, i)}" alt="${esc(p[1])}"><figcaption>${esc(p[1])}${ici.ph.length > 1 ? `, ${i + 1}/${ici.ph.length}` : ''}</figcaption></figure>`).join('')}</div>`, 'photos'), r = $('.rail', d); r.scrollLeft = (document.dir === 'rtl' ? -1 : 1) * r.clientWidth * b.dataset.photo });
/* --- fiche : réservation --- */
const resa = $('#resa');
if (resa && ici) {
  const R = { d: '', a: E.a, e: E.e, x: new Set(), prive: false }; let m = AUJ.slice(0, 7); const max = () => R.prive ? 6 : ici.places;
  if (E.d && (EX ? reste(ici, E.d) : departs(ici).includes(E.d))) { R.d = E.d; m = E.d.slice(0, 7) } if (q.get('prive')) R.prive = true;
  resa.innerHTML = `<div class="r-haut"><b></b><span></span></div>${EX ? `<div class="deux"><button type="button" data-p="">${T.m_groupe}</button><button type="button" data-p="1">${T.m_prive}</button></div>` : `<p class="r-t">${T.r_dep}</p>`}<div class="c"></div>${[['a', T.adultes], ['e', T.enfants]].map(x => `<div class="r-pers"><span>${x[1]}</span><div class="pas" data-c="${x[0]}"><button type="button" data-n="-1" aria-label="−">−</button><b></b><button type="button" data-n="1" aria-label="+">+</button></div></div>`).join('')}<div class="suite" aria-live="polite"></div>`;
  const c = $('.c', resa);
  const cal = () => {
    if (!EX) { c.innerHTML = `<div class="departs">${departs(ici).slice(0, 6).map(k => { const n = reste(ici, k); return `<button type="button" data-k="${k}" aria-pressed="${k === R.d}"><b>${fmt(k, { weekday: 'short', day: 'numeric', month: 'short' })}</b><small${n < 5 ? ' class="peu"' : ''}>${nb('pl', n)}</small></button>` }).join('')}</div>`; return }
    const js = [...Array(7)].map((_, i) => fmt(cle(new Date(Date.UTC(2024, 0, 1 + i))), { weekday: A.lang === 'ar' ? 'narrow' : 'short' }).slice(0, 3)), dec = mod(date(m + '-01').getUTCDay() + 6, 7), n = num(suivM(m, 1) + '-01') - num(m + '-01');
    c.innerHTML = `<div class="cal"><button type="button" class="fl-m p" aria-label="${T.prec}" ${m <= AUJ.slice(0, 7) ? 'disabled' : ''}>‹</button><h4>${moisA(m)}</h4><button type="button" class="fl-m s" aria-label="${T.suiv}">›</button><div class="jours">${js.map(j => `<span>${j}</span>`).join('')}${'<i></i>'.repeat(dec)}${Array.from({ length: n }, (_, i) => { const k = `${m}-${String(i + 1).padStart(2, '0')}`, s = reste(ici, k), p = k < AUJ || (k === AUJ && ici.h <= HEURE), non = p || (!R.prive && !s); return `<button type="button" data-k="${k}" ${non ? 'disabled' : ''} class="${k === R.d ? 'choix' : ''}${p ? ' passe' : ''}" aria-label="${dj(k)}${p || R.prive ? '' : V + (s ? nb('pl', s) : T.complet)}">${i + 1}${p || R.prive ? '' : `<small>${s || '–'}</small>`}</button>` }).join('')}</div></div>` };
  const suite = () => {
    $('.r-haut b', resa).innerHTML = P(R.prive ? ici.prive : ici.prix); $('.r-haut span', resa).textContent = R.prive ? nb('pers', 6) + ' max' : T.parpers + (EX ? '' : V + T.chdouble); $$('.deux button', resa).forEach(b => b.setAttribute('aria-pressed', !!b.dataset.p === R.prive));
    $$('.pas', resa).forEach(p => { const k = p.dataset.c; $('b', p).textContent = R[k]; const [a, b] = $$('button', p); a.disabled = R[k] <= (k === 'a' ? 1 : 0); b.disabled = R.a + R.e >= max() }); const z = $('.suite', resa), n = R.a + R.e;
    if (R.prive) z.dataset.v = 1; const plus6 = R.prive ? `<p class="r-note">${T.prive_max}</p>` : '';
    if (!R.d) { z.innerHTML = `<p class="r-note">${T.r_choix}</p>${plus6}`; return } const s = reste(ici, R.d);
    if (!R.prive && s < n) { z.innerHTML = `<p class="alerte">${f(T.r_trop, nb('pl', s))}</p>`; return }
    const t = total(ici, R); z.innerHTML = `${EX && !R.prive ? `<p class="r-reste">${sieges(s - n, ici.places)}${f(T.r_reste, nb('pl', s), dj(R.d))}</p>` : ''}<p class="r-t">${T.r_extras}</p>${A.extras.map(x => `<label class="option"><input type="checkbox" value="${x.k}" ${R.x.has(x.k) ? 'checked' : ''}><span>${esc(x.n)}<small>${esc(x.d)}</small></span>${P(x.p)}</label>`).join('')}<div class="r-compte">${t.l.map(x => `<div class="r-ligne"><span>${esc(x[0])}</span>${P(x[1])}</div>`).join('')}<div class="r-ligne tot"><span>${T.r_total}</span>${P(t.t)}</div>${EX ? '' : `<div class="r-ligne ac"><span>${T.r_acompte}</span>${P(Math.round(t.t * .3))}</div>${solde(R.d) ? `<div class="r-ligne"><span>${f(T.r_solde, dj(solde(R.d)))}</span>${P(t.t - Math.round(t.t * .3))}</div>` : ''}`}</div><button type="button" class="bt go">${T.r_b}</button><p class="r-note">${T.r_note}</p>${plus6}`;
    $$('.option input', z).forEach(i => i.onchange = () => { i.checked ? R.x.add(i.value) : R.x.delete(i.value); suite(); $(`[value=${i.value}]`, z).focus() }); $('.go', z).onclick = () => tunnel(R, t.t) };
  resa.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('fl-m')) { m = suivM(m, b.classList.contains('p') ? -1 : 1); return cal() } if (b.dataset.k) { R.d = b.dataset.k; E.d = R.d; garde(); cal(); suite(); $(`[data-k="${R.d}"]`, c).focus({ preventScroll: true }) } if (b.dataset.p !== undefined) { R.prive = !!b.dataset.p; if (R.prive) while (R.a + R.e > 6) R.e ? R.e-- : R.a--; if (R.d && !R.prive && !reste(ici, R.d)) R.d = ''; cal(); suite() } if (b.dataset.n) { R[b.closest('.pas').dataset.c] += +b.dataset.n; E.a = R.a; E.e = R.e; garde(); suite() } };
  while (R.a + R.e > max()) R.e ? R.e-- : R.a--; cal(); suite();
  const barre = $('.barre'); new IntersectionObserver(x => { barre.classList.toggle('bas', x[0].isIntersecting); $('.flot').classList.toggle('attend', x[0].isIntersecting) }).observe(resa);
}
function solde(k) { const s = plus(k, -30); return s > AUJ ? s : '' }
function tunnel(R, t) {
  const S = { nom: '', tel: '', mail: '', lieu: '' }, d = fenetre('<div class="d-corps"></div>', 'etroit'), z = $('.d-corps', d), ac = Math.round(t * .3), rec = `<p class="rec">${esc(ici.n)}${V}${djl(R.d)}${V}${gens(R.a, R.e)}${V}<b>${P(t)}</b></p>`; let mode = 0;
  const champ = (k, l, ty, a, r = 1) => `<label class="ch">${l}<input name="${k}" type="${ty}" autocomplete="${a}" value="${esc(S[k])}" ${r ? 'required' : ''}></label>`;
  const un = () => { z.innerHTML = `${tete(T.b1)}${rec}<form novalidate>${champ('nom', T.nom, 'text', 'name')}${champ('tel', T.tel, 'tel', 'tel')}${EX ? '' : champ('mail', T.mail, 'email', 'email')}${champ('lieu', T.champ2, 'text', 'off')}<p class="note">${T.b_demo}</p><div class="d-pied"><span></span><button class="bt">${T.continuer}</button></div></form>`; $('form', z).onsubmit = e => { e.preventDefault(); $$('input', z).forEach(i => S[i.name] = i.value.trim()); valide(z) && deux() } };
  const deux = () => { z.innerHTML = `${tete(T.b2)}<ul class="regles">${T.b2_l.map(x => `<li>${esc(x)}</li>`).join('')}</ul><label class="option acc"><input type="checkbox"><span>${T.b2_c}</span></label><div class="d-pied"><button type="button" class="bt nu r">${T.retour}</button><button type="button" class="bt v" disabled>${T.continuer}</button></div>`; $('input', z).onchange = e => $('.v', z).disabled = !e.target.checked; $('.r', z).onclick = un; $('.v', z).onclick = trois };
  const trois = () => { z.innerHTML = `${tete(T.b3)}<div class="modes">${T.modes.map((x, i) => `<label><input type="radio" name="m" ${i === mode ? 'checked' : ''}>${x}</label>`).join('')}</div><p class="note">${T.b3_p}</p><div class="d-pied"><button type="button" class="bt nu r">${T.retour}</button><button type="button" class="bt v">${f(T.b3_b, prix(EX ? t : ac))}</button></div>`; $$('input', z).forEach((x, i) => x.onchange = () => mode = i); $('.r', z).onclick = deux; $('.v', z).onclick = quatre };
  const quatre = () => { const p = S.nom.split(/\s+/)[0], s = EX ? '' : solde(R.d) || plus(R.d, -3); z.innerHTML = `${tete(f(T.b4, p))}<div class="recu"><div><strong>${esc(ici.n)}</strong><p>${djl(R.d)}${EX ? V + '<bdi>' + ici.h + '</bdi>' : ''}</p><p>${esc(S.lieu)}</p></div><div><b>${R.a + R.e}</b>${esc((R.a + R.e === 1 ? T.pers1 : f(T.pers, '')).replace(/^\s*1?\s*/, ''))}</div></div><p class="r-t">${T.b4_w}</p><p class="msgwa">${esc(EX ? f(T.b4_m, p, ici.n, dj(R.d), ici.h) : f(T.b4_m, p, ici.n, dj(R.d), dj(s)))}</p><p><a class="lien" href="${A.app}&l=${A.lang}" target="_blank" rel="noopener">${T.b4_g}</a></p>${A.demo ? `<a class="bt large" href="${A.vente}" target="_blank" rel="noopener">${T.demo_cta}</a>` : ''}`; d.scrollTop = 0 };
  un();
}
function valide(z) { $$('.err', z).forEach(x => x.remove()); let m; $$('input', z).forEach(i => { const mal = i.required && (!i.value.trim() || !i.checkValidity()); i.classList.toggle('mal', mal); if (mal) { i.insertAdjacentHTML('afterend', `<span class="err">${T.err}</span>`); m = m || i } }); m && m.focus(); return !m }
document.addEventListener('input', e => { if (e.target.classList.contains('mal')) { e.target.classList.remove('mal'); e.target.nextElementSibling?.classList.contains('err') && e.target.nextElementSibling.remove() } });
/* --- WhatsApp --- */
const boiteWa = (t, m, p = T.w_p) => fenetre(`<div class="d-corps">${tete(t)}<p>${p}</p><p class="msgwa">${esc(m)}</p><a class="bt vert large" href="${A.vente}" target="_blank" rel="noopener">${T.demo_cta}</a></div>`, 'etroit');
const whats = () => boiteWa(T.w_t, ici ? f(T.w_ml, ici.n) : T.w_m);
/* --- assistante : comprend le jour ou le mois, le nombre, le budget et l'envie ; répond avec les vraies données du site --- */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u0655]/g, '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[،؛؟]/g, ' ').replace(/[’']/g, '.').replace(/(\d)[\s\u00a0\u202f,](?=\d{3}\b)/g, '$1').replace(/\s+/g, ' ').trim();
const MOIS = ['janvier|january|jan|يناير', 'fevrier|february|feb|فبراير', 'mars|march|مارس', 'avril|april|ابريل', 'mai|may|ماي', 'juin|june|يونيو', 'juillet|july|يوليوز', 'aout|august|غشت', 'septembre|september|sept|شتنبر', 'octobre|october|oct|اكتوبر', 'novembre|november|nov|نونبر', 'decembre|december|dec|دجنبر'].map(x => x.split('|')), TM = MOIS.flat().sort((a, b) => b.length - a.length).join('|'), im = x => MOIS.findIndex(m => m.includes(x));
const JS = ['dimanche|sunday|الاحد|لحد', 'lundi|monday|الاثنين|لتنين', 'mardi|tuesday|الثلاثاء|تلات', 'mercredi|wednesday|الاربعاء|لاربع', 'jeudi|thursday|الخميس|لخميس', 'vendredi|friday|الجمعه|جمعه', 'samedi|saturday|السبت|سبت'];
const jour = (d, m) => { const y = +AUJ.slice(0, 4), k = a => { const x = new Date(Date.UTC(a, m, d)); return x.getUTCMonth() === m ? cle(x) : '' }, a = k(y); return !a ? '' : a >= AUJ ? a : k(y + 1) };
const B = '(?:^|[^a-z\\u0600-\\u06ff])[فلبو]?(?:', F = ')(?![a-z\\u0600-\\u06ff])';
function lireJour(s) { let m; if (m = s.match(new RegExp(`(\\d{1,2})(?:er|st|nd|rd|th)?(?: of)?${B}(${TM})${F}`))) return jour(+m[1], im(m[2])); if (m = s.match(new RegExp(`${B}(${TM})${F} (\\d{1,2})(?:er|st|nd|rd|th)?\\b(?! ?(?:pers|people|adult|د|ناس))`))) return jour(+m[2], im(m[1])); if (m = s.match(/\b(\d{1,2})\/(\d{1,2})\b/)) return jour(+m[1], m[2] - 1);
  if (/apres.demain|after tomorrow|بعد غدا/.test(s)) return plus(AUJ, 2); if (/demain|tomorrow|غدا/.test(s)) return plus(AUJ, 1); if (/aujourd|today|tonight|ce soir|اليوم/.test(s)) return AUJ; if (/week.?end|ويكاند/.test(s)) return plus(AUJ, mod(6 - date(AUJ).getUTCDay(), 7) || 7); const w = JS.findIndex(x => new RegExp(B + x + F).test(s)); return w < 0 ? '' : plus(AUJ, mod(w - date(AUJ).getUTCDay(), 7) || 7) }
function lireMois(s) { const m = s.match(new RegExp(`${B}(${TM})${F}`)); if (m) { const i = im(m[1]), y = +AUJ.slice(0, 4), k = a => `${a}-${String(i + 1).padStart(2, '0')}`; return k(y) >= AUJ.slice(0, 7) ? k(y) : k(y + 1) } if (/mois prochain|next month|الشهر الجاي/.test(s)) return suivM(AUJ.slice(0, 7), 1); if (/\bete\b|summer|الصيف/.test(s)) return lireMois('juillet'); if (/printemps|spring|الربيع/.test(s)) return lireMois('avril'); const j = lireJour(s); return j ? j.slice(0, 7) : '' }
function lire(s) { const r = {}; let m; const mots = { une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, two: 2, three: 3, four: 4, five: 5, seven: 7, eight: 8, one: 1, جوج: 2, ثلاثه: 3, تلاته: 3, ربعه: 4, خمسه: 5, سته: 6 }, t = s.replace(/[a-z\u0600-\u06ff]+/g, w => mots[w] ?? (/^[لبو]/.test(w) ? mots[w.slice(1)] : null) ?? w), N = '(\\d{1,2})';
  if (EX) r.d = lireJour(s); else r.m = lireMois(s);
  if (m = t.match(new RegExp(`${N} (?:ديال |د )?(?:personne|pers\\b|adulte|voyageur|people|guest|adult|person|traveller|الناس|ناس|شخص|اشخاص|كبار|الكبار)`)) || t.match(new RegExp(`(?:on est|on sera|nous sommes|nous serons|we are|we.re|حنا|a|لـ?) ${N}(?! ?(?:nuit|night|h\\b|dh|mad|€|eur|/|درهم|${TM}))(?!\\d)`))) r.a = +m[1]; else if (/couple|amoureux|ma femme|mon mari|my wife|my husband|noces|honeymoon|كوبل|مراتي|راجلي/.test(s)) r.a = 2; else if (/\bseul|\bsolo|alone|by myself|بوحدي/.test(s)) r.a = 1;
  if (m = t.match(new RegExp(`${N} (?:ديال |د )?(?:enfant|kid|child|دراري|الدراري)`))) r.e = +m[1];
  if ((m = t.match(/(?:moins de|max(?:imum)?(?: de)?|budget(?: de)?|jusqu.a|under|below|less than|up to|اقل من|قل من|حتي ل) ?(€|eur)? ?(\d{2,6}) ?(€|eur|dh|mad|درهم)?/))) r.max = +m[2] * (/€|eur/.test((m[1] || '') + (m[3] || '')) ? A.eur : 1);
  if (EX) { if (/marrakech|marrakesh|مراكش/.test(s)) r.v = 'marrakech'; else if (/agadir|taghazout|tamraght|اكادير|تاغازوت/.test(s)) r.v = 'agadir' }
  r.o = L.find(o => new RegExp(o.kw).test(s)); return r }
let C = {}; try { C = JSON.parse(mem.g('ctx') || '{}') } catch {}
function repond(txt) {
  const s = norm(txt), r = lire(s), fixe = A.chat.find(c => new RegExp(c.m).test(s)), tarif = /prix|combien|tarif|cout|price|how much|cost|شحال|ثمن/.test(s), crit = r.d || r.m || r.a || r.max || r.o || (r.v && !fixe), neuf = /que faire|quoi faire|autre|what can i do|what to do|other|else|شنو ندير|شي حاجه اخري|خرجه اخري/.test(s);
  const cx = k => { C[k] = r[k] }; const carte = (l, k) => l.slice(0, 3).map(o => ({ s: o.slug, d: typeof k === 'function' ? k(o) : k || '' }));
  if (fixe && fixe.o && !r.o) r.o = L.find(x => x.slug === fixe.o); if (neuf && !r.o) C.o = '';
  if (fixe && (!crit || fixe.x || fixe.f || (fixe.o && !r.d && !r.m) || (['prive', 'enfants', 'transport', 'annul', 'acompte', 'refus', 'depart', 'billet'].includes(fixe.k) && !r.d && !r.m && !r.max && !tarif))) { const o = fixe.f ? r.o : L.find(x => x.slug === fixe.o); if (o) C.o = o.slug; return { t: fixe.f && r.o ? r.o.visa : fixe.r, wa: fixe.wa, lien: fixe.lien, l: o ? carte([o]) : [] } }
  ['d', 'm', 'a', 'e', 'max', 'v'].forEach(k => r[k] && cx(k)); if (r.a && !r.e) C.e = 0; if (r.o) C.o = r.o.slug; else if (r.max || r.v) C.o = ''; if (r.v && !r.max) C.max = 0; mem.s('ctx', JSON.stringify(C));
  const a = C.a || (C.e ? 1 : 2), e = C.e || 0, n = a + e, R = { a, e }, connu = C.a || C.e, o = r.o || (C.o && L.find(x => x.slug === C.o)) || (ici && !r.max && !r.v ? ici : null); if (connu) { E.a = Math.min(12, a); E.e = Math.min(8, e) } if (C.d) E.d = C.d; garde();
  const inf = (d, m) => (d ? f(U.le, EX ? dj(d) : moisN(d)) : '') + (connu ? f(U.pour, gens(a, e)) : '') + (m ? f(U.moins, prix(m)) : '');
  if (!crit && !tarif && !/dispo|libre|place|excursion|voyage|sejour|partir|faire|propos|reserv|available|tour|trip|travel|book|خرجه|سفر|بلاصه|ندير|نحجز|بغيت/.test(s)) return fixe ? { t: fixe.r, wa: fixe.wa, lien: fixe.lien } : { t: U.sais_pas, wa: 1 };
  if (n > (EX ? 14 : 24)) { const p = A.chat.find(c => c.k === (EX ? 'prive' : 'humain')); return { t: p.r, wa: 1 } }
  if (EX) {
    const proch = (x, k) => { for (let i = 0; i < 60; i++, k = plus(k, 1)) if (reste(x, k) >= n) return k; return '' };
    if (o) { if (!C.d || (tarif && !r.d && !r.a)) return { t: f(U.prix, o.n, prix(o.prix), prix(o.enf)), l: carte([o]) }; const p = reste(o, C.d); if (p >= n) return { t: f(U.sel_ok, nb('pl', p), o.n, dj(C.d), prix(total(o, R).t), gens(a, e)), l: carte([o], C.d) }; const k = proch(o, C.d); return k ? { t: f(U.sel_non, o.n, dj(C.d), dj(k)), l: carte([o], k) } : { t: A.chat.find(c => c.k === 'prive').r, wa: 1 } }
    let l = L.filter(x => (!C.v || x.vk === C.v) && (!C.max || x.prix <= C.max)).sort((x, y) => x.prix - y.prix); if (!l.length) { const m = [...L].sort((x, y) => x.prix - y.prix)[0]; C.max = 0; return { t: U.nul, l: carte([m]) } }
    if (!C.d) return crit ? { t: f(U.trouve, inf('', C.max)), l: carte(l, x => proch(x, AUJ)) } : { t: U.q, l: carte(L, x => proch(x, AUJ)) }; const li = l.filter(x => reste(x, C.d) >= n); return li.length ? { t: f(U.trouve, inf(C.d, C.max)), l: carte(li, C.d) } : { t: f(U.rien, inf(C.d)), l: carte(l, x => proch(x, C.d)) } }
  const dep = (x, m) => { const l = departs(x).filter(k => reste(x, k) >= n), i = l.find(k => !m || k.startsWith(m)); return i ? [i, 1] : [l.sort((p, q) => Math.abs(num(p) - num(m + '-15')) - Math.abs(num(q) - num(m + '-15')))[0], 0] };
  if (o) { if (!C.m && !r.a) return { t: f(U.prix, o.n, prix(o.prix), prix(o.enf)), l: carte([o]) }; const [k, bon] = dep(o, C.m); if (!k) return { t: U.sais_pas, wa: 1 }; const t = prix(total(o, R).t); return { t: bon ? f(U.sel_ok, o.n, dj(k), nb('pl', reste(o, k)), t, gens(a, e)) : f(U.sel_non, o.n, dj(k), t, gens(a, e)), l: carte([o], k) } }
  const l = L.filter(x => x.slug !== 'omra' && (!C.max || x.prix <= C.max)).sort((x, y) => x.prix - y.prix); if (!l.length) { C.max = 0; return { t: U.nul, l: carte([[...L].sort((x, y) => x.prix - y.prix)[0]]) } } if (!crit) return { t: U.q, l: carte(l) }; const lm = C.m ? l.filter(x => dep(x, C.m)[1]) : l; return { t: f(U.trouve, inf(C.m && lm.length ? C.m : '', C.max)), l: carte(lm.length ? lm : l, x => dep(x, C.m)[0]) } }
window.SITE_TEST = { repond, oublie: () => { C = {} } };
let chat; const fil0 = JSON.parse(mem.g('fil') || '[]');
function ouvreChat() {
  const fl = $('.flot'); if (chat) { chat.hidden = false; fl.style.display = 'none'; $('input', chat).focus(); return }
  chat = document.createElement('section'); chat.className = 'chat'; chat.setAttribute('role', 'dialog'); chat.setAttribute('aria-label', T.y_n);
  chat.innerHTML = `<div class="ch-t"><span><b>${T.y_n}</b><small>${T.y_s}</small></span><button type="button" class="x" aria-label="${T.fermer}">×</button></div><div class="fil" aria-live="polite"></div><div class="puces">${U.puces.map(p => `<button type="button">${esc(p)}</button>`).join('')}</div><form><input aria-label="${T.y_ph}" placeholder="${T.y_ph}" autocomplete="off" maxlength="400" enterkeyhint="send"><button class="bt">${T.y_env}</button></form>`;
  document.body.append(chat); const z = $('.fil', chat), bas = () => z.scrollTop = z.scrollHeight;
  const met = m => { const p = document.createElement('p'); p.className = m.v ? 'v' : 'y'; p.dir = 'auto'; p.textContent = m.t; z.append(p); (m.l || []).forEach(c => { const o = L.find(x => x.slug === c.s); z.insertAdjacentHTML('beforeend', `<a class="mini" href="${adr(o, c.d, m.a || 2, m.e || 0)}">${vign(o)}<span><b>${esc(o.n)}</b>${c.d ? dj(c.d) + V + nb('pl', reste(o, c.d)) : esc(EX ? o.dur : f(T.nuits, o.nuits))}<br><strong>${P(o.prix)}</strong> ${T.parpers}</span></a>`) });
    if (m.wa) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bt vert'; b.textContent = T.w_t; b.onclick = whats; z.append(b) } if (m.lien) z.insertAdjacentHTML('beforeend', `<a class="bt" href="${A.p2}">${T.po_b}</a>`) };
  const ajoute = m => { fil0.push(m); mem.s('fil', JSON.stringify(fil0.slice(-30))); met(m); bas() };
  const envoie = t => { t = t.trim(); if (!t) return; $('.puces', chat).style.display = 'none'; ajoute({ v: 1, t }); z.insertAdjacentHTML('beforeend', '<p class="y tape"><i></i><i></i><i></i></p>'); bas(); setTimeout(() => { $('.tape', z)?.remove(); const r = repond(t); ajoute({ ...r, a: C.a || 0, e: C.e || 0 }) }, 550) };
  met({ t: U.bonjour }); fil0.forEach(met); bas(); if (fil0.length) $('.puces', chat).style.display = 'none';
  $('.x', chat).onclick = () => { chat.hidden = true; fl.style.display = ''; $('.b-chat').focus() }; $('.puces', chat).onclick = e => e.target.matches('button') && envoie(e.target.textContent);
  $('form', chat).onsubmit = e => { e.preventDefault(); const i = $('input', chat); envoie(i.value); i.value = '' }; chat.addEventListener('keydown', e => e.key === 'Escape' && $('.x', chat).click()); fl.style.display = 'none'; if (matchMedia('(min-width:701px)').matches) $('input', chat).focus() }
document.addEventListener('click', e => { const b = e.target.closest('[data-ouvre]'); if (b) b.dataset.ouvre === 'wa' ? whats() : ouvreChat() });
/* --- page des riads et hôtels --- */
const i1 = $('#i1'); if (i1) { const i2 = $('#i2'), c = () => { const v = i1.value * i2.value; $('#o1').textContent = i1.value; $('#o2').textContent = prix(+i2.value); $('#v').textContent = prix(v * .1); $('#ca').textContent = prix(v); $('#part').textContent = prix(v * .1) }; i1.oninput = i2.oninput = c; document.addEventListener('devise', c); c(); $('#f2').onsubmit = e => { e.preventDefault(); $('.ok', e.target).hidden = !valide(e.target) } }
/* --- page des billets --- */
const fb = $('#fb'); if (fb) { const al = $('[name=al]', fb), re = $('[name=re]', fb); al.min = AUJ; re.min = AUJ; al.onchange = () => re.min = al.value; fb.onsubmit = e => { e.preventDefault(); if (!valide(fb)) return; const g = k => $(`[name=${k}]`, fb); boiteWa(T.p2_e, f(T.p2_m, g('de').value, g('a').value.trim(), dj(al.value), re.value ? f(T.p2_mr, dj(re.value)) : '', nb('pers', +g('n').value), g('b').checked ? T.p2_mb : ''), T.p2_ok) } }
majPrix();
if (gr) { const fl = $('.flot'), v = () => fl.classList.toggle('attend', scrollY < 260); addEventListener('scroll', v, { passive: true }); v() }
})();
