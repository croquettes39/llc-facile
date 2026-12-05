/* LLC Facile — bannières partenaires : une bannière différente à chaque page (rotation), allongée sur ordinateur,
   carrée sur téléphone et tablette (≤ 1024 px, géré en CSS). Vues (bannière visible à moitié) et clics comptés
   dans llcfacile.banniere_events via la fonction llcfacile-stats (t: "bv" / "bc"), visibles dans l'admin (Statistiques).
   Ajouter une bannière : un objet { id, nom, wide, sq } dans BANNIERES (id = minuscules, chiffres, tirets) + ses styles dans site.css. */
{
  const BANNIERES = [
 {
  "id": "cn2c",
  "nom": "CN2C – expert-comptable",
  "wide": "<a class=\"cn2c cn2c-wide\" href=\"https://cn2c-expertcomptable.com\" target=\"_blank\" rel=\"noopener sponsored\" aria-label=\"CN2C, expert-comptable et commissaire aux comptes : prendre rendez-vous\">\n<div class=\"side\"><div class=\"shine\"></div><div class=\"logo\">CN2C</div><div class=\"sub in\" style=\"animation-delay:.4s\">Expert-comptable<br>Commissaire aux comptes</div><div class=\"cities in\" style=\"animation-delay:.7s\">Casablanca · Tanger · Paris</div></div>\n<div class=\"mid\"><div class=\"kick in\" style=\"animation-delay:.9s\">Investisseurs, entrepreneurs, étrangers</div><h3 class=\"in\" style=\"animation-delay:1.2s\">Investir et s'installer au Maroc, en toute sécurité</h3>\n<div class=\"cks\"><div class=\"ck in\" style=\"animation-delay:1.7s\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#C8102E\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\" style=\"animation-delay:1.9s\"/></svg><span>Commissariat aux comptes</span></div><div class=\"ck in\" style=\"animation-delay:2.0s\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#C8102E\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\" style=\"animation-delay:2.2s\"/></svg><span>Accompagnement à l'investissement</span></div><div class=\"ck in\" style=\"animation-delay:2.3s\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#C8102E\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\" style=\"animation-delay:2.5s\"/></svg><span>Installation des étrangers au Maroc</span></div><div class=\"ck in\" style=\"animation-delay:2.6s\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#C8102E\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\" style=\"animation-delay:2.8000000000000003s\"/></svg><span>Recherche de financement</span></div></div></div>\n<div class=\"act\"><div class=\"in\" style=\"animation-delay:3s;width:100%\"><div class=\"cta\">Prendre rendez-vous</div></div><div class=\"tel in\" style=\"animation-delay:3.3s\">+212 6 61 07 54 99</div><div class=\"url in\" style=\"animation-delay:3.5s\">cn2c-expertcomptable.com</div></div></a>",
  "sq": "<a class=\"cn2c cn2c-sq\" href=\"https://cn2c-expertcomptable.com\" target=\"_blank\" rel=\"noopener sponsored\" aria-label=\"CN2C, expert-comptable et commissaire aux comptes : prendre rendez-vous\">\n<div class=\"top\"><div class=\"shine\"></div><div class=\"logo\">CN2C</div><div class=\"sub in\" style=\"animation-delay:.4s\">Expert-comptable<br>Commissaire aux comptes</div></div>\n<div class=\"body\"><div class=\"kick in\" style=\"animation-delay:.8s\">Investisseurs, entrepreneurs, étrangers</div><h3 class=\"in\" style=\"animation-delay:1.1s\">Investir et s'installer au Maroc, en toute sécurité</h3>\n<div class=\"cks\"><div class=\"ck in\" style=\"animation-delay:1.6s\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#C8102E\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\" style=\"animation-delay:1.8s\"/></svg><span>Commissariat aux comptes</span></div><div class=\"ck in\" style=\"animation-delay:1.9s\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#C8102E\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\" style=\"animation-delay:2.1s\"/></svg><span>Accompagnement à l'investissement</span></div><div class=\"ck in\" style=\"animation-delay:2.2s\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#C8102E\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\" style=\"animation-delay:2.4000000000000004s\"/></svg><span>Installation des étrangers au Maroc</span></div><div class=\"ck in\" style=\"animation-delay:2.5s\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#C8102E\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\" style=\"animation-delay:2.7s\"/></svg><span>Recherche de financement</span></div></div>\n<div class=\"in\" style=\"animation-delay:2.9s;margin-top:auto\"><div class=\"cta\">Rendez-vous · +212 6 61 07 54 99</div></div></div></a>"
 }
];
  const slot = document.getElementById('ad-slot');
  if (slot && BANNIERES.length) {
    let i = 0;
    try { i = (parseInt(localStorage.getItem('llcf-ban') || '-1', 10) + 1) % BANNIERES.length; localStorage.setItem('llcf-ban', String(i)); } catch (e) { i = Math.floor(Math.random() * BANNIERES.length); }
    const b = BANNIERES[i];
    slot.innerHTML = `<div class="ad-wide">${b.wide}</div><div class="ad-sq">${b.sq}</div>`;
    slot.closest('.ad-band').hidden = false;
    const track = /llcfacile\.com$|llc-facile.*\.vercel\.app$/.test(location.hostname) && !navigator.webdriver;
    const URL_STATS = 'https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-stats';
    const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
    const ids = () => {
      let v, s;
      try { v = (JSON.parse(localStorage.getItem('llcf-vid') || 'null') || {}).id; } catch (e) { /* rien */ }
      try { s = sessionStorage.getItem('llcf-sid'); if (!s) { s = rid(); sessionStorage.setItem('llcf-sid', s); } } catch (e) { s = rid(); }
      return { v: v || rid(), s };
    };
    const send = (t) => {
      if (!track) return;
      let c = ''; try { c = sessionStorage.getItem('llcf-cc') || ''; } catch (e) { /* rien */ }
      let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* rien */ }
      const body = JSON.stringify({ t, b: b.id, ...ids(), p: location.pathname, l: (document.documentElement.lang || 'fr').slice(0, 2), c, tz, w: screen.width });
      try { if (navigator.sendBeacon && navigator.sendBeacon(URL_STATS, body)) return; } catch (e) { /* repli */ }
      fetch(URL_STATS, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
    };
    let vu = false;
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
      if (!vu && es.some(x => x.isIntersecting)) { vu = true; send('bv'); io.disconnect(); }
    }, { threshold: 0.5 }) : null;
    slot.querySelectorAll('a').forEach(a => { if (io) io.observe(a); a.addEventListener('click', () => send('bc')); });
    if (!io) { vu = true; send('bv'); }
  }
}
