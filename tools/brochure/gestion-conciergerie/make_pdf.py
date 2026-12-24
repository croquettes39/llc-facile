"""Brochure complète de Gestion Conciergerie (11 pages A4, 3 langues). python3 make_pdf.py -> documents/gestion-conciergerie-{fr,darija,en}.pdf"""
import os
import re
from html import escape as _e
from playwright.sync_api import sync_playwright
from textes import T, WA
import sys
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "agences-conciergeries"))
from offre30 import PRIX30, NOMS, O  # prix à -30 % (24 déc. 2026) : page « tous les tarifs »
def e(x):
    x = re.sub(r"(?<=\d) (?=\d{3})", "\u00a0", x); x = re.sub(r" ([:?!»%€])", "\u00a0\\1", x).replace("« ", "«\u00a0"); return _e(x)
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.abspath(ICI + "/../../..")
NOM = {"fr": "francais", "ar": "darija", "en": "anglais"}
CSS = """@page{size:794px 1123px;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact}body,h1,h2,h3,p,ul{margin:0;padding:0}
body{font:15px/1.5 Inter,"IBM Plex Sans Arabic",sans-serif;color:#0E1B2C}h1,h2,h3{font-family:"Inter Display","IBM Plex Sans Arabic",sans-serif;letter-spacing:-.015em}[dir=rtl] h1,[dir=rtl] h2,[dir=rtl] h3{letter-spacing:0}
.page{width:794px;height:1123px;overflow:hidden;position:relative;background:#F4F2EE;break-after:page;display:flex;flex-direction:column}.page:last-child{break-after:auto}
.nav{background:#0B1A33;color:#fff}h2{font-size:36px;line-height:1.14}h3{font-size:16.5px;line-height:1.3}
.logo{font:italic 700 21px "Inter Display",Inter;direction:ltr}.logo b{color:#E8A33D}.logo i{color:#A9B4C6;font-weight:500;font-size:14px}
.tel{border:6px solid #1D2E4E;border-radius:26px;display:block;background:#fff}
.pied{position:absolute;bottom:22px;inset-inline:52px;display:flex;justify-content:space-between;font-size:11.5px;color:#4A5568}.nav .pied{color:#C9D2E0}
.haut{padding:46px 52px 0;height:496px;display:grid;grid-template-columns:1fr 416px;gap:26px}.haut p{margin-top:16px;font-size:17px;color:#D5DCE8}
.fs{padding:60px 52px 0;display:grid;grid-template-columns:1fr 1fr;column-gap:40px;row-gap:24px}.gr h3{font-size:18.5px}.gr p{font-size:16px!important;margin-top:4px}.fs p{color:#3B4656;font-size:14.5px;margin-top:3px}.fs>div{border-top:2px solid #D9B25A;padding-top:11px}
.chips{display:flex;flex-wrap:wrap;gap:8px 9px;margin-top:14px}.chips span{background:#FBE7E3;color:#7D2A1A;font-weight:600;font-size:13.5px;padding:5px 11px;border-radius:99px}
.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.g4 h3{margin-top:14px}.g4 p{font-size:13.5px;line-height:1.42;margin-top:4px;color:#D5DCE8}
.listes{columns:2;column-gap:44px;padding:0 52px}.listes div{break-inside:avoid;margin-bottom:21px}.listes h3{color:#8A6514;font-size:18px;margin-bottom:6px}.listes li,.ok li{list-style:none;padding-inline-start:22px;position:relative;font-size:14.5px;margin-bottom:3px}
.listes li:before,.ok li:before{content:"";position:absolute;inset-inline-start:1px;top:6px;width:11px;height:6px;border:solid #1C7A4E;border-width:0 0 2.5px 2.5px;transform:rotate(-45deg)}.ok li:before{border-color:#E8A33D}
"""
def im(l, n, w, extra=""):
    if n[0] == "@": l, n = "ar", n[1:]
    return f'<img class="tel" src="file://{ICI}/ecrans/{l}/{n}.jpg" style="width:{w}px;{extra}">'
