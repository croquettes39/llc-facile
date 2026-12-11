#!/usr/bin/env python3
"""Script de la vidéo promo « Le Maroc, ouvert sur le monde » (≈ 1 min 30), écrit le 11 déc. 2026 avec Angélica.

Usage : python3 tools/brochure/script-video/make_pdf.py [--shots]
-> admin/documents/Script-video-LLC-Facile-Maroc.pdf (admin → Documents, usage interne)
Choix d'Angélica : aucun prix dans la vidéo (« viens découvrir, on te propose l'offre qui te correspond »),
« trois comptes bancaires pro » et « trois solutions de paiement » dits clairement.
À refaire après le 9 mars 2027 (Ma compta offerte 1 an jusqu'à cette date).
"""
import html, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
OUT = "admin/documents/Script-video-LLC-Facile-Maroc.pdf"
e = html.escape

CSS = open(os.path.join(ROOT, "tools/brochure/royaume-uni/make_pdf.py"), encoding="utf-8").read().split('CSS = """', 1)[1].split('"""', 1)[0]
CSS += """
.sc { display:grid; grid-template-columns:92px 1fr; gap:14px; background:#fff; border-radius:14px; padding:12px 16px; margin-top:9px; }
.sc .tc { font-family:"Inter Display","Inter",sans-serif; font-weight:800; font-size:15px; color:#8A6514; line-height:1.15; }
.sc .tc small { display:block; font-family:"Inter",sans-serif; font-size:11px; font-weight:700; color:#0B1A33; margin-top:3px; letter-spacing:.3px; text-transform:uppercase; }
.sc .vis { font-size:11.8px; line-height:1.45; color:#5A6575; font-style:italic; }
.sc .vo { font-size:13.4px; line-height:1.55; color:#0B1A33; margin-top:5px; padding-left:10px; border-left:3px solid #E8A33D; }
.sc .vo b { color:#8A6514; }
.sc .ec { font-size:11.8px; margin-top:5px; color:#0B1A33; font-weight:700; }
.sc.star { background:#FBF3DF; }
"""

S = [
    ("0–5 s", "Accroche", "Quelqu'un devant son ordinateur, un paiement client refusé à l'écran.",
     "« Tu veux vendre à l'international… mais au Maroc, impossible d'avoir Stripe ? »", None),
    ("5–12 s", "Le problème", "Logos Stripe et PayPal barrés, drapeau du Maroc.",
     "« Stripe n'est pas disponible au Maroc. Résultat : tu perds des clients, ta boutique ne peut pas encaisser, et tu passes pour un amateur. »", None),
    ("12–20 s", "La solution", "Logo LLC Facile, drapeau américain, document « LLC ».",
     "« La solution, c'est une LLC américaine. Une LLC, c'est comme une SARL : ça s'appelle juste LLC aux États-Unis. »", None),
    ("20–38 s", "Ce qu'on fait", "Des coches qui apparaissent une à une, puis « x3 » en gros pour les banques et « x3 » pour les paiements.",
     "« Avec LLC Facile, on s'occupe de tout : la création de ta société au Wyoming, l'EIN, une adresse et un numéro américains. Pour les banques, pas un, pas deux, mais <b>trois comptes bancaires pro</b> : Mercury, Wise et Airwallex. Pour les paiements, <b>trois solutions</b> : Stripe, PayPal et Payoneer. »", None),
    ("38–55 s", "La boutique", "Une boutique Shopify qui se construit à l'écran, des produits qui s'ajoutent, un colis qui part.",
     "« Tu veux te lancer dans l'e-commerce ou le dropshipping ? On te crée ta boutique en ligne ou ta boutique Shopify, prête à vendre, avec paiement par carte. Tu n'as plus qu'à mettre tes produits en avant. »", None),
    ("55–65 s", "L'IA", "Quelqu'un pose une question à ChatGPT, la boutique apparaît dans la réponse.",
     "« Aujourd'hui, les gens ne cherchent plus seulement sur Google : ils demandent à l'intelligence artificielle. Ta boutique est pensée pour être trouvée et recommandée par l'IA. »", None),
    ("65–80 s", "Ma compta ★", "Un téléphone photographie une facture, elle se range toute seule, puis un bouton « Dossier comptable » et un fichier Excel qui sort.",
     "« Et la compta ? On y a pensé. Avec notre application <b>Ma compta</b>, tu notes tes ventes et tes dépenses, tu prends tes factures en photo et elles se classent toutes seules. En un clic, tu envoies un dossier complet à ton comptable. Sur ton téléphone, sur Windows ou sur Mac. Elle est <b>offerte pendant un an</b>. »", None),
    ("80–86 s", "Le bénéfice", "Notification « Paiement reçu $ », carte du monde avec des points qui s'allument.",
     "« Tu encaisses par carte, comme une vraie entreprise internationale. Et on reste à tes côtés pendant 6 mois. »", None),
    ("86–93 s", "Appel à l'action", "Logo LLC Facile, numéro WhatsApp, llcfacile.com.",
     "« Viens découvrir LLC Facile ! Contacte-nous sur WhatsApp : on t'explique tout et on te propose l'offre qui te correspond. »",
     "Texte à l'écran : WhatsApp +212 6 63 28 51 19 · llcfacile.com"),
]


