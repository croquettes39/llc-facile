#!/usr/bin/env python3
"""Script d'appel France « Trouver des clients à l'étranger » pour les apporteurs (10 déc. 2026, demandé par Angélica).

Usage : python3 tools/brochure/script-international/make_pdf.py [--shots]
-> admin/documents/Script-France-clients-etranger.pdf
Chiffres vérifiés le 10 déc. 2026 (sources en bas de page 1) : à mettre à jour chaque trimestre.
Ne jamais parler de « récession » tant que l'Insee ne l'annonce pas ; ne jamais promettre moins d'impôts.
"""
import html, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import build  # noqa: E402

e = html.escape
UL, U, P = build.PRICES["ultimate_launch"][0], build.PRICES["ultimate"][0], build.PRICES["premium"][0]
NM = build.PROMO_NM[0]
OUT = "admin/documents/Script-France-clients-etranger.pdf"

CSS = open(os.path.join(ROOT, "tools/brochure/royaume-uni/make_pdf.py"), encoding="utf-8").read().split('CSS = """', 1)[1].split('"""', 1)[0]
CSS += """
.say { background:#fff; border-left:4px solid #E8A33D; border-radius:12px; padding:11px 15px; font-size:13px; line-height:1.55; color:#0B1A33; }
.say b { color:#8A6514; }
.q { font-size:12.5px; line-height:1.5; color:#3B4656; }
.q b { color:#0B1A33; }
.stat { background:#fff; border-radius:14px; padding:12px 14px; }
.stat .v { font-family:"Inter Display","Inter",sans-serif; font-size:26px; font-weight:800; line-height:1.05; }
.stat .v.r { color:#B42318; } .stat .v.g { color:#1F7A4D; }
.stat .l { font-size:11.8px; line-height:1.4; color:#3B4656; margin-top:4px; }
.no { background:#FDECEC; border-left:4px solid #B42318; border-radius:12px; padding:10px 14px; font-size:12.3px; line-height:1.55; color:#5A1A14; }
"""


def head(tag):
    return f'<div class="head"><div class="logo"><i>LLC</i> Facile<span>.com</span></div><div class="tag">Script d\'appel France · <b>{e(tag)}</b></div></div><div class="rule"></div>'


def foot(i, total):
    return f'<div class="foot"><span style="max-width:600px;line-height:1.45">Document interne pour les apporteurs d\'affaires LLC Facile. Chiffres vérifiés le 10 décembre 2026. Ne jamais promettre moins d\'impôts ni des ventes garanties.</span><span>{i} / {total}</span></div>'


def stat(v, cls, l):
    return f'<div class="stat"><div class="v {cls}">{v}</div><div class="l">{l}</div></div>'


def p1(i, t):
    fr = "".join([
        stat("0,4 %", "r", "croissance prévue en France en 2026 : l'Insee parle d'une économie qui « décroche »"),
        stat("−0,1 %", "r", "le PIB français a reculé au 3e trimestre 2026, après 0,0 % au 2e"),
        stat("+0,2 %", "r", "seulement pour la consommation des ménages en 2026 (Banque de France)"),
        stat("71 153", "r", "entreprises en défaillance sur 12 mois à fin octobre 2026, environ 20 % de plus qu'avant le Covid"),
    ])
    mo = "".join([
        stat("3,1 %", "g", "croissance mondiale prévue en 2026 (FMI)"),
        stat("2,3 %", "g", "États-Unis : le plus grand marché du monde, porté par l'IA"),
        stat("6,5 %", "g", "Inde, et une Asie dopée par l'intelligence artificielle"),
        stat("2,5 %", "g", "Espagne, moteur de la zone euro ; Suisse, Belgique et Canada francophones à portée de main"),
    ])
    return f'''<section class="page">{head("Pourquoi aller chercher des clients à l'étranger")}
<div class="in"><div class="kicker">Le message à faire passer</div><h2 class="t">La France frôle la récession. L'argent, lui, est ailleurs.</h2>
<p class="lead">Le PIB recule, la consommation est à l'arrêt, les faillites n'ont jamais été aussi nombreuses depuis plus de dix ans. Les indépendants du numérique, de la vidéo, du coaching ou du bien-être le vivent tous : moins de devis signés, des budgets qui fondent. Votre rôle : leur montrer qu'il y a toujours de l'argent à gagner, mais plus seulement en France, et que la LLC (ou la Ltd britannique) est l'outil pour aller le chercher.</p></div>
<div class="in"><h3 style="font-size:15px">La France en 2026</h3></div>
<div class="in g2" style="padding-top:8px;grid-template-columns:1fr 1fr 1fr 1fr">{fr}</div>
<div class="in"><h3 style="font-size:15px">Pendant ce temps, ailleurs</h3></div>
<div class="in g2" style="padding-top:8px;grid-template-columns:1fr 1fr 1fr 1fr">{mo}</div>
<div class="in"><div class="no"><b>Les bons mots (tous vérifiables) :</b> « la France frôle la récession : le PIB a reculé au 3e trimestre », « l'Insee dit que l'économie française décroche », « 71 000 faillites en un an, 20 % de plus qu'avant le Covid », « la consommation est à l'arrêt ». Ne dites pas « la France est en récession » tant que l'Insee ne l'annonce pas (il faut deux trimestres de baisse d'affilée) : un client qui vérifie vous ferait perdre la vente. Évitez de citer le Golfe : la guerre au Moyen-Orient y freine l'activité.</div></div>
<div class="in"><p class="note"><b>Sources :</b> Insee, note de conjoncture de septembre 2026 (prévision 0,4 %) ; DG Trésor, flash conjoncture du 30 octobre 2026 (PIB T3 −0,1 %) ; Banque de France, projections de juin 2026 (consommation +0,2 %) et statistiques de défaillances d'octobre 2026 (71 153) ; FMI, Perspectives de l'économie mondiale d'octobre 2026 (monde 3,1 %, États-Unis 2,3 %, Inde 6,5 %, Espagne 2,5 %, zone euro 1,1 %).</p></div>
{foot(i, t)}</section>'''


