#!/usr/bin/env python3
"""Présentations PDF des formules (une par offre), liées depuis les pages « détail de l'offre ».

Usage (depuis la racine du dépôt) : python3 tools/brochure/offres/make_offres.py
-> documents/offre-ultimate-llc-facile.pdf, offre-ultimate-launch-llc-facile.pdf, offre-premium-llc-facile.pdf
Textes : T["offer"] de tools/content_fr.py (les mêmes que sur le site) ; prix : tools/build.py.
Rendu : Playwright (Chromium) avec les polices Inter / Inter Display installées.
"""
import html, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import build  # noqa: E402
from content_fr import T  # noqa: E402

e = html.escape
O = T["offer"]
PL = T["pricing"]["plans"]


def n(x):
    return f"{x:,}".replace(",", " ")


CSS = """
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: "Inter", sans-serif; color: #0B1A33; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3, p, ul { margin: 0; }
.d { font-family: "Inter Display", "Inter", sans-serif; }
.page { width: 794px; height: 1123px; position: relative; overflow: hidden; page-break-after: always; background: #F4F2EE; display: flex; flex-direction: column; }
.page:last-child { page-break-after: auto; }
.logo { font-family: "Inter Display", "Inter", sans-serif; font-weight: 800; letter-spacing: -0.4px; }
.logo i { color: #E8A33D; } .logo span { color: #9AA6B8; font-weight: 600; }
.head { display: flex; justify-content: space-between; align-items: center; padding: 36px 56px 16px; }
.head .logo { font-size: 18px; } .head .logo i { color: #8A6514; } .head .logo span { color: #3B4656; }
.head .tag { font-size: 12px; font-weight: 600; color: #3B4656; } .head .tag b { color: #0B1A33; }
.rule { height: 1px; background: #D9D4CA; margin: 0 56px; }
.kicker { font-size: 12px; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; color: #8A6514; }
h2.t { font-family: "Inter Display", "Inter", sans-serif; font-size: 30px; line-height: 1.12; font-weight: 800; letter-spacing: -0.6px; margin-top: 8px; }
.lead { font-size: 15px; line-height: 1.6; color: #3B4656; margin-top: 12px; }
.card { background: #FFFFFF; border-radius: 14px; }
.num { flex: none; width: 30px; height: 30px; border-radius: 50%; background: #0B1A33; color: #E8A33D; font-weight: 800; font-size: 14px; display: flex; align-items: center; justify-content: center; }
.num.g { background: #E8A33D; color: #0B1A33; }
h3 { font-size: 15px; font-weight: 700; }
.small { font-size: 13px; line-height: 1.5; color: #3B4656; }
.foot { margin-top: auto; padding: 0 56px 26px; display: flex; justify-content: space-between; gap: 20px; font-size: 11.5px; color: #5A6575; }
ul.dots { padding-left: 18px; display: flex; flex-direction: column; gap: 6px; }
ul.ck { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 7px; }
ul.ck li { display: flex; gap: 9px; font-size: 13px; line-height: 1.45; color: #3B4656; }
ul.ck li:before { content: ""; flex: none; width: 16px; height: 16px; margin-top: 1px; background: #8A6514; -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5L20 7'/%3E%3C/svg%3E") center/contain no-repeat; }
svg.i { flex: none; width: 26px; height: 26px; fill: none; stroke: #8A6514; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
"""

ICO = {
    "company": '<path d="M3 10l9-6 9 6M5 10v8M19 10v8M9 10v8M15 10v8M3 20h18"/>',
    "shop": '<path d="M4 7h16l-1.5 12h-13z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    "compta": '<path d="M4 4h16v16H4zM8 9h8M8 13h8M8 17h5"/>',
    "acc6": '<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/>',
    "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    "truck": '<path d="M1 7h13v10H1z"/><path d="M14 10h4l3 3v4h-7"/><circle cx="5.5" cy="18.5" r="1.8"/><circle cx="17.5" cy="18.5" r="1.8"/>',
    "video": '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
}


def svg(k):
    return f'<svg class="i" viewBox="0 0 24 24">{ICO[k]}</svg>'