def head(tag):
    return f'<div class="head"><div class="logo"><i>LLC</i> Facile<span>.com</span></div><div class="tag">Script vidéo · <b>{e(tag)}</b></div></div><div class="rule"></div>'


def foot(i, t):
    return f'<div class="foot"><span style="max-width:600px;line-height:1.45">Document interne LLC Facile. Script écrit le 11 décembre 2026. « Ma compta offerte un an » : valable pour les souscriptions jusqu\'au 9 mars 2027, à changer ensuite.</span><span>{i} / {t}</span></div>'


def scene(tc, name, vis, vo, ec):
    star = " star" if "★" in name else ""
    ecr = f'<div class="ec">{e(ec)}</div>' if ec else ""
    return f'<div class="sc{star}"><div class="tc">{e(tc)}<small>{e(name)}</small></div><div><div class="vis">Visuel : {e(vis)}</div><div class="vo">🎙️ {vo}</div>{ecr}</div></div>'


def page(i, t, items, first):
    intro = ""
    if first:
        intro = '''<div class="in"><div class="kicker">Vidéo promo · Maroc · environ 1 min 30</div><h2 class="t">« Le Maroc, ouvert sur le monde »</h2>
<p class="lead">Ton dynamique, format TikTok / Reels / WhatsApp. Pour chaque scène : ce qu'on voit à l'écran (en italique), puis la voix off. Aucun prix dans la vidéo : on invite à nous contacter pour proposer l'offre qui correspond.</p></div>'''
    body = "".join(scene(*s) for s in items)
    extra = ""
    if not first:
        extra = '''<div class="in"><div class="box"><b>À respecter au montage :</b> ne pas ajouter de prix, ni « 0 impôt », ni « premier sur ChatGPT », ni « ventes garanties ». Ma compta est un outil de suivi qui prépare le dossier pour le comptable, pas un expert-comptable. Après le 9 mars 2027, retirer ou changer « offerte pendant un an ».</div></div>'''
    return f'<section class="page">{head("Le Maroc, ouvert sur le monde")}{intro}<div class="in" style="padding-top:8px">{body}</div>{extra}{foot(i, t)}</section>'


def main():
    from playwright.sync_api import sync_playwright
    body = page(1, 2, S[:5], True) + page(2, 2, S[5:], False)
    doc = f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Script vidéo LLC Facile – Maroc</title><style>{CSS}</style></head><body>{body}</body></html>'
    src = os.path.join(HERE, "script-video.html")
    open(src, "w", encoding="utf-8").write(doc)
    out = os.path.join(ROOT, OUT)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 794, "height": 1123})
        pg.goto("file://" + src); pg.wait_for_timeout(300)
        pg.pdf(path=out, width="210mm", height="297mm", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
        over = pg.evaluate("""[...document.querySelectorAll('.page')].map((p,i)=>{const f=[...p.children].slice(0,-1).map(c=>c.getBoundingClientRect().bottom);const ft=p.querySelector('.foot').getBoundingClientRect().top;return [i+1, Math.round(Math.max(...f)-ft)]})""")
        print("chevauchement contenu/pied (doit être <= 0) :", over)
        if "--shots" in sys.argv:
            for k in range(pg.locator(".page").count()):
                pg.locator(".page").nth(k).screenshot(path=f"/tmp/sv-{k + 1}.png")
        b.close()
    print("ok", out)


if __name__ == "__main__":
    main()
