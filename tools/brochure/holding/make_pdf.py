#!/usr/bin/env python3
"""Brochure « LLC Holding » (999 €), 4 pages A4, au nom de Ludovic.
Usage (racine du dépôt) : python3 tools/brochure/holding/make_pdf.py
-> admin/documents/Brochure-Holding-LLC-Facile-Ludovic.pdf (+ captures /tmp/holding-N.png)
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
def foot(t, i): return f'<div class="foot"><span>{t}</span><span>{i} / 4</span></div>'
def ck(*x): return '<ul class="ck" style="margin-top:12px">' + "".join(f"<li>{y}</li>" for y in x) + "</ul>"
def card(t, d): return f'<div class="card"><h3>{t}</h3><p class="small" style="margin-top:6px">{d}</p></div>'

p1 = f'''<section class="page" style="background:#0B1A33;color:#fff">
<div style="display:flex;justify-content:space-between;align-items:center;padding:40px 56px 0"><div class="logo" style="font-size:24px"><i>LLC</i> Facile<span>.com</span></div>
<div style="font-size:13px;font-weight:700;color:#E8A33D;border:1px solid #E8A33D;border-radius:999px;padding:7px 16px">LLC Holding</div></div>
<div class="p" style="padding-top:36px"><h1 class="d" style="font-size:44px;line-height:1.1;font-weight:800;letter-spacing:-1px">Une société américaine pour réunir vos sociétés</h1>
<p style="margin-top:16px;font-size:18px;line-height:1.5;color:#D5DCE6">Nous créons votre LLC holding au Wyoming, et nous restons à vos côtés pendant 6 mois.</p></div>
<div style="margin:24px 56px 0;position:relative;height:470px;border-bottom:2px solid #E8A33D;display:flex;justify-content:flex-end;align-items:flex-end">
<img src="../offres/portrait.png" style="height:468px;margin-right:0">
<div style="position:absolute;left:0;bottom:24px;background:#0B1A33;border:1px solid #2A3B57;border-radius:16px;padding:20px 24px"><div class="d" style="font-size:58px;font-weight:800;color:#E8A33D;line-height:1">999 €</div><div style="font-size:14.5px;line-height:1.5;color:#D5DCE6;margin-top:8px">soit environ 10 850 DH<br><b style="color:#fff">1re année de la holding gérée</b></div></div></div>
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
<div class="p g2" style="padding-top:18px"><div class="card"><h3>Votre holding créée</h3>{ck("LLC au Wyoming, frais de création compris","Statuts de la LLC rédigés pour une holding","EIN, le numéro fiscal américain","Domiciliation au Wyoming, 12 mois","Ligne téléphonique américaine","Ouverture de 2 ou 3 comptes bancaires pro US, au choix (Mercury, Wise, Airwallex)")}</div>
<div class="card"><h3>Votre 1re année gérée</h3>{ck("Comptabilité de la holding","Déclaration fédérale de la holding, déposée pour vous","1re déclaration annuelle au Wyoming","Domiciliation de la 2e année","Rappel de toutes les échéances","6 mois d'accompagnement sur WhatsApp")}</div></div>
<div class="p" style="padding-top:14px"><div class="navy"><h3>Et pour réunir vos sociétés</h3><p class="small" style="margin-top:6px">Nous dessinons avec vous le schéma de votre groupe et la liste des documents à préparer. Votre expert-comptable a ainsi tout en main pour le transfert des parts.</p></div></div>
<div class="p" style="padding-top:26px"><h3 style="font-size:21px">Comment ça se passe ?</h3><div style="display:flex;flex-direction:column;gap:13px;margin-top:14px">
{"".join(f'<div class="step"><div class="num{" g" if i==5 else ""}">{i}</div><div><h3>{a}</h3><p class="small">{b}</p></div></div>' for i,(a,b) in enumerate((("On fait le point","Vos sociétés, leurs pays, vos associés et votre objectif."),("Vous faites valider le projet","Votre expert-comptable vérifie les impôts et les autorisations."),("On crée la holding","La LLC, son numéro fiscal, puis les comptes bancaires."),("Vos parts sont transférées","Dans chaque pays, avec votre expert-comptable ou votre avocat."),("On vous suit","6 mois de réponses à vos questions et la 1re année gérée.")),1))}</div></div>
{foot("Ouverture des comptes soumise à l'acceptation de chaque banque.",3)}</section>'''

p4 = f'''<section class="page">{head}
<div class="p" style="padding-top:26px"><h2 class="t">À savoir avant de commencer</h2><p class="lead" style="font-size:16.5px">Le transfert des parts dépend du pays de vos sociétés. Faites-le valider avant de signer.</p></div>
<div class="p" style="padding-top:18px;display:flex;flex-direction:column;gap:12px">
{card("Vos sociétés sont aux États-Unis","C'est le cas le plus simple : un acte de cession et une mise à jour des statuts de chaque LLC.")}
{card("Vos sociétés sont en France ou ailleurs en Europe","Le transfert des parts peut être imposé, et les dividendes aussi. Une holding dans votre pays est parfois un meilleur choix.")}
{card("Vous vivez au Maroc","Créer une société à l'étranger demande l'autorisation de l'Office des Changes. Vos revenus du monde entier sont à déclarer au Maroc.")}</div>
<div class="p g2" style="padding-top:14px"><div class="card"><h3>Non compris dans les 999 €</h3><ul class="dots small" style="margin-top:10px"><li>Le transfert des parts et les impôts liés</li><li>La comptabilité de vos autres sociétés</li><li>La création d'autres sociétés</li><li>L'expert-comptable ou l'avocat de votre pays</li></ul></div>
<div class="card"><h3>Chaque année ensuite</h3><p class="small" style="margin-top:10px">Maintenance de la holding dès la 2e année : 290 € par an.</p><p class="small" style="margin-top:10px"><b style="color:#0B1A33">25 000 $ d'amende</b> si la déclaration annuelle au fisc américain (IRS) n'est pas déposée. La 1re année, nous la déposons pour vous.</p></div></div>
<div class="p" style="padding-top:20px"><div class="navy" style="display:flex;gap:22px;align-items:center;padding:24px 26px"><img src="{LUDO}" style="width:120px;height:120px;border-radius:50%;border:2px solid #E8A33D"><div><h3 class="d" style="font-size:24px;color:#fff">Parlez-en avec Ludovic</h3><p class="small" style="margin-top:4px">Dites-lui où sont vos sociétés et où vous vivez.</p>
<div style="margin-top:12px;font-size:15px;line-height:1.75"><a href="https://wa.me/33604185009">WhatsApp France : <b style="color:#E8A33D;font-size:19px">{FR}</b></a><br><a href="https://wa.me/212638457988">WhatsApp Maroc : <b style="color:#E8A33D;font-size:19px">{MA}</b></a><br>contact@llcfacile.com</div></div></div></div>
{foot("LLC Facile est une marque de Sovereignlife immo SARL (Casablanca). Pour votre fiscalité personnelle,<br>nous vous orientons vers un expert-comptable. Prix en dirhams indicatif.",4)}</section>'''

from playwright.sync_api import sync_playwright
src = os.path.join(HERE, "holding.html")
open(src, "w", encoding="utf-8").write(f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>LLC Holding – LLC Facile</title><style>{CSS}</style></head><body>{p1}{p2}{p3}{p4}</body></html>')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 794, "height": 1123}); pg.goto("file://" + src); pg.wait_for_timeout(400)
    print("débordement:", pg.evaluate("[...document.querySelectorAll('.page')].map(e=>e.scrollHeight-e.clientHeight)"))
    pg.pdf(path=OUT, width="210mm", height="297mm", print_background=True); b.close()