def head(pk):
    return (f'<div class="head"><div class="logo"><i>LLC</i> Facile<span>.com</span></div>'
            f'<div class="tag">Formule {e(PL[pk]["name"])} · <b>{n(build.PRICES[pk][0])} €</b></div></div><div class="rule"></div>')


def foot(left, i, total):
    return f'<div class="foot"><span>{e(left)}</span><span>{i} / {total}</span></div>'


def cover(pk):
    d = O["plans"][pk]
    eur, mad, _ = build.PRICES[pk]
    badge = '<div style="font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#0B1A33;background:#E8A33D;border-radius:999px;padding:7px 14px">Recommandée</div>' if pk == "ultimate_launch" else ""
    extra = ""
    if pk in build.PLAN_VALUE:
        v = build.PLAN_VALUE[pk][0]
        extra = f'<br><span style="color:#B9C3D1">valeur réelle <s>{n(v)} €</s> · vous économisez {n(v - eur)} €</span>'
    if pk in build.SPLIT:
        a, b = build.SPLIT[pk]
        extra += f'<br><span style="color:#B9C3D1">ou en 2 fois : {a[0]} € + {b[0]} €</span>'
    keys = {"ultimate": [("Votre LLC aux États-Unis", "Créée pour vous, EIN compris"), ("Banques et encaissements", "Comptes pro US, Stripe, PayPal"), ("6 mois avec vous", "Un interlocuteur sur WhatsApp")],
            "ultimate_launch": [("Votre LLC aux États-Unis", "Créée pour vous, EIN compris"), ("Votre boutique en ligne", "Shopify ou sur mesure, prête à vendre"), ("Produits et fournisseurs", "Choisis avec vous, reliés à la boutique")],
            "premium": [("Votre LLC et votre boutique", "Tout Ultimate Launch"), ("Votre 1re année gérée", "Comptabilité et déclarations"), ("Aucune échéance oubliée", "Rapport annuel et rappels")]}[pk]
    cards = "".join(f'<div style="border:1px solid #2A3B57;border-radius:14px;padding:16px 18px"><div style="color:#E8A33D;font-weight:800;font-size:13px">0{i}</div><div style="margin-top:6px;font-weight:700;font-size:15px">{e(a)}</div><div style="margin-top:4px;font-size:12.5px;line-height:1.45;color:#B9C3D1">{e(b)}</div></div>' for i, (a, b) in enumerate(keys, 1))
    return f'''<section class="page" style="background:#0B1A33;color:#FFFFFF">
<div style="display:flex;justify-content:space-between;align-items:center;padding:40px 56px 0">
<div class="logo" style="font-size:24px"><i>LLC</i> Facile<span>.com</span></div>
<div style="display:flex;gap:10px;align-items:center">{badge}<div style="font-size:12px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#E8A33D;border:1px solid #E8A33D;border-radius:999px;padding:7px 16px">Formule {e(PL[pk]["name"])}</div></div>
</div>
<div style="padding:36px 56px 0">
<h1 class="d" style="font-size:40px;line-height:1.1;font-weight:800;letter-spacing:-1px">{e(d["title"])}</h1>
<p style="margin-top:16px;font-size:16.5px;line-height:1.55;color:#D5DCE6;max-width:640px">{e(d["lead"])}</p>
</div>
<div style="margin:22px 56px 0;position:relative;height:460px;border-bottom:2px solid #E8A33D;display:flex;justify-content:flex-end;align-items:flex-end">
<img src="portrait.png" style="height:460px;width:auto;display:block;margin-right:-20px">
<div style="position:absolute;left:22px;bottom:22px;background:#0B1A33;border-radius:16px;padding:18px 22px;display:flex;align-items:center;gap:18px">
<div class="d" style="font-size:52px;font-weight:800;color:#E8A33D;letter-spacing:-1.5px;line-height:1">{n(eur)} €</div>
<div style="font-size:13px;line-height:1.45;color:#D5DCE6">paiement unique · soit {n(mad)} MAD<br><b style="color:#FFFFFF">6 mois d'accompagnement inclus</b>{extra}</div>
</div></div>
<div style="margin:26px 56px 0;display:grid;grid-template-columns:repeat(3,1fr);gap:14px">{cards}</div>
<div style="margin-top:auto;padding:0 56px 30px;display:flex;justify-content:space-between;font-size:12px;color:#9AA6B8"><span>Une LLC, c'est comme une SARL : ça s'appelle juste LLC aux États-Unis</span><span>llcfacile.com</span></div>
</section>'''


