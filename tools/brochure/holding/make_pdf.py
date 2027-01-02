#!/usr/bin/env python3
"""Brochure « LLC Holding » (999 €), 6 pages A4, au nom de Ludovic.
Usage (racine du dépôt) : python3 tools/brochure/holding/make_pdf.py
-> admin/documents/Brochure-Holding-LLC-Facile-Ludovic.pdf (Wyoming) et …-Nouveau-Mexique.pdf
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
sys.path.insert(0, os.path.join(ROOT, "tools", "brochure", "offres"))
from make_offres import CSS  # même charte que les présentations des offres

OUT = os.path.join(ROOT, "admin", "documents", "Brochure-Holding-LLC-Facile-Ludovic.pdf")
LUDO = "../../../assets/img/equipe-ludovic.webp"
FR, MA = "+33 6 04 18 50 09", "+212 6 38 45 79 88"

CSS += """
.p { padding: 0 56px; } .small { font-size: 14.5px; line-height: 1.5; } h3 { font-size: 17px; font-weight: 800; }
ul.ck li { font-size: 14.5px; } .card { padding: 20px 22px; } .foot { font-size: 12px; }
.g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; } .g3 { display: grid; grid-template-columns: repeat(3,1fr); gap: 14px; }
.navy { background: #0B1A33; color: #fff; border-radius: 16px; padding: 22px 24px; } .navy h3 { color: #E8A33D; } .navy .small { color: #D5DCE6; }
.step { display: flex; gap: 14px; } .step .small { margin-top: 2px; }
.box { border-radius: 12px; padding: 14px 10px; text-align: center; background: #fff; border: 1.5px solid #D9D4CA; } .box b { font-size: 15px; display: block; } .box span { font-size: 13px; color: #3B4656; }
a { color: inherit; text-decoration: none; }
"""
head = '<div class="head"><div class="logo"><i>LLC</i> Facile<span>.com</span></div><div class="tag">LLC Holding · <b>999 €</b></div></div><div class="rule"></div>'
def foot(t, i): return f'<div class="foot"><span>{t}</span><span>{i} / 6</span></div>'
def ck(*x): return '<ul class="ck" style="margin-top:12px">' + "".join(f"<li>{y}</li>" for y in x) + "</ul>"
def card(t, d): return f'<div class="card"><h3>{t}</h3><p class="small" style="margin-top:6px">{d}</p></div>'

p1 = f'''<section class="page" style="background:#0B1A33;color:#fff">
<div style="display:flex;justify-content:space-between;align-items:center;padding:40px 56px 0"><div class="logo" style="font-size:24px"><i>LLC</i> Facile<span>.com</span></div>
<div style="font-size:13px;font-weight:700;color:#E8A33D;border:1px solid #E8A33D;border-radius:999px;padding:7px 16px">LLC Holding</div></div>
<div class="p" style="padding-top:36px"><h1 class="d" style="font-size:44px;line-height:1.1;font-weight:800;letter-spacing:-1px">Une société américaine pour réunir vos sociétés</h1>
<p style="margin-top:16px;font-size:18px;line-height:1.5;color:#D5DCE6">Votre LLC holding au Wyoming, avec le site internet de votre groupe, l'application et la comptabilité.</p></div>
<div style="margin:24px 56px 0;position:relative;height:470px;border-bottom:2px solid #E8A33D;display:flex;justify-content:flex-end;align-items:flex-end">
<img src="../offres/portrait.png" style="height:468px;margin-right:0">
<div style="position:absolute;left:0;bottom:24px;background:#0B1A33;border:1px solid #2A3B57;border-radius:16px;padding:20px 24px"><div class="d" style="font-size:58px;font-weight:800;color:#E8A33D;line-height:1">999 €</div><div style="font-size:14.5px;line-height:1.5;color:#D5DCE6;margin-top:8px">soit environ 10 850 DH<br><b style="color:#fff">1re année de la holding gérée</b><br>6 mois d'accompagnement</div></div></div>
<div class="p" style="padding-top:26px;display:flex;align-items:center;gap:20px"><img src="{LUDO}" style="width:92px;height:92px;border-radius:50%;border:2px solid #E8A33D">
<div style="flex:1"><div style="font-size:14px;color:#B9C3D1">Votre contact</div><div class="d" style="font-size:24px;font-weight:800">Ludovic</div></div>
<div style="font-size:14px;color:#B9C3D1;line-height:1.6">WhatsApp France <b style="color:#E8A33D;font-size:17px;margin-left:8px">{FR}</b><br>WhatsApp Maroc <b style="color:#E8A33D;font-size:17px;margin-left:11px">{MA}</b></div></div>
<div style="margin-top:auto;padding:0 56px 30px;font-size:13px;color:#B9C3D1">Une LLC, c'est comme une SARL : ça s'appelle juste LLC aux États-Unis.</div></section>'''

line = '<div style="width:2px;height:22px;background:#8A6514;margin:0 auto"></div>'
p2 = f'''<section class="page">{head}
<div class="p" style="padding-top:26px"><h2 class="t">Une holding, c'est quoi ?</h2><p class="lead" style="font-size:16.5px">C'est une société « mère » : elle détient les parts de vos autres sociétés. Vous possédez la holding, et la holding possède vos sociétés.</p></div>
<div class="p" style="padding-top:24px"><div class="box" style="width:180px;margin:auto"><b>Vous</b></div>{line}
<div class="navy" style="width:330px;margin:auto;text-align:center;padding:16px"><h3 style="font-size:20px">Votre LLC holding</h3><p class="small">Wyoming, États-Unis</p></div>{line}
<div style="height:2px;background:#8A6514;margin:0 calc((100% - 28px)/6)"></div>
<div class="g3">{"".join(f'<div>{line}<div class="box"><b>{a}</b><span>{b}</span></div></div>' for a,b in (("Société 1","par exemple une boutique"),("Société 2","par exemple du conseil"),("Société 3","un futur projet")))}</div></div>
<div class="p" style="padding-top:32px"><h3 style="font-size:21px">À quoi ça sert ?</h3></div>
<div class="p g2" style="padding-top:14px">{card("Tout réunir","Une seule société détient vos parts. Votre organisation est plus claire.")}{card("Séparer les risques","Chaque activité garde sa société, son compte bancaire et ses comptes.")}{card("Accueillir un associé","Il peut entrer dans une seule de vos sociétés, ou dans la holding.")}{card("Préparer la suite","Ajouter une activité ou en vendre une devient plus simple à organiser.")}</div>
<div class="p" style="padding-top:22px"><div class="navy"><h3>Est-ce fait pour vous ?</h3><p class="small" style="margin-top:6px">Oui, si vous avez déjà plusieurs sociétés ou si vous allez en créer d'autres. Si vous n'avez qu'une seule activité, une LLC simple suffit souvent : nous vous le dirons.</p></div></div>
{foot("La holding détient les parts. Vos sociétés continuent leur activité.",2)}</section>'''

p3 = f'''<section class="page">{head}
<div class="p" style="padding-top:26px"><h2 class="t">Ce que vous recevez pour 999 €</h2></div>
<div class="p g2" style="padding-top:20px"><div class="card"><h3>1. Votre holding créée</h3>{ck("LLC au Wyoming, frais de création compris","Statuts de la LLC rédigés pour une holding","EIN, le numéro fiscal américain","Domiciliation au Wyoming, 12 mois","Ligne téléphonique américaine","Ouverture de 2 ou 3 comptes bancaires pro US, au choix (Mercury, Wise, Airwallex)")}</div>
<div class="card"><h3>2. Le site internet du groupe</h3>{ck("Un site principal au nom de votre holding","Une page pour chacune de vos sociétés","Un lien vers leurs propres sites","Contact et bouton WhatsApp","Adapté au téléphone, avec les pages légales","Préparé pour Google et les assistants IA")}</div>
<div class="card"><h3>3. L'application Ma compta</h3>{ck("Un espace pour la holding","Un espace séparé pour chaque société","Recettes, dépenses et factures en photo","Un accès en lecture pour votre comptable","Offerte 1 an pour toute commande jusqu'au 9 mars 2027")}</div>
<div class="card"><h3>4. La comptabilité, 1re année</h3>{ck("Comptes de la holding tenus par notre comptable","Bilan simple de la holding","Déclaration fédérale, déposée pour vous","1re déclaration annuelle au Wyoming","Domiciliation de la 2e année","Rappel de toutes les échéances")}</div></div>
<div class="p" style="padding-top:16px"><div class="navy"><h3>Et 6 mois d'accompagnement</h3><p class="small" style="margin-top:6px">Un interlocuteur sur WhatsApp répond à vos questions sur la société, la banque, les documents et les échéances.</p></div></div>
{foot("Ouverture des comptes soumise à l'acceptation de chaque banque.",3)}</section>'''

def co(n, d, c): return f'<div style="background:#fff;border-radius:8px;overflow:hidden;border:1px solid #E6E1D8"><div style="height:34px;background:{c}"></div><div style="padding:9px 10px"><b style="font-size:13px">{n}</b><br><span style="font-size:12px;color:#3B4656">{d}</span></div></div>'
site = f'''<div style="border:1.5px solid #C9C2B5;border-radius:12px;overflow:hidden;background:#F4F2EE"><div style="background:#E6E1D8;padding:8px 12px;display:flex;gap:6px;align-items:center">{'<i style="width:9px;height:9px;border-radius:50%;background:#B5AD9E"></i>'*3}<span style="margin-left:8px;background:#fff;border-radius:6px;padding:3px 12px;font-size:12px;color:#3B4656">Exemple de site</span></div>
<div style="background:#0B1A33;color:#fff;padding:18px 20px 22px"><div style="display:flex;justify-content:space-between;font-size:12px;color:#D5DCE6"><b style="color:#E8A33D;font-size:14px">Votre Groupe</b><span>Le groupe · Nos sociétés · Contact</span></div><div class="d" style="font-size:24px;font-weight:800;margin-top:18px">Trois métiers, un seul groupe</div><div style="display:inline-block;margin-top:12px;background:#E8A33D;color:#0B1A33;border-radius:999px;padding:6px 14px;font-size:12px;font-weight:700">Découvrir nos sociétés</div></div>
<div style="padding:14px 16px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px">{co("Société 1","Boutique en ligne","#8A6514")}{co("Société 2","Conseil","#3B4656")}{co("Société 3","Immobilier","#B9C3D1")}</div></div>'''
ph = lambda f: f'<div style="width:176px;height:366px;border:5px solid #0B1A33;border-radius:22px;overflow:hidden;background:#F4F2EE"><img src="../ma-compta/{f}" style="width:100%;display:block"></div>'
psite = f'''<section class="page">{head}
<div class="p" style="padding-top:26px"><h2 class="t">Le site et l'application de votre groupe</h2></div>
<div class="p" style="padding-top:20px"><h3 style="font-size:20px">Un site principal qui présente tout</h3><p class="small" style="margin:6px 0 14px">Vos clients, vos partenaires et votre banque voient en un coup d'œil qui vous êtes et ce que fait chaque société.</p>{site}</div>
<div class="p" style="padding-top:28px;display:flex;gap:26px;align-items:center"><div style="display:flex;gap:12px;flex:none">{ph("mobile.jpg")}{ph("mobile-operations.jpg")}</div>
<div><h3 style="font-size:20px">Une application pour suivre vos comptes</h3><p class="small" style="margin-top:8px">Chaque société a son espace et son code : les comptes ne se mélangent pas.</p>{ck("Vous ajoutez une dépense avec une photo","Stripe, PayPal, Wise et Mercury peuvent être connectés","Votre comptable reçoit un dossier classé par mois","Sur téléphone et ordinateur")}<p class="small" style="font-size:12.5px;margin-top:12px">Écrans d'exemple. Ma compta est un outil de suivi : il ne remplace pas un comptable.</p></div></div>
{foot("Le site de la holding ne remplace pas les sites de vos sociétés.",4)}</section>'''

psteps = f'''<section class="page">{head}
<div class="p" style="padding-top:26px"><h2 class="t">Comment ça se passe ?</h2></div>
<div class="p" style="padding-top:22px;display:flex;flex-direction:column;gap:19px">
{"".join(f'<div class="step"><div class="num{" g" if i==6 else ""}">{i}</div><div><h3>{a}</h3><p class="small">{b}</p></div></div>' for i,(a,b) in enumerate((("On fait le point","Vos sociétés, leurs pays, vos associés et votre objectif."),("Vous faites valider le projet","Votre expert-comptable vérifie les impôts et les autorisations."),("On crée la holding","La LLC, son numéro fiscal, puis les comptes bancaires."),("Vos parts sont transférées","Dans chaque pays, avec votre expert-comptable ou votre avocat."),("On installe le site et l'application","Le site du groupe, puis un espace Ma compta par société."),("On vous suit","6 mois de réponses à vos questions et la 1re année de la holding gérée.")),1))}</div>
<div class="p" style="padding-top:28px"><div class="navy"><h3>Pour réunir vos sociétés</h3><p class="small" style="margin-top:6px">Nous dessinons avec vous le schéma de votre groupe et la liste des documents à préparer. Votre expert-comptable a ainsi tout en main pour le transfert des parts.</p></div></div>
<div class="p g2" style="padding-top:16px"><div class="card"><h3>Non compris dans les 999 €</h3><ul class="dots small" style="margin-top:10px"><li>Le transfert des parts et les impôts liés</li><li>La comptabilité de vos autres sociétés</li><li>La création d'autres sociétés</li><li>L'expert-comptable ou l'avocat de votre pays</li></ul></div>
<div class="card"><h3>Chaque année ensuite</h3><p class="small" style="margin-top:10px">Maintenance de la holding dès la 2e année : 290 € par an. Elle garde la société en règle aux États-Unis.</p><p class="small" style="margin-top:10px">La tenue des comptes et l'application sont alors en option.</p></div></div>
{foot("Chaque étape est expliquée avant de commencer.",5)}</section>'''

p4 = f'''<section class="page">{head}
<div class="p" style="padding-top:26px"><h2 class="t">À savoir avant de commencer</h2><p class="lead" style="font-size:16.5px">Le transfert des parts dépend du pays de vos sociétés. Faites-le valider avant de signer.</p></div>
<div class="p" style="padding-top:18px;display:flex;flex-direction:column;gap:12px">
{card("Vos sociétés sont aux États-Unis","C'est le cas le plus simple : un acte de cession et une mise à jour des statuts de chaque LLC.")}
{card("Vos sociétés sont en France ou ailleurs en Europe","Le transfert des parts peut être imposé, et les dividendes aussi. Une holding dans votre pays est parfois un meilleur choix.")}
{card("Vous vivez au Maroc","Créer une société à l'étranger demande l'autorisation de l'Office des Changes. Vos revenus du monde entier sont à déclarer au Maroc.")}</div>
<div class="p" style="padding-top:16px"><div class="card" style="border:1.5px solid #8A6514"><h3>25 000 $ d'amende si la déclaration est oubliée</h3><p class="small" style="margin-top:6px">C'est l'amende du fisc américain (IRS), la même dans tous les États, si la déclaration fédérale annuelle n'est pas déposée. La 1re année, nous la déposons pour vous. Ensuite, elle est comprise dans la maintenance.</p></div></div>
<div class="p" style="padding-top:28px"><div class="navy" style="display:flex;gap:22px;align-items:center;padding:24px 26px"><img src="{LUDO}" style="width:120px;height:120px;border-radius:50%;border:2px solid #E8A33D"><div><h3 class="d" style="font-size:24px;color:#fff">Parlez-en avec Ludovic</h3><p class="small" style="margin-top:4px">Dites-lui où sont vos sociétés et où vous vivez.</p>
<div style="margin-top:12px;font-size:15px;line-height:1.75"><a href="https://wa.me/33604185009">WhatsApp France : <b style="color:#E8A33D;font-size:19px">{FR}</b></a><br><a href="https://wa.me/212638457988">WhatsApp Maroc : <b style="color:#E8A33D;font-size:19px">{MA}</b></a><br>contact@llcfacile.com</div></div></div></div>
{foot("LLC Facile est une marque de Sovereignlife immo SARL (Casablanca). Pour votre fiscalité personnelle,<br>nous vous orientons vers un expert-comptable. Prix en dirhams indicatif.",6)}</section>'''

from playwright.sync_api import sync_playwright
# Version Nouveau-Mexique : mêmes pages, seuls ces textes changent. L'amende de 25 000 $ est FÉDÉRALE : elle reste dans les deux versions.
NM = [("1re déclaration annuelle au Wyoming", "Pas de déclaration annuelle à l'État du Nouveau-Mexique"),
      ("au Wyoming", "au Nouveau-Mexique"), ("Wyoming, États-Unis", "Nouveau-Mexique, États-Unis"),
      (">LLC Holding</div></div>", ">LLC Holding · Nouveau-Mexique</div></div>"), ("LLC Holding · <b>", "LLC Holding Nouveau-Mexique · <b>")]
def html(nm):
    b = p1 + p2 + p3 + psite + psteps + p4
    if nm:
        for a, c in NM:
            assert a in b, a
            b = b.replace(a, c)
        assert "Wyoming" not in b
    return f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>LLC Holding – LLC Facile</title><style>{CSS}</style></head><body>{b}</body></html>'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 794, "height": 1123})
    for nm in (False, True):
        src = os.path.join(HERE, "holding-nouveau-mexique.html" if nm else "holding.html")
        open(src, "w", encoding="utf-8").write(html(nm))
        pg.goto("file://" + src); pg.wait_for_timeout(400)
        print("débordement:", pg.evaluate("[...document.querySelectorAll('.page')].map(e=>e.scrollHeight-e.clientHeight)"))
        pg.pdf(path=OUT.replace(".pdf", "-Nouveau-Mexique.pdf") if nm else OUT, width="210mm", height="297mm", print_background=True)
    b.close()