def p2(i, t):
    steps = [
        ("1. Accroche (20 secondes)", "Bonjour, [prénom] de LLC Facile. Je vous appelle parce que vous êtes [agence web / vidéaste / coach / thérapeute] et qu'en ce moment beaucoup de professionnels comme vous nous disent que <b>les clients français dépensent moins</b>. Est-ce que vous le ressentez aussi ?"),
        ("2. Le constat (laisser parler, puis appuyer)", "Ce n'est pas qu'une impression : <b>la France frôle la récession</b>. Le PIB a reculé au 3e trimestre, l'Insee parle d'une économie qui « décroche », la consommation est à l'arrêt et on compte <b>plus de 71 000 faillites</b> en un an. Pendant ce temps, l'économie américaine progresse de plus de 2 %. <b>Il y a de l'argent à faire, mais il n'est plus en France</b> : il est à l'étranger, et vos services se vendent à distance."),
        ("3. La question qui ouvre", "Avez-vous déjà pensé à travailler avec des clients à l'étranger ? Aux États-Unis, au Canada, en Suisse, en Belgique, ou auprès des francophones expatriés ?"),
        ("4. La solution LLC", "Pour vendre à l'international, il vous faut les bons outils : <b>une société américaine (LLC)</b>, un <b>compte pro en dollars</b> (Mercury, Wise, Airwallex), <b>Stripe et PayPal</b> pour encaisser partout, un <b>numéro de téléphone américain</b> et une adresse aux États-Unis. Avec une société américaine, <b>vous gagnez en visibilité et en confiance</b> : les clients étrangers achètent plus facilement à une société de leur pays ou reconnue à l'international. Et au Wyoming, il n'y a <b>0 % d'impôt d'État sur les sociétés</b> (vos impôts personnels restent dus dans votre pays de résidence, un comptable vous l'explique)."),
        ("5. Ce qu'on fait pour vous", f"On crée tout en ligne, en français : la LLC, le numéro fiscal américain, les comptes, Stripe et PayPal, et on vous accompagne <b>6 mois</b>. Notre formule recommandée, c'est <b>Ultimate Launch à {UL} €</b>, payable en 2 fois, avec la boutique ou le site en ligne pour vendre. Il y a aussi Ultimate à {U} € et Premium à {P} €, et si vous visez surtout l'Europe, une <b>société au Royaume-Uni (Ltd) à 349 € tout compris</b>. Et jusqu'au 31 décembre, l'offre Nouveau-Mexique est à <b>{NM} €</b>."),
        ("6. Conclure", "Je vous envoie la brochure et le lien sur WhatsApp, et on en reparle demain à la même heure ? Quel est le meilleur numéro WhatsApp pour vous ?"),
    ]
    st = "".join(f'<div class="in" style="padding-top:12px"><h3 style="font-size:14px;margin-bottom:5px">{e(a)}</h3><div class="say">{b}</div></div>' for a, b in steps)
    return f'''<section class="page">{head("Le script")}
<div class="in"><div class="kicker">À dire au téléphone</div><h2 class="t">L'appel en 6 étapes</h2>
<p class="lead">Parlez de leur chiffre d'affaires, pas de fiscalité. Le but : qu'ils voient la LLC comme un outil pour gagner des clients étrangers.</p></div>
{st}
{foot(i, t)}</section>'''