def block_card(b):
    t, lead, items = O["blocks"][b]
    li = "".join(f"<li>{e(x)}</li>" for x in items)
    return f'''<div class="card" style="padding:20px 22px;display:flex;flex-direction:column;gap:10px">
<div style="display:flex;gap:12px;align-items:center">{svg(b)}<h3 style="font-size:17px;font-weight:800">{e(t)}</h3></div>
<p class="small">{e(lead)}</p><ul class="ck">{li}</ul></div>'''


def included(pk, i, total):
    d = O["plans"][pk]
    bl = d["blocks"]
    whobox = '<div style="background:#0B1A33;color:#fff;border-radius:16px;padding:20px 22px"><h3 style="font-size:17px;font-weight:800;color:#E8A33D">' + e(O["who_t"]) + '</h3><ul class="dots" style="margin-top:10px;font-size:13px;line-height:1.5;color:#D5DCE6">' + "".join(f"<li>{e(x)}</li>" for x in d["who"]) + "</ul></div>"
    grid = "".join(block_card(b) for b in bl)
    who = ""
    if len(bl) == 3:
        grid += whobox
    elif len(bl) == 2:
        st = "".join(f'<div style="display:flex;gap:12px"><div class="num{" g" if k == len(d["steps"]) else ""}">{k}</div><div><h3 style="font-size:14px">{e(a)}</h3><p class="small">{e(b)}</p></div></div>' for k, (a, b) in enumerate(d["steps"], 1))
        who = f'<div style="margin:18px 56px 0">{whobox}</div><div style="padding:22px 56px 0"><h3 style="font-size:19px;font-weight:800">{e(O["steps_t"])}</h3></div><div style="padding:12px 56px 0;display:flex;flex-direction:column;gap:10px">{st}</div>'
    cols = "1fr 1fr"
    return f'''<section class="page">{head(pk)}
<div style="padding:24px 56px 0"><div class="kicker">Formule {e(PL[pk]["name"])}</div><h2 class="t">{e(O["incl_t"])}</h2></div>
<div style="margin:18px 56px 0;display:grid;grid-template-columns:{cols};gap:14px;align-items:start">{grid}</div>
{who}
<div style="margin:16px 56px 0;{"display:none" if len(bl) != 3 else ""}" class="small">Ouverture des comptes soumise à l'acceptation de chaque banque et plateforme. LLC anonyme vis-à-vis du public : l'IRS, la banque et Stripe connaissent votre identité.</div>
{foot("Tout est fait pour vous, 100 % en ligne", i, total)}</section>'''


