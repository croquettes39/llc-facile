// Retrouve le site officiel et l'e-mail de contact de chaque prospect (à lancer dans un sandbox Vercel : node trouver_emails.mjs).
// Entrée : data.json = [{i, name, phone, cat, addr}] ; sortie : out.json (+ site, verifie: "téléphone" | "nom", emails[]).
// Site retenu seulement si le numéro de téléphone (ou le nom + Paris/France) figure sur le site.
import fs from 'fs';
const data = JSON.parse(fs.readFileSync('data.json','utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const STOP = new Set(['agence','agency','paris','studio','the','le','la','les','l','de','du','des','et','web','digital','sarl','france','group','groupe','i','a']);
function cands(name){
  const main = strip(name.split(/ [|–\-⎮•:] | \(|,/)[0]).replace(/[^a-z0-9 &']/g,' ').replace(/&/g,' ').replace(/'/g,' ');
  const w = main.split(/\s+/).filter(Boolean);
  const core = w.filter(x=>!STOP.has(x));
  const bases = new Set();
  const add = a => { if (a && a.length>=3) { bases.add(a.join('')); if (a.length>1) bases.add(a.join('-')); } };
  add(w); add(core); if (core.length) add([core[0]]); if (core.length>1) add(core.slice(0,2));
  if (core.length) { add(['agence',...core]); add([...core,'paris']); add([...core,'agency']); add([...core,'studio']); add(['studio',...core]); }
  const out = new Set();
  for (const b of bases) for (const t of ['fr','com','paris','io','agency','co','studio','net']) out.add(`https://${b}.${t}`);
  return [...out].slice(0,60);
}
function phoneKeys(p){
  const d = p.replace(/[^\d]/g,''); // 33183624474 or 212...
  const nat = d.startsWith('33') ? '0'+d.slice(2) : d;
  return [nat, d, d.startsWith('33') ? '330'+d.slice(2) : d];
}
async function get(url, ms=7000){
  const c = new AbortController(); const t = setTimeout(()=>c.abort(), ms);
  try { const r = await fetch(url,{headers:{'user-agent':UA,'accept-language':'fr'},redirect:'follow',signal:c.signal});
    if (!r.ok) return null; const ct = r.headers.get('content-type')||''; if (!ct.includes('html')) return null;
    const txt = (await r.text()).slice(0,800000); return {url:r.url, html:txt};
  } catch { return null } finally { clearTimeout(t) }
}
const norm = h => h.replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,'').replace(/[\s.\-()  \/]/g,'');
const hasPhone = (h, keys) => { const n = norm(h) + h.replace(/[^\d]/g,''); return keys.some(k=>n.includes(k)); };
const BAD = /\.(png|jpe?g|gif|webp|svg|css|js)$|example|sentry|wixpress|domain\.|email\.com|votre|your|nom@|name@|user@|test@|@2x|godaddy|cloudflare|placeholder|exemple|wix\.com|domaine|monsite|jane|john/i;
function emails(h){
  const m = new Set();
  for (const x of h.matchAll(/mailto:([^"'?>\s]+)/gi)) m.add(decodeURIComponent(x[1]).toLowerCase());
  for (const x of h.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)) m.add(x[0].toLowerCase());
  for (const x of h.matchAll(/([a-z0-9._%+-]+)\s*(?:\[at\]|\(at\)|\[arobase\])\s*([a-z0-9.-]+\.[a-z]{2,})/gi)) m.add((x[1]+'@'+x[2]).toLowerCase());
  return [...m].filter(e=>!BAD.test(e) && e.length<60);
}
const PATHS = ['', '/contact', '/contact/', '/contactez-nous', '/nous-contacter', '/mentions-legales', '/mentions-legales/', '/fr/contact', '/contact-us'];
async function one(x){
  const keys = phoneKeys(x.phone);
  for (const u of cands(x.name)) {
    const r = await get(u, 6000); if (!r) continue;
    const root = new URL(r.url).origin;
    let ok = hasPhone(r.html, keys), found = new Set(emails(r.html)), pages = [r.url];
    for (const p of PATHS.slice(1)) {
      if (ok && found.size) break;
      const q = await get(root+p, 6000); if (!q) continue;
      pages.push(q.url); if (hasPhone(q.html, keys)) ok = true; emails(q.html).forEach(e=>found.add(e));
    }
    const core = strip(x.name.split(/ [|–\-⎮•:] | \(|,/)[0]).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>=4 && !STOP.has(w));
    const host0 = new URL(root).hostname.replace(/^www\./,'').split('.')[0].replace(/-/g,'');
    const title = (r.html.match(/<title[^>]*>([^<]*)/i)||[,''])[1];
    const nameOk = core.length && core.some(w=>host0.includes(w)) && core.some(w=>strip(title).includes(w)) && /paris|france|\+33|01 ?\d|06 ?\d|07 ?\d/i.test(r.html);
    const how = ok ? 'téléphone' : (nameOk ? 'nom' : null);
    if (how) {
      const host = new URL(root).hostname.replace(/^www\./,'');
      const em = [...found].sort((a,b)=> (b.endsWith(host)?1:0)-(a.endsWith(host)?1:0) || (/^(contact|hello|bonjour|info)/.test(b)?1:0)-(/^(contact|hello|bonjour|info)/.test(a)?1:0));
      return {...x, site: root, verifie: how, emails: em.slice(0,3)};
    }
  }
  return {...x, site:null, verifie:false, emails:[]};
}
const res = []; let k = 0;
const workers = Array.from({length: 24}, async () => { while (k < data.length) { const x = data[k++]; res.push(await one(x)); } });
await Promise.all(workers);
res.sort((a,b)=>a.i-b.i);
fs.writeFileSync('out.json', JSON.stringify(res));
console.log('sites', res.filter(r=>r.site).length, 'emails', res.filter(r=>r.emails.length).length);