def p3(i, t):
    ideas = [
        ("Agences web, développeurs, community managers", "Sites, apps et réseaux sociaux pour des PME américaines et canadiennes, souvent payés 2 à 3 fois plus qu'en France. Plateformes : Upwork, Fiverr, LinkedIn."),
        ("Vidéastes, monteurs, motion designers", "Montage pour créateurs YouTube et marques étrangères, entièrement à distance, payé en dollars."),
        ("Coachs et formateurs", "Programmes en ligne vendus aux francophones du monde entier (Québec, Suisse, Belgique, expatriés) et formations en anglais."),
        ("Thérapeutes, sophrologues, naturopathes", "Séances en visio pour les Français et francophones expatriés, qui cherchent un praticien dans leur langue. Paiement en ligne avec Stripe."),
    ]
    idx = "".join(f'<div class="card"><h3>{e(a)}</h3><p class="small" style="margin-top:4px">{e(b)}</p></div>' for a, b in ideas)
    obj = [
        ("« Je n'ai pas de clients à l'étranger. »", "Justement : sans outils pour encaisser en dollars et une société que les clients étrangers reconnaissent, c'est difficile d'en trouver. La LLC, c'est la porte d'entrée. On vous montre aussi où les chercher."),
        ("« Je ne parle pas anglais. »", "Vous pouvez commencer par les francophones : Québec, Suisse, Belgique, Afrique francophone et les millions de Français expatriés. Et les outils de traduction par l'IA font le reste."),
        ("« Je vais payer moins d'impôts ? »", "Non, et on ne vous le promet pas : vous restez imposé en France. L'intérêt, c'est de trouver plus de clients et d'encaisser facilement partout dans le monde. Un expert-comptable déclare la LLC en France."),
        ("« C'est cher. »", f"{UL} € en 2 fois, c'est souvent moins qu'un seul client étranger. Et jusqu'au 31 décembre, l'offre Nouveau-Mexique est à {NM} €."),
    ]
    ob = "".join(f'<div style="padding:7px 0;border-top:1px solid #E6E1D7"><h3 style="font-size:13px">{e(q)}</h3><p class="q" style="margin-top:3px">{e(a)}</p></div>' for q, a in obj)
    return f'''<section class="page">{head("Idées et objections")}
<div class="in"><div class="kicker">Adapter l'appel au métier</div><h2 class="t" style="font-size:22px">Où trouver des clients à l'étranger, selon le métier</h2></div>
<div class="in g2" style="padding-top:10px">{idx}</div>
<div class="in"><h2 class="t" style="font-size:21px">Les objections</h2><div style="margin-top:6px">{ob}</div></div>
<div class="in"><div class="no"><b>Phrases interdites :</b> « 0 impôt » tout court (dites « 0 % d'impôt d'État au Wyoming, vos impôts restent dus en France »), « le fisc ne saura rien », « la France est en récession » (dites « frôle la récession »), « vous allez doubler votre chiffre d'affaires », « clients garantis ». Paiement uniquement par le lien officiel LLC Facile, jamais en espèces ni à l'apporteur.</div></div>
<div class="in"><div class="say"><b>Message WhatsApp après l'appel :</b> Bonjour [prénom], merci pour notre échange ! Comme promis, voici la présentation de LLC Facile pour vendre vos services à l'étranger : société américaine, compte en dollars, Stripe et PayPal, 6 mois d'accompagnement en français. Le lien pour commencer : llcfacile.com/commander?code=[VOTRE CODE]. Je vous rappelle demain comme convenu.</div></div>
{foot(i, t)}</section>'''


PAGES = [p1, p2, p3]


def main():
    from playwright.sync_api import sync_playwright
    body = "".join(fn(k, len(PAGES)) for k, fn in enumerate(PAGES, 1))
    doc = f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Script France – clients à l\'étranger</title><style>{CSS}</style></head><body>{body}</body></html>'
    src = os.path.join(HERE, "script.html")
    open(src, "w", encoding="utf-8").write(doc)
    out = os.path.join(ROOT, OUT)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 794, "height": 1123})
        pg.goto("file://" + src); pg.wait_for_timeout(300)
        pg.pdf(path=out, width="210mm", height="297mm", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
        over = pg.evaluate("""[...document.querySelectorAll('.page')].map((p,i)=>{const b=p.getBoundingClientRect();const f=p.querySelector('.foot').getBoundingClientRect();return [i+1, Math.round(f.bottom-b.bottom)]})""")
        print("débordements :", over)
        if "--shots" in sys.argv:
            for k in range(pg.locator(".page").count()):
                pg.locator(".page").nth(k).screenshot(path=f"/tmp/sc-{k + 1}.png")
        b.close()
    print("ok", out)


if __name__ == "__main__":
    main()