def dropship(pk, i, total):
    dr = O["drop"]
    st = "".join(f'<div class="card" style="padding:16px 15px;display:flex;flex-direction:column;gap:8px"><div class="num{" g" if k == 4 else ""}">{k}</div><h3>{e(a)}</h3><p class="small">{e(b)}</p></div>' for k, (a, b) in enumerate(dr["steps"], 1))
    ex = "".join(f'<div style="display:flex;justify-content:space-between;padding:9px 0;{"border-bottom:1px solid #E6E1D8" if k < 2 else ""}"><span>{e(a)}</span><b{" style=color:#8A6514" if k == 2 else ""}>{e(b)}</b></div>' for k, (a, b) in enumerate(dr["ex"]))
    ic = ["globe", "truck", "video"]
    wd = "".join(f'<div style="display:flex;flex-direction:column;gap:5px">{svg(ic[k])}<b style="font-size:14px">{e(a)}</b><span class="small">{e(b)}</span></div>' for k, (a, b) in enumerate(dr["world"]))
    return f'''<section class="page">{head(pk)}
<div style="padding:24px 56px 0"><div class="kicker">{e(dr["k"])}</div><h2 class="t">{e(dr["t"])}</h2><p class="lead">{e(dr["lead"])}</p></div>
<div style="padding:18px 56px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:12px">{st}</div>
<div style="margin:20px 56px 0;display:flex;gap:18px">
<div style="flex:none;width:200px;height:340px;display:flex;align-items:flex-end;justify-content:center;border-bottom:2px solid #E8A33D"><img src="tenue.png" style="height:100%;width:auto;display:block"></div>
<div class="card" style="flex:1;padding:22px 24px;display:flex;flex-direction:column;gap:12px">
<div class="kicker">{e(dr["ex_t"])}</div><h3 style="font-size:19px;font-weight:800">{e(dr["ex_h"])}</h3>
<div style="font-size:14px">{ex}</div><p class="small" style="font-size:12px">{e(dr["ex_note"])}</p></div></div>
<div class="card" style="margin:18px 56px 0;padding:20px 24px;display:grid;grid-template-columns:repeat(3,1fr);gap:18px">{wd}</div>
{foot("Depuis le Maroc ou la France, avec votre société américaine", i, total)}</section>'''


def shopify(pk, i, total):
    sh = O["shopify"]
    it = "".join(f'<div><b style="color:#E8A33D">{e(a)}</b><br>{e(b)}</div>' for a, b in sh["items"])
    no = "".join(f'<div style="border:1.5px dashed #C9C2B5;border-radius:12px;padding:14px;text-align:center"><b style="font-size:14px">{x}</b></div>' for x in ("Pas de stock", "Pas d'entrepôt", "Pas de colis à envoyer", "Pas de développeur"))
    shop = O["blocks"]["shop"]
    return f'''<section class="page">{head(pk)}
<div style="padding:24px 56px 0"><div class="kicker">{e(sh["k"])}</div><h2 class="t">{e(sh["t"])}</h2><p class="lead">{e(sh["lead"])}</p></div>
<div style="margin:22px 56px 0;background:#0B1A33;color:#FFFFFF;border-radius:16px;padding:24px 26px;display:flex;flex-direction:column;gap:14px">
<h3 style="font-size:19px;font-weight:800">Pourquoi Shopify plutôt qu'un site fait maison ?</h3>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px 26px;font-size:13.5px;line-height:1.5;color:#D5DCE6">{it}</div></div>
<div style="margin:18px 56px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:12px">{no}</div>
<div class="card" style="margin:18px 56px 0;padding:20px 24px;display:flex;flex-direction:column;gap:10px">
<h3 style="font-size:17px;font-weight:800">Ce qu'on installe pour vous</h3>
<ul class="ck" style="display:grid;grid-template-columns:1fr 1fr;gap:8px 20px">{"".join(f"<li>{e(x)}</li>" for x in shop[2])}</ul></div>
<div style="margin:16px 56px 0" class="small">{e(sh["note"])} L'abonnement Shopify est à votre charge ; Shopify Payments n'est pas inclus (il demande un SSN ou un ITIN) : la boutique encaisse avec Stripe et PayPal.</div>
{foot("Une boutique clé en main, installée par nos soins", i, total)}</section>'''