def html(l):
    t = T[l]; n = [1]
    logo = '<div class="logo"><b>LLC</b>Facile<i>.com</i></div>'
    def pied(x=""): n[0] += 1; return f'<div class="pied"><span>{e(x or t["ex"])}</span><span>{n[0]}</span></div>'
    P = [f'''<div class="page nav" style="padding:48px 52px 0">{logo}<div style="margin-top:44px;font-size:17px;color:#C9D2E0">{e(t["haut"])}</div>
<div style="margin-top:8px;color:#E8A33D;font:700 30px 'Inter Display',Inter">Gestion Conciergerie</div><h1 style="font-size:{58 if l!="fr" else 56}px;line-height:1.08;margin-top:14px;max-width:660px">{e(t["h1"])}</h1><p style="font-size:19px;margin-top:20px;max-width:600px;color:#D5DCE8">{e(t["lead"])}</p>
<ul class="ok" style="margin-top:26px">{"".join(f'<li style="font-size:17.5px;font-weight:600;margin-bottom:9px;padding-inline-start:28px">{e(x)}</li>' for x in t["couv"])}</ul>
<div style="position:absolute;bottom:0;inset-inline:52px 0;height:470px">{im(l,"jour",214,"position:absolute;top:0;inset-inline-start:0;")}{im(l,"souci-photo",214,"position:absolute;top:48px;inset-inline-start:190px;")}<img src="file://{ICI}/../offres/portrait.png" style="position:absolute;bottom:0;inset-inline-end:-10px;width:356px"></div></div>''']
    b = t["pb"]
    P.append(f'''<div class="page"><div class="nav" style="padding:38px 52px 24px"><h2>{e(b["h"])}</h2><p style="margin:10px 0 22px;font-size:17px;color:#D5DCE8;max-width:620px">{e(b["p"])}</p><div class="g4">{"".join(f'<div>{im(l,i,158)}<h3><span style="color:#E8A33D">{k}.</span> {e(a)}</h3><p>{e(d)}</p></div>' for k,(i,(a,d)) in enumerate(zip(["signaler","jour","souci-photo","reparateur"],b["et"]),1))}</div></div>
<div style="padding:26px 52px 0"><h2 style="font-size:25px">{e(b["t"])}</h2><div class="chips">{"".join(f"<span>{e(x)}</span>" for x in b["l"])}</div></div><div class="fs" style="padding-top:26px;row-gap:15px">{"".join(f"<div><h3>{e(a)}</h3><p>{e(d)}</p></div>" for a,d in b["f"])}</div>{pied()}</div>''')
    for p in t["pages"]:
        P.append(f'''<div class="page"><div class="nav haut"><div>{logo}<h2 style="margin-top:46px">{e(p["h"])}</h2><p>{e(p["p"])}</p></div><div style="position:relative">{im(l,p["im"][0],216,"position:absolute;top:8px;inset-inline-start:0;")}{im(l,p["im"][1],216,"position:absolute;top:44px;inset-inline-end:-10px;")}</div></div>
<div class="fs gr">{"".join(f"<div><h3>{e(a)}</h3><p>{e(d)}</p></div>" for a,d in p["f"])}</div>{pied()}</div>''')
    P.append(f'''<div class="page"><div style="padding:46px 52px 26px">{logo.replace("<b>LLC</b>Facile",'<b>LLC</b><span>Facile</span>')}<h2 style="margin-top:26px">{e(t["tout"])}</h2><p style="font-size:17px;margin-top:10px;color:#3B4656">{e(t["tout_p"])}</p></div><div class="listes">{"".join(f"<div><h3>{e(a)}</h3><ul>{''.join(f'<li>{e(x)}</li>' for x in li)}</ul></div>" for a,li in t["listes"])}</div>{pied(" ")}</div>''')
    o = O[l]; sep = "," if l == "en" else "\u00a0"; cur = "درهم" if l == "ar" else "DH"
    eu = lambda x: '<bdi dir="ltr" style="white-space:nowrap">' + (f"€{x}" if l == "en" else f"{x}\u00a0€") + "</bdi>"
    def bloc(et, fond, coul):
        r = ""
        for k, v in PRIX30[et].items():
            hi = k == "ultimate_launch"; dh = f"{v[4]:,}".replace(",", sep)
            r += f'''<div style="background:{"#E8A33D" if hi else fond};color:{"#0B1A33" if hi else coul};border-radius:16px;padding:14px 16px 17px"><div style="min-height:21px;font-size:12.5px;font-weight:700">{e(o["rec"]) if hi else ""}</div><b style="font-size:18px"><bdi>{NOMS[k]}</bdi></b><div style="font:700 44px/1.1 'Inter Display',Inter;margin-top:4px">{eu(v[3])}</div><b style="font-size:16px"><bdi>{dh} {cur}</bdi></b><div style="font-size:14px;margin-top:4px">{e(o["au"])} <s>{eu(v[0])}</s></div></div>'''
        return f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:12px">{r}</div>'
    P.append(f'''<div class="page" style="padding:46px 52px 0"><h2>{e(o["t"])}</h2><p style="font-size:17px;margin-top:10px;color:#3B4656">{e(o["tag"])}. {e(o["p"])}</p>
<h3 style="font-size:24px;margin-top:22px">{e(o["wy"])}</h3><p style="color:#3B4656">{e(o["wyp"])}</p>{bloc("wy", "#0B1A33", "#fff")}
<h3 style="font-size:24px;margin-top:22px">{e(o["nm"])}</h3><p style="color:#3B4656">{e(o["nmp"])}</p>{bloc("nm", "#fff", "#0E1B2C")}
<div style="margin-top:24px">{"".join(f'<div style="display:grid;grid-template-columns:150px 1fr;gap:16px;border-top:1px solid #D8D2C6;padding:11px 0"><b><bdi>{NOMS[k]}</bdi></b><p>{e(v)}</p></div>' for k, v in o["d"].items())}</div><p style="font-size:12.5px;color:#4A5568;margin-top:8px">{e(o["n"])}</p>{pied(o["big"])}</div>''')
    pr = t["prix"]
    P.append(f'''<div class="page nav" style="padding:44px 52px 0">{logo}<h2 style="margin-top:28px;font-size:40px">{e(t["fin"])}</h2><p style="font-size:16.5px;margin-top:12px;color:#D5DCE8;max-width:640px">{e(t["fin_p"])}</p>
<div style="background:#E8A33D;color:#0B1A33;border-radius:20px;padding:24px 28px;margin-top:24px"><h3 style="font-size:20px">{e(t["offre"])}</h3><div style="display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;margin-top:4px"><b style="font:700 48px/1.1 'Inter Display',Inter"><bdi dir="ltr">{pr[0]}</bdi></b><b style="font-size:21px"><bdi dir="ltr">{pr[1]}</bdi></b><span style="font-weight:600">{e(pr[2])}</span></div><p style="font-weight:700;margin-top:10px;font-size:15.5px">{e(t["cadeau"])}</p></div>
<div style="display:grid;grid-template-columns:1fr 262px;gap:26px;margin-top:24px"><div><ul class="ok">{"".join(f'<li style="font-size:15.5px;margin-bottom:8px;padding-inline-start:26px">{e(x)}</li>' for x in t["inclus"])}</ul>
<a href="https://{t["essai_u"]}" style="display:block;color:#fff;text-decoration:none;border:2px solid #E8A33D;border-radius:14px;padding:13px 18px;margin-top:16px"><b style="font-size:17px">{e(t["essai"])}</b><br><bdi dir="ltr" style="color:#E8A33D;font-weight:600">{t["essai_u"]}</bdi></a></div><img src="file://{ICI}/../offres/tenue.png" style="height:372px;max-width:262px;object-fit:contain;object-position:bottom;align-self:end"></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">{"".join(f'<a href="https://wa.me/{x[4]}" style="background:#1C7A4E;color:#fff;text-decoration:none;border-radius:14px;padding:12px 18px"><span style="font-size:13.5px">WhatsApp, {e(x[["fr","ar","en"].index(l)])}</span><br><b style="font-size:20px"><bdi dir="ltr">{x[3]}</bdi></b></a>' for x in WA)}</div>
<h3 style="margin-top:20px;color:#E8A33D">{e(t["savoir_t"])}</h3><ul style="margin-top:6px;list-style:none">{"".join(f'<li style="font-size:12.5px;line-height:1.45;color:#D5DCE8;margin-bottom:3px">{e(x)}</li>' for x in t["savoir"])}</ul>{pied("contact@llcfacile.com · llcfacile.com")}</div>''')
    return f'<!doctype html><html lang="{l}" dir="{"rtl" if l=="ar" else "ltr"}"><meta charset="utf-8"><title>{e(t["titre"])}</title><style>{CSS}</style><body>{"".join(P)}</body></html>'
if __name__ == "__main__":
    with sync_playwright() as p:
        br = p.chromium.launch()
        for l in T:
            f = f"{ICI}/_{l}.html"; open(f, "w").write(html(l)); pg = br.new_page(viewport={"width": 794, "height": 1123}); pg.goto("file://" + f); pg.wait_for_timeout(500)
            print(l, pg.evaluate("""()=>[...document.querySelectorAll('.page')].map((p,i)=>{const f=p.querySelector('.pied');if(!f)return 0;const t=f.getBoundingClientRect().top;return Math.round(t-Math.max(...[...p.querySelectorAll('p,li,h3,a,.chips')].filter(x=>!f.contains(x)).map(x=>x.getBoundingClientRect().bottom)))})"""))
            pg.pdf(path=f"{RAC}/documents/gestion-conciergerie-{NOM[l]}.pdf", width="794px", height="1123px", print_background=True); os.remove(f)
