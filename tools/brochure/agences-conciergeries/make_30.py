"""Brochure « -30 % agences immobilières et conciergeries » (24 déc. 2026, demandée par Sandra : application en avant, toutes les offres). python3 make_30.py [mehdi|ludovic|johan|general] -> documents/agences-conciergeries-offre-30-{contact}-{langue}.pdf
Reprend les pages de make_pdf.py. Prix et textes : offre30.py. Pages Nouveau-Mexique valables jusqu'au 31/12/2026."""
import copy, importlib.util, os, re, sys
from playwright.sync_api import sync_playwright
import make_pdf as M
from offre30 import PRIX30, NOMS, O
sp = importlib.util.spec_from_file_location("gct", M.ICI + "/../gestion-conciergerie/textes.py"); gct = importlib.util.module_from_spec(sp); sp.loader.exec_module(gct); GC = gct.T
e = M.e
def brochure(l, c):
    ct = M.CONTACTS.get(c); wa = ct["wa"] if ct else M.WA; o = O[l]; g = GC[l]
    sauve = copy.deepcopy(M.T[l]); t = M.T[l]
    t["g"]["phrase"]["ultimate_launch"] = o["phrase"]; t["s"]["bigp"] = o["sund"]
    b = M.html(l, "ultimate_launch", c if ct else None); M.T[l] = sauve
    corps = b[b.index("<body>") + 6:b.index("</body>")]; X = ['<div class="page' + x for x in corps.split('<div class="page')[1:]]
    assert len(X) == 10, len(X)
    _, gains, agences, etapes, web, app, compta, sund, _, _ = X
    logo = '<div class="logo"><b>LLC</b>Facile<i>.com</i></div>'
    sep = "," if l == "en" else "\u00a0"; num = lambda x: f"{x:,}".replace(",", sep); cur = M.T[l]["g"]["cur"]
    eu = lambda x: '<bdi dir="ltr" class="nums">' + (f"€{x}" if l == "en" else f"{x}\u00a0€") + "</bdi>"; dh = lambda x: f'<bdi class="nums">{num(x)} {cur}</bdi>'
    tel = lambda n, w, x="", q=None: f'<img class="tel" src="{M.B}/gestion-conciergerie/ecrans/{q or l}/{n}.jpg" style="width:{w}px;{x}">'
    pied = '<div class="pied"><span></span><span></span></div>'
    f2 = lambda f: '<div class="f2">' + "".join(f"<div><h3>{e(a)}</h3><p>{e(d)}</p></div>" for a, d in f) + "</div>"
    tete = "" if not ct else '<div style="position:absolute;top:36px;inset-inline-end:52px;display:flex;align-items:center;gap:14px">' + (f'<img src="{M.ICIF}/{ct["ph"]}" style="width:82px;height:82px;border-radius:50%;border:3px solid #E8A33D;object-fit:cover">' if ct["ph"] else "") + f'<div><span style="font-size:14px;color:#C9D2E0">{M.CT_T[l]}</span><div class="n" style="font-size:27px;font-weight:700;line-height:1.1"><bdi>{ct["n"]}</bdi></div><b class="g nums" style="font-size:16px"><bdi dir="ltr">{ct["wa"][0 if l == "fr" else -1][1]}</bdi></b></div></div>'
    couv = f'''<div class="page nav">{logo}{tete}<div style="margin-top:50px;font-size:18px;color:#C9D2E0">{e(M.T[l]["haut"])}</div><div class="g n" style="font-size:29px;font-weight:700;margin-top:10px"><bdi>Gestion Conciergerie</bdi></div><h1 style="font-size:{62 if l != "ar" else 58}px;line-height:1.06;margin-top:10px">{e(o["h1"])}</h1><p class="lead" style="font-size:19px;margin-top:16px">{e(o["lead"])}</p>
<div style="display:inline-block;background:#E8A33D;color:#0B1A33;border-radius:18px;padding:14px 24px 16px;margin-top:22px"><div class="n" style="font-size:38px;font-weight:700;line-height:1.15">{e(o["big"])}</div><b style="font-size:16px">{e(o["tag"])}</b></div>
<div style="position:absolute;bottom:0;inset-inline:52px 0;height:540px">{tel("jour", 226, "position:absolute;top:0;inset-inline-start:0;")}{tel("souci-photo", 226, "position:absolute;top:54px;inset-inline-start:200px;")}<img src="{M.ICIF}/sarah.jpg" style="position:absolute;bottom:0;inset-inline-end:-46px;width:352px;z-index:-0"></div></div>'''
    pb = g["pb"]
    souci = f'''<div class="page nav"><h2>{e(pb["h"])}</h2><p class="lead">{e(pb["p"])}</p><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:26px">{"".join(f'<div>{tel(i, 146)}<h3 style="margin-top:14px;font-size:17px"><span class="g">{k}.</span> {e(a)}</h3><p style="font-size:14px;line-height:1.42;color:#D5DCE8;margin-top:4px">{e(d)}</p></div>' for k, (i, (a, d)) in enumerate(zip(["signaler", "jour", "souci-photo", "reparateur"], pb["et"]), 1))}</div>
<h2 style="font-size:26px;margin-top:30px">{e(pb["t"])}</h2><div style="display:flex;flex-wrap:wrap;gap:8px 9px;margin-top:14px">{"".join(f'<span style="background:#FBE7E3;color:#7D2A1A;font-weight:600;font-size:14px;padding:5px 12px;border-radius:99px">{e(x)}</span>' for x in pb["l"])}</div><div style="margin-top:26px">{f2(pb["f"])}</div>{pied}</div>'''
    eq, co, ar = g["pages"][1]["f"], g["pages"][4]["f"], g["pages"][5]["f"]
    app2 = f'''<div class="page"><h2>{e(o["a2h"])}</h2><p class="lead">{e(o["a2p"])}</p><div style="display:flex;justify-content:space-between;margin-top:26px">{tel("contrat", 214)}{tel("employe", 214, "", "ar")}{tel("argent", 214)}</div><div style="margin-top:28px">{f2([co[0], co[1], co[3], eq[0], eq[2], ar[0], ar[2], ar[5]])}</div>{pied}</div>'''
    def bloc(et, fond, coul):
        r = ""
        for k, (ae, ad, _, ne, nd, _) in PRIX30[et].items():
            hi = k == "ultimate_launch"
            r += f'''<div style="background:{"#E8A33D" if hi else fond};color:{"#0B1A33" if hi else coul};border-radius:16px;padding:16px 16px 18px;display:flex;flex-direction:column"><div style="min-height:21px;font-size:12.5px;font-weight:700">{e(o["rec"]) if hi else ""}</div><b style="font-size:18px"><bdi>{NOMS[k]}</bdi></b><div class="n" style="font-size:44px;font-weight:700;line-height:1.1;margin-top:4px">{eu(ne)}</div><b style="font-size:16px">{dh(nd)}</b><div style="font-size:14px;margin-top:4px">{e(o["au"])} <s>{eu(ae)}</s></div></div>'''
        return f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:12px">{r}</div>'
    prix = f'''<div class="page"><h2>{e(o["t"])}</h2><p class="lead">{e(o["p"])}</p>
<h3 style="font-size:24px;margin-top:24px">{e(o["wy"])}</h3><p style="color:#3B4656">{e(o["wyp"])}</p>{bloc("wy", "#0B1A33", "#fff")}
<h3 style="font-size:24px;margin-top:24px">{e(o["nm"])}</h3><p style="color:#3B4656">{e(o["nmp"])}</p>{bloc("nm", "#fff", "#0E1B2C")}
<div style="margin-top:26px">{"".join(f'<div style="display:grid;grid-template-columns:150px 1fr;gap:16px;border-top:1px solid #D8D2C6;padding:11px 0"><b><bdi>{NOMS[k]}</bdi></b><span>{e(v)}</span></div>' for k, v in o["d"].items())}</div><p style="font-size:12.5px;color:#4A5568;margin-top:10px">{e(o["n"])}</p>{pied}</div>'''
    q = M.T[l]["e"]; demo = f"llcfacile.com/{'ar/' if l == 'ar' else 'en/' if l == 'en' else ''}{'property-manager-app' if l == 'en' else 'gestion-conciergerie'}"
    vis = f'<div style="align-self:start;text-align:center"><img src="{M.ICIF}/{ct["ph"]}" style="width:224px;height:224px;border-radius:50%;border:5px solid #E8A33D;object-fit:cover;display:block;margin:auto"><div style="font-size:16px;color:#C9D2E0;margin-top:14px">{M.CT_T[l]}</div><div class="n" style="font-size:38px;font-weight:700;line-height:1.15"><bdi>{ct["n"]}</bdi></div></div>' if ct and ct["ph"] else f'<img src="{M.ICIF}/sarah-tenue.jpg" style="height:400px;max-width:240px;object-fit:contain">'
    fin = f'''<div class="page nav">{logo}<h2 style="margin-top:24px;font-size:48px">{e(o["fin"])}</h2><p class="lead" style="font-size:20px">{e(o["fin2"])}</p>
<div style="background:#E8A33D;color:#0B1A33;border-radius:20px;padding:20px 28px;margin-top:22px;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap">{"".join(f'<div><b><bdi>{NOMS["ultimate_launch"]}</bdi> · {e(o[et])}</b><div class="n" style="font-size:44px;font-weight:700;line-height:1.15">{eu(PRIX30[et]["ultimate_launch"][3])}</div><b>{dh(PRIX30[et]["ultimate_launch"][4])}</b> <span>{e(o["au"])} <s>{eu(PRIX30[et]["ultimate_launch"][0])}</s></span></div>' for et in ("wy", "nm"))}</div>
<div style="display:grid;grid-template-columns:1fr 240px;gap:26px;margin-top:30px"><div>{"".join(f'<div style="display:grid;grid-template-columns:44px 1fr;gap:10px;margin-bottom:18px"><div class="n g" style="font-size:36px;font-weight:700;line-height:1">{i}</div><div><h3 style="font-size:20px">{e(x)}</h3><p style="color:#D5DCE8;font-size:16px">{e(y)}</p></div></div>' for i, (x, y) in enumerate(o["st"], 1))}{"".join(f'<a href="https://wa.me/{n}" style="display:block;background:#1C7A4E;color:#fff;text-decoration:none;border-radius:14px;padding:11px 18px;margin-top:10px"><span style="font-size:13.5px">WhatsApp{"،" if l == "ar" else ","} {e(z[["fr", "ar", "en"].index(l)])}</span><br><b style="font-size:23px"><bdi dir="ltr">{v}</bdi></b></a>' for z, v, n in wa)}</div>{vis}</div>
<a href="https://llcfacile.com/conciergerie/?demo&l={l}" style="display:block;border:2px solid #E8A33D;border-radius:14px;padding:12px 20px;margin-top:22px;color:#fff;text-decoration:none"><b style="font-size:17px">{e(M.T[l]["app"]["d"])}</b> &nbsp; <bdi dir="ltr" class="g" style="font-weight:600">{demo}</bdi></a>
<h3 class="g" style="margin-top:22px">{e(q["k"])}</h3>{"".join(f'<p style="font-size:12.5px;line-height:1.45;color:#D5DCE8;margin-top:5px">{e(x)}</p>' for x in q["kn"])}{pied}</div>'''
    P = [couv, souci, app, app2, agences, gains, web, sund, compta, prix, fin]
    nom = f'LLC Facile · {e(o["big"])}' + (f' · <bdi>{ct["n"]}</bdi>' if ct else "")
    P = [re.sub(r'<div class="pied"><span>.*?</span><span>.*?</span></div>', lambda _: f'<div class="pied"><span>{nom}</span><span>{i}</span></div>', x) for i, x in enumerate(P, 1)]
    return f'<!doctype html><html lang="{l}" dir="{"rtl" if l == "ar" else "ltr"}"><meta charset="utf-8"><title>LLC Facile · {e(o["big"])}</title><style>{M.CSS}</style><body>{"".join(P)}</body></html>'
if __name__ == "__main__":
    with sync_playwright() as pw:
        try: br = pw.chromium.launch()
        except Exception: br = pw.chromium.launch(channel="chrome")
        for c in sys.argv[1:] or ["mehdi"]:
            for l in ("fr", "ar", "en"):
                f = f"{M.ICI}/_t30.html"; open(f, "w").write(brochure(l, c)); pg = br.new_page(viewport={"width": 794, "height": 1123}); pg.goto("file://" + f); pg.wait_for_timeout(500)
                print(c, l, pg.evaluate("""()=>[...document.querySelectorAll('.page')].map(p=>{const f=p.querySelector('.pied');if(!f)return 0;const t=f.getBoundingClientRect().top;return Math.round(t-Math.max(...[...p.querySelectorAll('p,li,h3,a,div,img')].filter(x=>!f.contains(x)&&!x.contains(f)).map(x=>x.getBoundingClientRect().bottom)))})"""), pg.evaluate("[...document.images].filter(i=>!i.naturalWidth).length"))
                pg.pdf(path=f"{M.RAC}/documents/agences-conciergeries-offre-30-{'' if c == 'general' else c + '-'}{M.NOM[l]}.pdf", width="794px", height="1123px", print_background=True); pg.close(); os.remove(f)