def last(pk, i, total):
    d = O["plans"][pk]
    renew = f"{build.RENEW[0]} € / an"
    short = len(d["blocks"]) == 2
    st = "".join(f'<div style="display:flex;gap:14px"><div class="num{" g" if k == len(d["steps"]) else ""}">{k}</div><div style="display:flex;flex-direction:column;gap:2px"><h3>{e(a)}</h3><p class="small">{e(b)}</p></div></div>' for k, (a, b) in enumerate(d["steps"], 1))
    kn = "".join(f"<li>{e(x.replace('{renew}', renew))}</li>" for x in d["know"])
    if short:
        fq = "".join(f'<div class="card" style="padding:16px 20px"><h3>{e(q)}</h3><p class="small" style="margin-top:4px">{e(a)}</p></div>' for q, a in d["faq"])
        top = f'<div style="padding:22px 56px 0"><div class="kicker">Formule {e(PL[pk]["name"])}</div><h2 class="t">{e(O["faq_t"])}</h2></div><div style="padding:16px 56px 0;display:flex;flex-direction:column;gap:12px">{fq}</div>'
    else:
        top = f'<div style="padding:22px 56px 0"><div class="kicker">Clé en main</div><h2 class="t">{e(O["steps_t"])}</h2></div><div style="padding:16px 56px 0;display:flex;flex-direction:column;gap:12px">{st}</div>'
    who = ""
    if len(d["blocks"]) > 3:
        who = '<div class="card" style="padding:16px 20px"><h3 style="font-size:15px;font-weight:800">' + e(O["who_t"]) + '</h3><ul class="ck" style="margin-top:8px">' + "".join(f"<li>{e(x)}</li>" for x in d["who"]) + "</ul></div>"
    return f'''<section class="page">{head(pk)}
{top}
<div style="margin:20px 56px 0;display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start">
<div class="card" style="padding:18px 20px;display:flex;flex-direction:column;gap:10px"><h3 style="font-size:16px;font-weight:800">{e(O["know_t"])}</h3><ul class="dots small" style="font-size:12px">{kn}</ul></div>
<div style="display:flex;flex-direction:column;gap:14px">{who}
<div style="background:#0B1A33;color:#FFFFFF;border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:12px">
<div style="display:flex;justify-content:space-between;align-items:baseline"><h3 class="d" style="font-size:18px;font-weight:800">Écrivez-nous sur WhatsApp</h3><div class="d" style="font-size:22px;font-weight:800;color:#E8A33D;white-space:nowrap">{n(build.PRICES[pk][0])} €</div></div>
<div><span style="font-size:11px;color:#B9C3D1;text-transform:uppercase;letter-spacing:1px">Maroc</span><br><b style="font-size:16px;color:#E8A33D">+212 6 63 28 51 19</b></div>
<div><span style="font-size:11px;color:#B9C3D1;text-transform:uppercase;letter-spacing:1px">France / Europe</span><br><b style="font-size:16px;color:#E8A33D">+33 7 80 80 31 30</b></div>
<div style="font-size:13px;line-height:1.5">contact@llcfacile.com<br>Commander : <b>llcfacile.com/commander</b></div>
</div></div></div>
<div class="foot" style="padding-top:14px"><span style="max-width:600px;line-height:1.45">LLC Facile est une marque de Sovereignlife immo SARL (Casablanca). Une équipe avec juriste et comptable ; pour votre fiscalité personnelle, nous vous orientons vers un expert-comptable. Prix en dirhams indicatif.</span><span>{i} / {total}</span></div>
</section>'''


def make(pk):
    shop = "shop" in O["plans"][pk]["blocks"]
    pages = [cover] + [included] + ([dropship, shopify] if shop else []) + [last]
    total = len(pages)
    body = cover(pk) + "".join(fn(pk, k, total) for k, fn in enumerate(pages[1:], 2))
    return f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>LLC Facile – Formule {e(PL[pk]["name"])}</title><style>{CSS}</style></head><body>{body}</body></html>'


def main():
    from playwright.sync_api import sync_playwright
    shots = "--shots" in sys.argv
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 794, "height": 1123})
        for pk in build.PRICES:
            src = os.path.join(HERE, f"offre-{pk.replace('_', '-')}.html")
            with open(src, "w", encoding="utf-8") as fh:
                fh.write(make(pk))
            pg.goto("file://" + src)
            pg.wait_for_timeout(300)
            out = os.path.join(ROOT, build.OFFER_PDF[pk].lstrip("/"))
            pg.pdf(path=out, width="210mm", height="297mm", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
            if shots:
                for k in range(pg.locator(".page").count()):
                    pg.locator(".page").nth(k).screenshot(path=f"/tmp/{pk}-{k + 1}.png")
            print("ok", out)
        b.close()


if __name__ == "__main__":
    main()
