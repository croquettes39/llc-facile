#!/usr/bin/env python3
"""Brochure PDF de l'offre « Société au Royaume-Uni » (Ltd), liée depuis la page /societe-royaume-uni.

Usage (depuis la racine du dépôt) : python3 tools/brochure/royaume-uni/make_pdf.py [--shots]
-> documents/societe-royaume-uni-llc-facile.pdf
Textes : T["uk"] de tools/content_fr.py (les mêmes que sur le site) ; prix : UK_PRICE de tools/build.py.
Photos de Sarah : ../offres/portrait.png et ../offres/tenue.png.
À relancer après tout changement de prix, de texte ou de chiffres d'impôts.
"""
import html, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import build  # noqa: E402
from content_fr import T  # noqa: E402

e = html.escape
U = T["uk"]
EUR, MAD, CHF = build.UK_PRICE
COMPTA_UNTIL = "9 mars 2027"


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
.dark { background: #0B1A33; color: #fff; }
.logo { font-family: "Inter Display", "Inter", sans-serif; font-weight: 800; letter-spacing: -0.4px; }
.logo i { color: #E8A33D; } .logo span { color: #9AA6B8; font-weight: 600; }
.head { display: flex; justify-content: space-between; align-items: center; padding: 34px 56px 14px; }
.head .logo { font-size: 18px; } .head .logo i { color: #8A6514; } .head .logo span { color: #3B4656; }
.head .tag { font-size: 12px; font-weight: 600; color: #3B4656; } .head .tag b { color: #0B1A33; }
.rule { height: 1px; background: #D9D4CA; margin: 0 56px; }
.in { padding: 20px 56px 0; }
.kicker { font-size: 11.5px; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; color: #8A6514; }
h2.t { font-family: "Inter Display", "Inter", sans-serif; font-size: 27px; line-height: 1.12; font-weight: 800; letter-spacing: -0.5px; margin-top: 6px; }
.lead { font-size: 13.5px; line-height: 1.55; color: #3B4656; margin-top: 8px; }
.card { background: #fff; border-radius: 14px; padding: 14px 16px; }
h3 { font-size: 14.5px; font-weight: 800; }
.small { font-size: 12.3px; line-height: 1.5; color: #3B4656; }
.g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.g3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
.num { flex: none; width: 28px; height: 28px; border-radius: 999px; background: #0B1A33; color: #E8A33D; font-weight: 800; font-size: 12.5px; display: inline-flex; align-items: center; justify-content: center; padding: 0 6px; }
.num.g { background: #E8A33D; color: #0B1A33; }
.big { font-family: "Inter Display", "Inter", sans-serif; font-size: 30px; font-weight: 800; color: #8A6514; line-height: 1.05; margin: 6px 0 5px; }
ul.ck { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 6px; }
ul.ck li { display: flex; gap: 8px; font-size: 12.8px; line-height: 1.45; color: #3B4656; }
ul.ck li:before { content: ""; flex: none; width: 15px; height: 15px; margin-top: 2px; background: #8A6514; -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5L20 7'/%3E%3C/svg%3E") center/contain no-repeat; }
.dark ul.ck li { color: #D5DCE6; } .dark ul.ck li:before { background: #E8A33D; }
.r { display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; border-top: 1px solid #E6E1D7; font-size: 12.5px; }
.r b { white-space: nowrap; } .r.tot { border-top: 2px solid #0B1A33; } .r.tot b { color: #8A6514; font-size: 15px; }
table.c { width: 100%; border-collapse: collapse; font-size: 12.2px; background: #fff; border-radius: 12px; overflow: hidden; }
table.c th { background: #0B1A33; color: #fff; text-align: left; padding: 8px 10px; font-size: 11.5px; }
table.c th:last-child { color: #E8A33D; }
table.c td { padding: 7px 10px; border-top: 1px solid #E6E1D7; vertical-align: top; line-height: 1.4; }
table.c td:first-child { font-weight: 700; background: #FBF8EF; }
.note { font-size: 10.8px; line-height: 1.45; color: #5A6575; }
.box { border-radius: 14px; padding: 12px 16px; background: #FBF3DF; font-size: 12.5px; line-height: 1.5; color: #3B4656; border-left: 4px solid #E8A33D; }
.foot { margin-top: auto; padding: 10px 56px 22px; display: flex; justify-content: space-between; gap: 20px; font-size: 10.8px; color: #5A6575; }
"""


def head(tag):
    return f'<div class="head"><div class="logo"><i>LLC</i> Facile<span>.com</span></div><div class="tag">Société au Royaume-Uni · <b>{e(tag)}</b></div></div><div class="rule"></div>'


def foot(i, total, left="LLC Facile est une marque de Sovereignlife immo SARL (Casablanca). Accompagnement administratif ; pour votre fiscalité personnelle, consultez un expert-comptable."):
    return f'<div class="foot"><span style="max-width:600px;line-height:1.45">{e(left)}</span><span>{i} / {total}</span></div>'


def cover(i, total):
    pts = "".join(f"<li>{e(x)}</li>" for x in U["band"]["points"])
    keys = [U["incl"][0], U["incl"][2], U["incl"][4], U["incl"][5]]
    cards = "".join(f'<div style="border:1px solid #2A3B57;border-radius:14px;padding:13px 15px"><div style="color:#E8A33D;font-weight:800;font-size:12.5px">0{k}</div><div style="margin-top:4px;font-weight:700;font-size:14px">{e(a)}</div><div style="margin-top:3px;font-size:11.8px;line-height:1.45;color:#B9C3D1">{e(b)}</div></div>' for k, (a, b) in enumerate(keys, 1))
    return f'''<section class="page dark">
<div style="display:flex;justify-content:space-between;align-items:center;padding:40px 56px 0">
<div class="logo" style="font-size:24px"><i>LLC</i> Facile<span>.com</span></div>
<div style="font-size:12px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#0B1A33;background:#E8A33D;border-radius:999px;padding:7px 14px">Nouvelle offre · Royaume-Uni</div></div>
<div style="padding:34px 56px 0"><h1 class="d" style="font-size:42px;line-height:1.08;font-weight:800;letter-spacing:-1px">{e(U["title"]).replace("100 %", "100&nbsp;%")}</h1>
<p style="margin-top:14px;font-size:15.5px;line-height:1.55;color:#D5DCE6;max-width:640px">{e(U["lead"])}</p></div>
<div style="display:flex;align-items:flex-end;gap:10px;padding:10px 56px 0">
<div style="flex:1;display:flex;flex-direction:column;gap:16px;padding-bottom:26px">
<div><div class="d" style="font-size:56px;font-weight:800;color:#E8A33D;letter-spacing:-1.5px;line-height:1">{n(EUR)} €</div>
<div style="margin-top:6px;font-size:13px;line-height:1.5;color:#D5DCE6">paiement unique · soit {n(MAD)} MAD<br><b style="color:#fff">{e(U["all_in"])}</b></div></div>
<ul class="ck">{pts}</ul>
<div style="border:1px solid #E8A33D;border-radius:14px;padding:12px 14px;font-size:12.5px;line-height:1.45;color:#fff"><b style="color:#E8A33D">Cadeau :</b> l'application « Ma compta » offerte pendant 1 an pour toute souscription jusqu'au {COMPTA_UNTIL}.</div></div>
<img src="../offres/portrait.png" style="height:390px;width:auto;display:block;margin-right:-30px"></div>
<div style="padding:0 56px;display:grid;grid-template-columns:1fr 1fr;gap:10px">{cards}</div>
<div style="margin-top:auto;padding:0 56px 26px;display:flex;justify-content:space-between;font-size:11.5px;color:#9AA6B8"><span>Fondée et dirigée par des entrepreneurs suisses</span><span>llcfacile.com/societe-royaume-uni</span></div>
</section>'''


def included(i, total):
    who = "".join(f"<li>{e(x)}</li>" for x in U["who"])
    inc = "".join(f'<div class="card"><h3>{e(a)}</h3><p class="small" style="margin-top:4px">{e(b)}</p></div>' for a, b in U["incl"])
    st = "".join(f'<div style="display:flex;gap:10px"><span class="num{" g" if k == len(U["steps"]) else ""}">{k}</span><div><h3 style="font-size:13.5px">{e(a)}</h3><p class="small">{e(b)}</p></div></div>' for k, (a, b) in enumerate(U["steps"], 1))
    return f'''<section class="page">{head("Ce qui est inclus")}
<div class="in"><div class="dark" style="border-radius:16px;padding:16px 20px"><h3 style="font-size:16px;color:#E8A33D">{e(U["who_t"])}</h3><ul class="ck" style="margin-top:8px">{who}</ul></div></div>
<div class="in"><div class="kicker">{e(U["name"])} · {n(EUR)} € tout compris</div><h2 class="t">{e(U["incl_t"])}</h2></div>
<div class="in g2" style="padding-top:12px">{inc}</div>
<div class="in"><h2 class="t" style="font-size:21px">{e(U["steps_t"])}</h2></div>
<div class="in g2" style="padding-top:10px">{st}</div>
{foot(i, total)}</section>'''


def support(i, total):
    acc = [("Un interlocuteur sur WhatsApp", "En français et en darija, de la création jusqu'au 6e mois."),
           ("Banque et encaissements", "Ouverture du compte pro (Wise, Payoneer, Airwallex) et branchement de Stripe ou PayPal, sous réserve d'acceptation."),
           ("Documents de la société", "Certificat, statuts, registre : où les trouver, à qui les envoyer."),
           ("Premières factures", "Comment facturer vos clients avec votre société britannique."),
           ("Courrier officiel et échéances", "Lettres de Companies House et des impôts britanniques, dates à ne pas manquer."),
           ("Bons réflexes", "Séparer l'argent de la société et le vôtre, garder les justificatifs, préparer le travail du comptable.")]
    ac = "".join(f'<div class="card"><h3>{e(a)}</h3><p class="small" style="margin-top:4px">{e(b)}</p></div>' for a, b in acc)
    h = U["cmp_h"]
    rows = "".join(f"<tr><td>{e(a)}</td><td>{e(b)}</td><td>{e(c)}</td></tr>" for a, b, c in U["cmp"])
    return f'''<section class="page">{head("Accompagnement")}
<div style="display:flex;gap:18px;align-items:flex-end;padding:18px 56px 0">
<div style="flex:1"><div class="kicker">Inclus dans le prix</div><h2 class="t">6 mois d'accompagnement : nous restons à vos côtés après la création</h2>
<p class="lead">Créer la société n'est que le début. Pendant 6 mois, vous avez quelqu'un à qui poser vos questions, pour démarrer sans erreur.</p></div>
<img src="../offres/tenue.png" style="height:220px;width:auto;margin-bottom:-6px"></div>
<div class="in g3" style="padding-top:14px">{ac}</div>
<div class="in"><div class="box"><b>Application « Ma compta » offerte 1 an</b> pour toute souscription jusqu'au {COMPTA_UNTIL} : vos ventes et dépenses au même endroit, vos factures en photo, et un dossier complet à donner au comptable.</div></div>
<div class="in"><h2 class="t" style="font-size:21px">{e(U["cmp_t"])}</h2></div>
<div class="in" style="padding-top:10px"><table class="c"><tr><th>{e(h[0])}</th><th>{e(h[1])}</th><th>{e(h[2])}</th></tr>{rows}</table></div>
{foot(i, total)}</section>'''


def tax_levels(x):
    return "".join(f'<div class="card"><span class="num">{e(k)}</span><h3 style="margin-top:6px">{e(a)}</h3><div class="big">{e(b)}</div><p class="small">{e(c)}</p></div>' for k, a, b, c in x["levels"])


def tax_ex(x):
    return "".join(f'<div class="card"><h3 style="margin-bottom:6px">{e(t)}</h3>' + "".join(f'<div class="r{" tot" if j == len(rows) - 1 else ""}"><span>{e(a)}</span><b>{e(b)}</b></div>' for j, (a, b) in enumerate(rows)) + "</div>" for t, rows in x["ex"])


def tax_ma(i, total):
    x = U["tax"]
    h = x["cmp_h"]
    rows = "".join(f"<tr><td>{e(a)}</td><td>{e(b)}</td><td>{e(c)}</td></tr>" for a, b, c in x["cmp"])
    return f'''<section class="page">{head("Impôts · Maroc")}
<div class="in"><div class="kicker">{e(x["k"])}</div><h2 class="t">{e(x["t"])}</h2><p class="lead">{e(x["lead"])}</p></div>
<div class="in g3" style="padding-top:12px">{tax_levels(x)}</div>
<div class="in"><h3 style="font-size:16px">{e(x["ex_t"])}</h3></div>
<div class="in g2" style="padding-top:8px">{tax_ex(x)}</div>
<div class="in"><h3 style="font-size:16px">{e(x["cmp_t"])}</h3></div>
<div class="in" style="padding-top:8px"><table class="c"><tr><th>{e(h[0])}</th><th>{e(h[1])}</th><th>{e(h[2])}</th></tr>{rows}</table></div>
{foot(i, total)}</section>'''


def tax_ma2(i, total):
    x = U["tax"]
    cards = "".join(f'<div class="card"><h3>{e(a)}</h3><p class="small" style="margin-top:4px">{e(b)}</p></div>' for a, b in x["cards"])
    return f'''<section class="page">{head("Impôts · Maroc")}
<div class="in"><div class="box"><b>{e(x["mix_t"])}</b><br>{e(x["mix"])}</div></div>
<div class="in"><h2 class="t" style="font-size:21px">Ce qu'il faut savoir si vous vivez au Maroc</h2></div>
<div class="in g2" style="padding-top:10px">{cards}</div>
<div class="in"><div style="background:#0B1A33;color:#fff;border-radius:16px;padding:18px 22px"><div class="kicker" style="color:#E8A33D">En une phrase</div><p style="margin-top:6px;font-size:15px;line-height:1.55">La société paie 19 % au Royaume-Uni sur son bénéfice. Vous payez au Maroc seulement sur ce que vous vous versez : 15 % sur les dividendes, ou le barème sur un salaire. On ne paie jamais deux fois sur le même argent.</p></div></div>
<div class="in"><p class="note">{e(x["note"])}</p></div>
{foot(i, total)}</section>'''


def tax_fr(i, total):
    f = U["tax_fr"]
    return f'''<section class="page">{head("Impôts · France")}
<div class="in"><div class="kicker">{e(f["k"])}</div><h2 class="t">{e(f["t"])}</h2><p class="lead">{e(f["lead"])}</p></div>
<div class="in g3" style="padding-top:12px">{tax_levels(f)}</div>
<div class="in"><h3 style="font-size:16px">{e(f["ex_t"])}</h3></div>
<div class="in g2" style="padding-top:8px">{tax_ex(f)}</div>
<div class="in"><div class="box">{e(f["ex_note"])}</div></div>
{foot(i, total)}</section>'''


def tax_fr2(i, total):
    f = U["tax_fr"]
    cards = "".join(f'<div class="card"><h3>{e(a)}</h3><p class="small" style="margin-top:4px">{e(b)}</p></div>' for a, b in f["cards"])
    return f'''<section class="page">{head("Impôts · France")}
<div class="in"><h2 class="t" style="font-size:21px">Ce qu'il faut savoir si vous vivez en France</h2></div>
<div class="in g2" style="padding-top:10px">{cards}</div>
<div class="in"><p class="note">{e(f["note"])}</p></div>
<div style="display:flex;gap:20px;align-items:flex-end;padding:18px 56px 0">
<div style="flex:1;background:#0B1A33;color:#fff;border-radius:16px;padding:20px 22px;margin-bottom:24px"><div class="kicker" style="color:#E8A33D">LLC ou Ltd ?</div><p style="margin-top:6px;font-size:15px;line-height:1.55">Vous hésitez entre une LLC américaine et une Ltd britannique ? Écrivez-nous : nous regardons avec vous où sont vos clients et où vous vivez, et nous vous orientons vers la solution la plus simple pour vous.</p>
<p style="margin-top:10px;font-size:14px"><b style="color:#E8A33D">France / Europe : +33 7 80 80 31 30</b> · <b style="color:#E8A33D">Maroc : +212 6 63 28 51 19</b></p></div>
<img src="../offres/tenue.png" style="height:300px;width:auto"></div>
{foot(i, total)}</section>'''


def last(i, total):
    kn = "".join(f"<li>{e(x)}</li>" for x in U["know"])
    faq = "".join(f'<div style="padding:8px 0;border-top:1px solid #E6E1D7"><h3 style="font-size:13px">{e(q)}</h3><p class="small" style="margin-top:3px">{e(a)}</p></div>' for q, a in U["faq"])
    return f'''<section class="page">{head("Questions et contact")}
<div class="in"><div class="card"><h3 style="font-size:16px">{e(U["know_t"])}</h3><ul class="ck" style="margin-top:8px">{kn}</ul></div></div>
<div class="in"><h2 class="t" style="font-size:21px">{e(U["faq_t"])}</h2><div style="margin-top:6px">{faq}</div></div>
<div class="in" style="margin-top:auto"><div style="background:#0B1A33;color:#fff;border-radius:16px;padding:18px 22px;display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:16px;align-items:center">
<div><h3 class="d" style="font-size:18px">Écrivez-nous sur WhatsApp</h3><div class="d" style="font-size:24px;font-weight:800;color:#E8A33D;margin-top:4px">{n(EUR)} € tout compris</div><div style="font-size:12px;color:#B9C3D1;margin-top:2px">contact@llcfacile.com · llcfacile.com/societe-royaume-uni</div></div>
<div><span style="font-size:10.5px;color:#B9C3D1;text-transform:uppercase;letter-spacing:1px">Maroc</span><br><b style="font-size:15px;color:#E8A33D">+212 6 63 28 51 19</b></div>
<div><span style="font-size:10.5px;color:#B9C3D1;text-transform:uppercase;letter-spacing:1px">France / Europe</span><br><b style="font-size:15px;color:#E8A33D">+33 7 80 80 31 30</b></div></div></div>
{foot(i, total)}</section>'''


PAGES = [cover, included, support, tax_ma, tax_ma2, tax_fr, tax_fr2, last]


def make():
    total = len(PAGES)
    body = "".join(fn(k, total) for k, fn in enumerate(PAGES, 1))
    return f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>LLC Facile – Société au Royaume-Uni</title><style>{CSS}</style></head><body>{body}</body></html>'


def main():
    from playwright.sync_api import sync_playwright
    src = os.path.join(HERE, "brochure.html")
    with open(src, "w", encoding="utf-8") as fh:
        fh.write(make())
    out = os.path.join(ROOT, build.UK_PDF.lstrip("/"))
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 794, "height": 1123})
        pg.goto("file://" + src)
        pg.wait_for_timeout(400)
        pg.pdf(path=out, width="210mm", height="297mm", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
        if "--shots" in sys.argv:
            for k in range(pg.locator(".page").count()):
                pg.locator(".page").nth(k).screenshot(path=f"/tmp/uk-{k + 1}.png")
        # contrôle : aucun contenu ne doit dépasser du bas de sa page
        over = pg.evaluate("""[...document.querySelectorAll('.page')].map((p,i)=>{const b=p.getBoundingClientRect();const m=[...p.querySelectorAll('.foot')].map(f=>f.getBoundingClientRect().bottom);return [i+1, Math.round((m[0]||0)-b.bottom)]})""")
        print("débordements (>0 = trop long) :", over)
        b.close()
    print("ok", out)


if __name__ == "__main__":
    main()
