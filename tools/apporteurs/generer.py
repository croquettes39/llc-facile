#!/usr/bin/env python3
"""Documents des apporteurs d'affaires LLC Facile (Sovereignlife Immo SARL), en PDF.

Usage (depuis la racine du dépôt) :
  python3 tools/apporteurs/generer.py <document> [fiche.json] [--sortie DOSSIER]

Documents personnalisés (fiche.json = la fiche de l'apporteur, voir exemple-apporteur.json) :
  contrat   Contrat d'apporteur d'affaires + Annexe 1 (barème, calendrier des versements)
  kit       Kit de démarrage : accès, inscrire un client, script d'appel, réponses aux questions
  releve    Relevé de commissions d'une période (la fiche contient "releve")
  note      Note de commission pré-remplie, à signer par l'apporteur (même données que le relevé)
  avenant   Avenant au contrat (la fiche contient "avenant")
  fin       Lettre de fin de contrat (la fiche contient "fin")
  attestation  Attestation de commissions versées (la fiche contient "attestation")
  tout      contrat + kit
Documents génériques (sans fiche) :
  type      Contrat type sans nom -> admin/documents/Contrat-type-apporteur-affaires.pdf
  tunisie   Script d'appel Tunisie -> admin/documents/Script-appel-Tunisie.pdf
  dossier   Dossier de présentation -> documents/dossier-apporteur-affaires-llc-facile.pdf

Les PDF personnalisés sont écrits dans sortie/apporteurs/<REF>-<Prénom>-<Nom>/ (ignoré par git).
"""
import asyncio, datetime as dt, html, json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from build import PRICES, ITIN, RENEW, COMPTA  # noqa: E402  (prix du site : une seule source)

e = html.escape
SOC = {
    "nom": "Sovereignlife Immo SARL", "forme": "Société à responsabilité limitée de droit marocain au capital de 10 000 MAD, siège à Casablanca",
    "rc": "722751", "ice": "003909399000075", "ville": "Casablanca",
    "wa": "+212 6 63 28 51 19", "mail": "contact@llcfacile.com", "site": "llcfacile.com",
}
ESPACE = "llcfacile.com/espace-apporteur"
BAREME_DEFAUT = {"ultimate": 1700, "ultimate_launch": 2600, "premium": 3800, "ultimate_nm": 1350, "itin": 0}
NOMS = {"basic": "Basic", "ultimate": "Ultimate", "ultimate_launch": "Ultimate Launch", "premium": "Premium", "ultimate_nm": "Ultimate Nouveau-Mexique", "itin": "Option ITIN"}
# Offre spéciale fin d'année (7 déc. 2026) : Ultimate au Nouveau-Mexique 299 € (≈ 3 290 DH, prix exceptionnel depuis le 9 déc. 2026), commission 1 350 DH, jusqu'au 31/12/2026.
PROMO_NM = (299, 3290)
PROMO_FIN = dt.date(2026, 12, 31)
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]


def d(s):
    return s if isinstance(s, dt.date) else dt.date.fromisoformat(str(s)[:10])


def fdate(s, jour=False):
    x = d(s)
    t = f"{x.day if x.day > 1 else '1er'} {MOIS[x.month - 1]} {x.year}"
    return f"{JOURS[x.weekday()]} {t}" if jour else t


def dh(n):
    return f"{int(n):,}".replace(",", " ") + " DH"


def v(f, k, vide="……………………………………"):
    x = (f or {}).get(k)
    return e(str(x)) if x not in (None, "") else vide


def slug(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-")


def echeances(debut, n=24):
    return [d(debut) + dt.timedelta(days=15 * k) for k in range(1, n + 1)]


# ---------------------------------------------------------------- mise en page commune
CSS = """
.sig-mention{font-family:"TeX Gyre Chorus",cursive;font-size:15pt;color:#1B2A6B;margin:2mm 0 0}
.sig-zone{min-height:22mm;position:relative}
.sig-main{font-family:"TeX Gyre Chorus",cursive;font-size:30pt;color:#1B2A6B;transform:rotate(-6deg);transform-origin:left;display:inline-block;margin:2mm 0 0 6mm;border-bottom:1.2px solid #1B2A6B;padding:0 8mm 0 2mm;line-height:1.1}
.sig-tampon{position:absolute;transform:rotate(-12deg);mix-blend-mode:multiply}

@page{size:A4;margin:16mm 16mm 20mm}
*{box-sizing:border-box}
body{margin:0;font-family:Poppins,sans-serif;font-size:9.2pt;line-height:1.5;color:#1E2733}
h1,h2,h3,.serif{font-family:Lora,serif;font-weight:700;color:#0B0F14;margin:0}
.head{background:#0B0F14;color:#fff;margin:0 0 7mm;padding:9mm 10mm 8mm;border-radius:3mm;display:flex;gap:9mm;align-items:center;border-bottom:3px solid #C9A245}
.logo{width:17mm;height:17mm;border:1.2px solid #C9A245;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:Lora,serif;font-size:15pt;color:#C9A245;flex:none}
.kick{font-size:7.4pt;letter-spacing:.32em;color:#C9A245;text-transform:uppercase;margin-bottom:2mm}
.head h1{color:#fff;font-size:21pt;line-height:1.15}
.head .sub{font-size:8.4pt;color:#C9CED6;margin-top:2mm}.head .sub b{color:#E3C26A}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-bottom:6mm}
.box{border:1px solid #E6DFCF;border-radius:4mm;padding:5mm 6mm;background:#FAF6EC}
.box.w{background:#fff}
.box h3{font-size:11.5pt;color:#8A6514;margin-bottom:2mm}
.box p{margin:0 0 1.6mm}.muted{color:#6B7280}
.line{border-bottom:1px dotted #B9B2A5;padding:1mm 0;font-size:8.6pt}.line span{color:#6B7280}
.pre{background:#FAF6EC;border-left:3px solid #C9A245;padding:4mm 6mm;border-radius:0 3mm 3mm 0;margin-bottom:5mm}
.art{margin:0 0 3.4mm;break-inside:avoid-page}
.art h2{font-size:12pt;margin-bottom:1.4mm;display:flex;align-items:baseline;gap:3mm}
.art h2 small{font-family:Poppins,sans-serif;font-size:6.8pt;letter-spacing:.3em;color:#C9A245;font-weight:600}
.art p{margin:0 0 1.8mm;text-align:justify}
ul.g{margin:1mm 0 2mm;padding:0;list-style:none}ul.g li{padding-left:5mm;position:relative;margin-bottom:1mm}
ul.g li:before{content:"";position:absolute;left:0;top:2.2mm;width:1.8mm;height:1.8mm;background:#C9A245;transform:rotate(45deg)}
.big{display:flex;gap:6mm;align-items:center;background:#0B0F14;color:#fff;border-radius:4mm;padding:4mm 6mm;margin:2mm 0 3mm}
.big b{font-family:Lora,serif;font-size:22pt;color:#E3C26A;white-space:nowrap}
table.t{width:100%;border-collapse:collapse;margin:2mm 0 4mm;font-size:9pt}
table.t th{background:#0B0F14;color:#fff;text-align:left;padding:2.2mm 3mm;font-weight:600;font-size:8.4pt}
table.t td{border-bottom:1px solid #E6DFCF;padding:2.2mm 3mm;vertical-align:top}
table.t tr:nth-child(even) td{background:#FBF9F4}
table.t td.n,table.t th.n{text-align:right;white-space:nowrap}
table.t tfoot td{font-weight:700;background:#FAF6EC!important;border-top:2px solid #C9A245}
.cal{display:grid;grid-template-columns:repeat(4,1fr);gap:1.5mm 4mm;font-size:8.6pt;margin:2mm 0 4mm}
.cal div{border-bottom:1px dotted #D9D2C2;padding:1mm 0}
.annexe .cal{grid-template-columns:repeat(6,1fr);gap:.6mm 3mm;font-size:8.2pt;margin:1mm 0 2mm}.annexe .cal div{padding:.6mm 0}.annexe h3{font-size:11.5pt!important;margin:3mm 0 1mm!important}.annexe p{margin:1mm 0}
.sign{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:6mm;break-inside:avoid}
.sign .box{min-height:34mm}
.sign h4{font-size:6.8pt;letter-spacing:.3em;color:#8A6514;margin:0 0 2mm;font-weight:600}
.pb{break-before:page}
.note{font-size:8.2pt;color:#6B7280}
.card{border:1px solid #E6DFCF;border-radius:4mm;padding:5mm 6mm;margin-bottom:4mm;break-inside:avoid}
.card h3{font-size:12pt;margin-bottom:2mm}
.acc{display:grid;grid-template-columns:auto 1fr;gap:2mm 6mm;font-size:10.5pt}.acc dt{color:#6B7280}.acc dd{margin:0;font-weight:600}
.mono{font-family:"DejaVu Sans Mono",monospace;font-size:9.6pt}
ol.steps{counter-reset:s;list-style:none;padding:0;margin:0}
ol.steps li{counter-increment:s;position:relative;padding:0 0 3mm 11mm;break-inside:avoid}
ol.steps li:before{content:counter(s);position:absolute;left:0;top:0;width:7mm;height:7mm;border-radius:50%;background:#C9A245;color:#0B0F14;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:9pt}
.say{background:#F4F2EE;border-radius:3mm;padding:3mm 5mm;margin:1.5mm 0 3mm;font-style:italic;break-inside:avoid}
.sarl-say{background:#FFF7E3;color:#1c1912;border:2.5px solid #D4A63A;border-radius:3mm;padding:4mm 5mm;margin:2mm 0 3mm;break-inside:avoid}.sarl-say b{display:block;color:#8A6514;font-size:13pt;letter-spacing:.02em;margin-bottom:1.5mm}.sarl-say i{display:block;font-size:11pt;line-height:1.45}.sarl-say span{display:block;font-size:8.5pt;color:#6f6656;margin-top:2mm}
.anon-say{background:#0B1A33;color:#fff;border:2.5px solid #D4A63A;border-radius:3mm;padding:4mm 5mm;margin:2mm 0 4mm;break-inside:avoid}.anon-say b{display:block;color:#D4A63A;font-size:14pt;letter-spacing:.02em;margin-bottom:1.5mm}.anon-say i{display:block;font-size:11pt;line-height:1.45}.anon-say span{display:block;font-size:8.5pt;color:#B8C2D1;margin-top:2mm}
.qa{margin-bottom:3mm;break-inside:avoid}.qa b{display:block;color:#0B0F14}
.two{display:grid;grid-template-columns:1fr 1fr;gap:5mm;break-inside:avoid}
.no{border-left:3px solid #B3261E;background:#FCF1F0;padding:3mm 5mm;border-radius:0 3mm 3mm 0}
.ok{border-left:3px solid #2E7D4F;background:#EFF7F1;padding:3mm 5mm;border-radius:0 3mm 3mm 0}
.right{text-align:right}
"""


def head(titre, sub, kick="Sovereignlife Immo · LLC Facile"):
    return f'<div class="head"><div class="logo">SL</div><div><div class="kick">{e(kick)}</div><h1>{titre}</h1><div class="sub">{sub}</div></div></div>'


NM_QA_HTML = """<div class="qa" style="border-left:4px solid #C9A24A;background:#FBF3DC"><b>« Pourquoi l'offre Nouveau-Mexique seulement sur l'Ultimate ? »</b>À dire : « C'est une offre de fin d'année, pour découvrir notre service au meilleur prix. Elle porte sur notre formule de base, l'Ultimate, avec exactement le même accompagnement : nous restons à vos côtés pendant 6 mois pour répondre à vos questions sur votre nouvelle entreprise. Les formules Ultimate Launch et Premium contiennent beaucoup plus (la boutique en ligne, la comptabilité de la 1re année…), et leurs prix sont déjà calculés au plus juste. Si vous voulez la boutique ou la comptabilité, vous pouvez aussi payer en 2 fois. » Rappelez la date limite : l'offre s'arrête le 31 décembre 2026.</div>
<div class="qa" style="border-left:4px solid #C9A24A;background:#FBF3DC"><b>« Quelle différence entre le Wyoming et le Nouveau-Mexique ? »</b>Les deux sont des États reconnus pour les LLC anonymes (le nom du propriétaire n'apparaît pas dans le registre public). Au Nouveau-Mexique, il n'y a pas de rapport annuel à déposer auprès de l'État. Le contenu de la formule est le même : numéro de téléphone américain, EIN, 2 ou 3 comptes bancaires pro US au choix, Stripe et PayPal, domiciliation 12 mois et 6 mois d'accompagnement. Lien à envoyer pour cette offre : llcfacile.com/commander?formule=ultimate_nm&amp;code=VOTRECODE.</div>"""


def page(body, title):
    body = body.replace("@@NMQA@@", NM_QA_HTML if dt.date.today() <= PROMO_FIN else "")
    return f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>{e(title)}</title><style>{CSS}</style></head><body>{body}</body></html>'


def pied(paraphes=True):
    para = "Paraphes : ______ / ______  ·  " if paraphes else ""
    return ('<div style="width:100%;font-family:Poppins,sans-serif;font-size:6.8pt;color:#6B7280;padding:0 16mm;display:flex;justify-content:space-between;border-top:0">'
            f'<span><b style="color:#8A6514">{SOC["nom"]}</b> · RC {SOC["ville"]} {SOC["rc"]} · ICE {SOC["ice"]}</span>'
            f'<span>{para}Page <span class="pageNumber"></span>/<span class="totalPages"></span></span></div>')


async def rendre(docs):
    """docs : liste de (html, chemin_pdf, paraphes)"""
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        for h, path, para in docs:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            await pg.set_content(h, wait_until="load")
            await pg.evaluate("document.fonts.ready")
            await pg.pdf(path=path, format="A4", print_background=True, prefer_css_page_size=True,
                         display_header_footer=True, header_template="<span></span>", footer_template=pied(para))
            print("PDF :", os.path.relpath(path, ROOT))
        await b.close()


# ---------------------------------------------------------------- contrat
def bareme(f):
    b = {**BAREME_DEFAUT, **(f or {}).get("commissions", {})}
    return b


# Apporteurs en Europe (France, Belgique…) : commissions en euros, équivalents arrondis du barème en DH (7 déc. 2026)
COM_EUR = {"ultimate": 155, "ultimate_launch": 240, "premium": 350, "ultimate_nm": 125, "itin": 0}


def eur(n):
    return f"{int(n):,}".replace(",", " ") + " €"


def table_bareme(f, europe=False):
    b = COM_EUR if europe else bareme(f)
    cm = (lambda n: "≈ " + eur(n)) if europe else dh
    px = (lambda e_, d_: f"{e_} €") if europe else (lambda e_, d_: f"{e_} € (≈ {dh(d_)})")
    rows = "".join(
        f'<tr><td>{NOMS[k]}</td><td class="n">{px(PRICES[k][0], PRICES[k][1])}</td><td class="n"><b>{cm(b[k])}</b></td></tr>'
        for k in ("ultimate", "ultimate_launch", "premium"))
    if dt.date.today() <= PROMO_FIN:
        rows += (f'<tr style="background:#FBF3DC"><td><b>Ultimate Nouveau-Mexique</b><br><span class="muted">Offre spéciale fin d\'année, jusqu\'au 31/12/2026</span></td>'
                 f'<td class="n">{px(PROMO_NM[0], PROMO_NM[1])}</td><td class="n"><b>{cm(b["ultimate_nm"])}</b></td></tr>')
    itin = (f'<tr><td>Option ITIN</td><td class="n">{px(ITIN[0], ITIN[1])}</td><td class="n"><b>{cm(b["itin"])}</b></td></tr>' if b["itin"]
            else f'<tr><td>Option ITIN</td><td class="n">{px(ITIN[0], ITIN[1])}</td><td class="n">pas de commission</td></tr>')
    return f'<table class="t"><thead><tr><th>Formule payée par le client</th><th class="n">Prix public</th><th class="n">Commission de l\'Apporteur</th></tr></thead><tbody>{rows}{itin}</tbody></table>'


def contrat_html(f=None):
    perso = f is not None
    f = f or {}
    ref = v(f, "ref_contrat", "AA-2026-…")
    nom = f"{v(f, 'prenom', '')} {v(f, 'nom', '')}".strip() if perso else ""
    debut = fdate(f["date_debut"]) if perso and f.get("date_debut") else "……………………"
    if perso:
        naiss = (fdate(f["date_naissance"]) if f.get("date_naissance") else "……………") + (f" à {e(f['lieu_naissance'])}" if f.get("lieu_naissance") else "")
        ap = f'''<h3>L'Apporteur d'affaires</h3>
<p><b>{e((f.get("civilite") or "") + " " + nom).strip()}</b></p>
<p>Né(e) le {naiss}</p>
<p>CIN / passeport n° {v(f, "cin")}</p>
<p>Demeurant {v(f, "adresse")}{", " + e(f["ville"]) if f.get("ville") else ""}</p>
<p>Tél. {v(f, "telephone")} · {v(f, "email")}</p>
<p>Statut : {v(f, "statut_juridique", "personne physique")}{" · IF / ICE " + e(f["if_ice"]) if f.get("if_ice") else ""}</p>
<p class="muted">Code apporteur : <b class="mono" style="color:#0B0F14">{v(f, "code")}</b></p>
<p class="muted">Ci-après « l'Apporteur d'affaires »</p>'''
    else:
        ap = '''<h3>L'Apporteur d'affaires</h3>''' + "".join(f'<div class="line"><span>{x}</span></div>' for x in ["Nom et prénom", "Né(e) le … à …", "N° CIN / passeport", "Adresse", "Téléphone · e-mail", "Statut (auto-entrepreneur, IF, ICE)", "Code apporteur (attribué par la Société)"]) + '<p class="muted" style="margin-top:2mm">Ci-après « l\'Apporteur d\'affaires »</p>'

    A = []
    def art(n, t, body):
        A.append(f'<div class="art"><h2><small>ARTICLE {n}</small>{t}</h2>{body}</div>')

    art(1, "Objet", "<p>Le présent contrat définit les conditions dans lesquelles l'Apporteur d'affaires présente à la Société des clients potentiels pour ses services, principalement l'offre <b>LLC Facile</b> (accompagnement à la création de sociétés LLC aux États-Unis), ainsi que tout autre service que les Parties conviendraient d'ajouter par écrit.</p>")
    art(2, "Statut d'indépendant", "<p>L'Apporteur d'affaires exerce sa mission en toute indépendance. Il organise librement son temps, son lieu de travail (y compris depuis son domicile) et ses moyens.</p><p>Le présent contrat ne crée aucun lien de subordination et ne constitue en aucun cas un contrat de travail. L'Apporteur d'affaires n'est ni salarié, ni mandataire, ni agent commercial de la Société. Il est seul responsable de ses obligations fiscales, sociales et administratives liées aux sommes perçues.</p>")
    art(3, "Mission de l'Apporteur d'affaires", f"""<p>L'Apporteur d'affaires s'engage à :</p><ul class="g">
<li>contacter les prospects, notamment par téléphone ou par WhatsApp ;</li>
<li>présenter les services de la Société de façon loyale, exacte et conforme aux informations et supports fournis par la Société ;</li>
<li>inscrire les prospects intéressés, <b>avec leur accord</b>, depuis son espace apporteur ({ESPACE}), ou leur transmettre le lien de commande portant son code apporteur ;</li>
<li>informer régulièrement la Société de l'avancement de ses démarches.</li></ul>""")
    art(4, "Engagements de la Société", f"""<p>La Société s'engage à :</p><ul class="g">
<li>fournir à l'Apporteur d'affaires une base de contacts de prospects à appeler ;</li>
<li>lui remettre les informations, tarifs, script d'appel et supports nécessaires, et une formation au démarrage ;</li>
<li>lui ouvrir un espace apporteur personnel lui permettant d'inscrire ses clients et de suivre leurs dossiers et ses commissions ;</li>
<li>traiter les prospects transmis et assurer seule l'exécution des prestations vendues ;</li>
<li>le tenir informé des contrats conclus grâce à son intervention et du détail de ses commissions.</li></ul>""")
    art(5, "Code apporteur et accès personnel", "<p>La Société attribue à l'Apporteur d'affaires un <b>code apporteur</b> personnel, qui permet de lui rattacher les clients qu'il inscrit ou qui commandent avec ce code, et un <b>mot de passe</b> donnant accès à son espace apporteur.</p><p>Le mot de passe est strictement personnel et confidentiel : l'Apporteur d'affaires ne le communique à personne et prévient sans délai la Société en cas de perte ou d'usage suspect. Les inscriptions faites depuis son espace sont réputées faites par lui. L'accès est désactivé à la fin du contrat.</p>")
    art(6, "Limites de la mission", "<p>L'Apporteur d'affaires n'a aucun pouvoir de représenter la Société ni de conclure un contrat en son nom. Il ne peut <b>ni encaisser aucune somme</b> : le client paie uniquement par le lien de paiement sécurisé envoyé par la Société, ni modifier les tarifs ou conditions de vente.</p><p>Il s'interdit toute promesse ou affirmation non validée par la Société, notamment en matière fiscale, juridique ou bancaire (absence d'impôt, ouverture garantie d'un compte bancaire, de Stripe, de PayPal, obtention garantie d'un ITIN, résultats attendus). Pour toute question de ce type, il oriente le prospect vers la Société. Toute présentation trompeuse engage sa seule responsabilité et peut entraîner la résiliation immédiate du contrat.</p>")
    art(7, "Commission", """<div class="big"><b>50 %</b><span>du bénéfice net réalisé par la Société sur chaque contrat conclu et payé par un client apporté par l'Apporteur d'affaires.</span></div>
<p>Le bénéfice net s'entend du prix hors taxes effectivement payé par le client, diminué des frais directement liés à la prestation (frais d'enregistrement de la société aux États-Unis, agent enregistré, numéro américain, frais administratifs et bancaires, frais de paiement en ligne). Pour simplifier, la commission est fixée <b>forfaitairement par formule</b> dans le barème de l'Annexe 1. Ce barème peut être révisé par avenant si les prix ou les frais changent.</p>
<p>Un client est réputé apporté lorsqu'il a été inscrit par l'Apporteur d'affaires depuis son espace, ou qu'il a commandé avec son code apporteur, et que le contrat est payé dans les 3 (trois) mois suivant cette inscription.</p>
<p>Aucune commission n'est due si le client ne paie pas, se rétracte, annule sa commande ou est remboursé. Une commission déjà versée sur un contrat ensuite remboursé est déduite des commissions suivantes.</p>""")
    art(8, "Modalités de paiement", f"""<p>La commission n'est due qu'après encaissement effectif et complet du paiement du client par la Société.</p>
<p>Les commissions sont versées <b>tous les 15 jours</b>, à compter de la date de début du contrat ({debut}), selon le calendrier de l'Annexe 1. Chaque commission est versée à la première date de versement qui tombe au moins <b>14 jours après le paiement du client</b> (délai de rétractation du client). Chaque versement est accompagné d'un relevé détaillé, également consultable dans l'espace apporteur.</p>
<p>Si la date tombe un dimanche ou un jour férié, le versement a lieu le premier jour ouvrable suivant. Le paiement est effectué par virement bancaire, par Cash Plus ou par tout autre moyen convenu entre les Parties. L'Apporteur d'affaires remet, le cas échéant, une facture ou une note de commission correspondant aux sommes perçues.</p>""")
    art(9, "Frais", "<p>Sauf accord écrit préalable de la Société, l'Apporteur d'affaires conserve à sa charge les frais engagés pour sa mission (téléphone, internet, déplacements, matériel). Aucun remboursement ni rémunération fixe n'est dû en dehors de la commission prévue à l'article 7.</p>")
    art(10, "Confidentialité et données personnelles", """<p>La base de contacts, les tarifs, les méthodes de travail et toute information transmise par la Société sont strictement confidentiels et restent sa propriété exclusive. L'Apporteur d'affaires s'engage à :</p><ul class="g">
<li>utiliser ces données uniquement pour l'exécution du présent contrat ;</li>
<li>ne pas les copier, les vendre, les céder ou les communiquer à un tiers ;</li>
<li>respecter la loi n° 09-08 relative à la protection des données à caractère personnel : n'inscrire un prospect qu'avec son accord et cesser de contacter toute personne qui le demande ;</li>
<li>restituer ou supprimer l'ensemble des données à la fin du contrat.</li></ul>
<p>Cette obligation de confidentialité se poursuit pendant 2 (deux) ans après la fin du contrat.</p>""")
    art(11, "Non-sollicitation", "<p>Pendant la durée du contrat et 12 (douze) mois après sa fin, l'Apporteur d'affaires s'interdit de proposer, directement ou indirectement, aux clients et prospects de la Société des services concurrents, ou de les détourner au profit d'un tiers.</p>")
    art(12, "Absence d'exclusivité", "<p>Le présent contrat n'est pas exclusif. La Société peut faire appel à d'autres apporteurs d'affaires. L'Apporteur d'affaires peut exercer d'autres activités, sous réserve de respecter l'article 11.</p>")
    art(13, "Durée et résiliation", "<p>Le présent contrat prend effet à sa date de début, pour une durée indéterminée. Chaque Partie peut y mettre fin à tout moment, par écrit (y compris par e-mail ou WhatsApp), avec un préavis de 15 (quinze) jours.</p><p>En cas de manquement grave, notamment aux articles 5, 6, 10 ou 11, l'autre Partie peut résilier le contrat immédiatement, sans préavis. Les commissions dues sur les contrats payés par les clients avant la fin du contrat restent versées à l'Apporteur d'affaires, aux dates prévues.</p>")
    art(14, "Droit applicable et litiges", "<p>Le présent contrat est soumis au droit marocain. En cas de différend, les Parties rechercheront d'abord une solution amiable. À défaut d'accord dans un délai de 30 (trente) jours, le litige sera porté devant les tribunaux compétents de Casablanca.</p>")
    art(15, "Dispositions finales", "<p>L'Annexe 1 fait partie intégrante du contrat. Toute modification du présent contrat doit faire l'objet d'un avenant écrit signé par les deux Parties. Si une clause est déclarée nulle, les autres clauses restent applicables.</p>")

    fait = f"Fait à {SOC['ville']}, le {fdate(f['date_signature']) if f.get('date_signature') else '……………………………'}" if perso else "Fait à ………………………………, le ………………………………"
    sign = f'''<p style="margin-top:5mm">{fait} · en deux exemplaires originaux, un pour chaque Partie.</p>
<div class="sign"><div class="box w" style="position:relative">{signature_societe(f) if perso and f.get("signe_societe") else '<h4>POUR LA SOCIÉTÉ</h4><p><b>' + SOC["nom"] + '</b></p><p class="muted">Représentée par : ……………………………</p><p class="muted">Mention « Lu et approuvé », signature et cachet</p>'}</div>
<div class="box w"><h4>L'APPORTEUR D'AFFAIRES</h4><p><b>{nom or "Nom et prénom : ……………………………"}</b></p><p class="muted">Mention « Lu et approuvé »</p><p class="muted">Signature</p></div></div>'''

    if perso and f.get("date_debut"):
        cal = "".join(f"<div>{fdate(x)}</div>" for x in echeances(f["date_debut"]))
        cal_html = f'<p>Date de début du contrat : <b>{debut}</b>. Dates de versement des 12 premiers mois (puis tous les 15 jours) :</p><div class="cal">{cal}</div>'
    else:
        cal_html = "<p>Les commissions sont versées tous les 15 jours à compter de la date de début du contrat : J + 15, J + 30, J + 45, etc. Le calendrier daté figure dans le contrat personnalisé et dans l'espace apporteur.</p>"
    annexe = f'''<div class="pb"></div><div class="annexe"><h2 style="font-size:17pt;margin-bottom:1mm">Annexe 1</h2><p class="muted" style="margin-top:0">Barème des commissions et calendrier des versements · Contrat {ref}{" · " + e(nom) if nom else ""}</p>
<h3 style="font-size:12pt;margin:5mm 0 1mm">1. Barème (par contrat payé)</h3>
<p>Montants forfaitaires correspondant à 50 % du bénéfice net estimé de chaque formule (article 7). Le prix est encaissé en euros ; les montants en dirhams sont indicatifs.</p>
{table_bareme(f)}
<p class="note">Exemple : 2 Ultimate + 1 Ultimate Launch + 1 Premium payés = {dh(2 * bareme(f)["ultimate"] + bareme(f)["ultimate_launch"] + bareme(f)["premium"])} de commissions. Les gains dépendent du nombre de contrats payés ; ils ne sont pas garantis.</p>
<h3 style="font-size:12pt;margin:5mm 0 1mm">2. Calendrier des versements</h3>
{cal_html}
<p>Règle : une commission est versée à la première date du calendrier qui tombe au moins 14 jours après le paiement du client. <i>Exemple : contrat débuté le 1er du mois, client payé le 3 → délai de rétractation jusqu'au 17 → versement le 31.</i></p>
<h3 style="font-size:12pt;margin:5mm 0 1mm">3. Coordonnées de paiement</h3>
<p>Mode : {v(f, "mode_paiement", "virement bancaire / Cash Plus : ……………………")} · RIB ou n° : {v(f, "rib")}</p>
<div class="sign" style="margin-top:4mm;break-inside:avoid"><div class="box w" style="min-height:24mm;position:relative"><h4>POUR LA SOCIÉTÉ</h4>{signature_societe(f, court=True) if perso and f.get("signe_societe") else ""}</div><div class="box w" style="min-height:24mm"><h4>L'APPORTEUR D'AFFAIRES</h4></div></div></div>'''

    pre = ('<div class="pre"><b>Préambule.</b> La Société propose notamment, sous sa marque <b>LLC Facile</b>, un service d\'accompagnement administratif à la création de sociétés aux États-Unis (LLC, l\'équivalent américain de la SARL), ainsi que des services immobiliers et d\'accompagnement à l\'installation au Maroc. Elle souhaite s\'appuyer sur des apporteurs d\'affaires indépendants pour présenter ses services. L\'Apporteur d\'affaires déclare disposer des compétences et de la disponibilité nécessaires. Les Parties ont donc convenu de ce qui suit.</div>')
    soc = f'''<div class="box"><h3>La Société</h3><p><b>{SOC["nom"]}</b></p><p>{SOC["forme"]}</p><p>RC {SOC["ville"]} n° {SOC["rc"]} · ICE {SOC["ice"]}</p><p class="muted">Ci-après « la Société »</p></div>'''
    sub = f'Réf. <b>{ref}</b> · Établi à {SOC["ville"]}' + (f" · Début : <b>{debut}</b>" if perso and f.get("date_debut") else "")
    body = head("Contrat d'apporteur<br>d'affaires indépendant", sub) + f'<div class="parties">{soc}<div class="box w">{ap}</div></div>' + pre + "".join(A) + sign + annexe
    return page(body, f"Contrat d'apporteur d'affaires {ref}")



# ---------------------------------------------------------------- signature + cachet de la Société
REPRESENTANT = "Sandra Chiha, responsable"


def tampon_svg(taille=38):
    """Cachet rond de la Société (encre bleue, légèrement penché, posé par-dessus la signature)."""
    return f'''<svg class="tampon" width="{taille}mm" height="{taille}mm" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
<defs><path id="tp-c" d="M 100 100 m -73 0 a 73 73 0 1 1 146 0 a 73 73 0 1 1 -146 0"/></defs>
<g fill="none" stroke="#1F3F9A" stroke-opacity=".88"><circle cx="100" cy="100" r="96" stroke-width="4.5"/><circle cx="100" cy="100" r="89" stroke-width="1.4"/><circle cx="100" cy="100" r="58" stroke-width="1.6"/></g>
<g fill="#1F3F9A" fill-opacity=".88" font-family="Montserrat, Inter, sans-serif" font-weight="700">
<text font-size="15.5" letter-spacing=".6"><textPath href="#tp-c" startOffset="0">SOVEREIGNLIFE IMMO SARL · CASABLANCA ·</textPath></text>
<text x="100" y="78" font-size="11" text-anchor="middle">LLC FACILE</text>
<line x1="62" y1="86" x2="138" y2="86" stroke="#1F3F9A" stroke-width="1.2"/>
<text x="100" y="103" font-size="12.5" text-anchor="middle">ICE</text>
<text x="100" y="119" font-size="11.5" text-anchor="middle">{SOC["ice"]}</text>
<text x="100" y="136" font-size="10.5" text-anchor="middle">RC {SOC["rc"]}</text></g></svg>'''


def signature_societe(f, court=False):
    date = fdate(f.get("date_signature") or f.get("date_debut"))
    sig = '<div class="sig-main">S. Chiha</div>'
    tampon = f'<div class="sig-tampon" style="{"right:6mm;top:1mm" if court else "right:3mm;top:25mm"}">{tampon_svg(30 if court else 38)}</div>'
    if court:
        return f'<div class="sig-zone" style="min-height:20mm">{sig}</div>{tampon}'
    return f'''<h4>POUR LA SOCIÉTÉ</h4><p><b>{SOC["nom"]}</b></p><p>Représentée par : <b>{REPRESENTANT}</b></p>
<p class="sig-mention">Lu et approuvé, le {date}</p><div class="sig-zone">{sig}</div>{tampon}'''

# ---------------------------------------------------------------- kit de démarrage
def boutique_block(cur="eur"):
    """Partie « boutique en ligne » des formules Ultimate Launch et Premium (scripts d'appel et kit)."""
    if cur == "mad":
        launch, prem = dh(PRICES["ultimate_launch"][1]), dh(PRICES["premium"][1])
    else:
        launch, prem = f"{PRICES['ultimate_launch'][0]} €", f"{PRICES['premium'][0]} €"
    return f"""<p><b>La boutique en ligne : formules Ultimate Launch ({launch}) et Premium ({prem})</b></p>
<p class="note">À présenter dès que la personne vend en ligne, a des produits ou des formations, ou veut se lancer.</p>
<div class="say">Avec Ultimate Launch, on ne crée pas seulement votre société : on vous crée aussi votre boutique en ligne, ou une boutique Shopify si vous préférez. Le paiement par carte est déjà branché, avec Stripe et PayPal, et on lance la boutique avec vous. Vous apportez vos produits, on s'occupe de la technique. La formule Premium comprend la même boutique, plus la comptabilité de la première année.</div>
<div class="say">Et c'est le bon moment : de plus en plus de gens ne cherchent plus un produit sur Google, ils le demandent directement à une intelligence artificielle comme ChatGPT. Votre boutique est construite pour que ces IA comprennent bien vos produits : nom, prix, stock, livraison. Vous avez donc plus de chances d'être proposé, et vous êtes prêt avant beaucoup de vos concurrents.</div>
<div class="two">
<div class="card"><h3>Ce qui est inclus</h3><ul class="g"><li>Boutique en ligne sur mesure <b>ou</b> boutique Shopify, au choix</li><li>Paiement par carte : Stripe et PayPal branchés</li><li>Adaptée au téléphone</li><li>Lancement de la boutique accompagné</li><li>Premium : en plus, la comptabilité de la 1re année</li></ul></div>
<div class="card"><h3>Pourquoi pas WordPress, Joomla… ?</h3><ul class="g"><li>Sites à extensions souvent lourds et lents</li><li>Mises à jour sans arrêt, sinon failles</li><li>Cibles fréquentes des pirates</li><li>Difficiles à personnaliser vraiment</li><li>Notre boutique sur mesure : légère, rapide, protégée</li></ul></div></div>
<p class="note"><b>Paiement en 2 fois possible</b> pour ces deux formules : le client choisit « En 2 fois » au moment de payer, une partie à la commande, le solde avant la livraison de la boutique. Voir la question « Je peux payer en 2 fois ? ».</p>
<p class="note"><b>À ne jamais dire :</b> « vous serez premier sur ChatGPT » ou « ventes garanties ». On dit : « plus de chances d'être proposé ».</p>
"""


def compta_block():
    """Argument « Ma compta » : application offerte 1 an pour toute souscription jusqu'au 9 mars 2027 (COMPTA_UNTIL de tools/build.py)."""
    return """<p><b>🎁 Nouveau : l'application « Ma compta » offerte pendant 1 an (toutes les formules, jusqu'au 9 mars 2027)</b></p>
<div class="say">Et en ce moment, il y a un vrai plus : si vous vous inscrivez avant le 9 mars, vous recevez gratuitement pendant un an notre application « Ma compta ». Vous y notez vos ventes et vos dépenses, vous prenez vos factures en photo avec le téléphone, et en fin d'année votre comptable reçoit tout le dossier en un clic. Ça marche sur ordinateur et sur téléphone, et c'est réservé à nos clients.</div>
<p class="note">Brochure à envoyer : « Application Ma compta offerte 1 an » (espace apporteur → Documents). Le client reçoit son code d'accès après le paiement. À ne jamais dire : « gratuite à vie » ou « elle remplace le comptable ». On dit : « offerte la première année » et « elle prépare tout pour votre comptable ».</p>
"""


COMPTA_QA = """<div class="qa"><b>« C'est quoi, l'application Ma compta ? »</b>L'application LLC Facile réservée aux clients : ventes, dépenses, factures en photo ou PDF, tableau de bord, et dossier complet (Excel + factures) pour le comptable en un clic. Sur ordinateur et téléphone. Offerte pendant 1 an pour toute souscription jusqu'au 9 mars 2027, avec toutes les formules. Ensuite, le client peut la renouveler ; ses données restent toujours consultables et téléchargeables.</div>
"""


BOUTIQUE_QA_T = """<div class="qa"><b>« Je peux payer en 2 fois ? »</b>Oui, pour Ultimate Launch et Premium, sur demande : Ultimate Launch {SP} ; Premium {SQ}. Le solde est payé avant la livraison de la boutique (au plus tard 30 jours après la commande). Ultimate se paie en une fois. Le client choisit « En 2 fois » au moment de payer (sur le site ou sur sa page de paiement) : il paie l'acompte par carte, LLC Facile lui envoie le lien du solde quand sa boutique est prête. Votre commission est créée une fois le solde payé.</div>
<div class="qa"><b>« C'est quoi, la boutique en ligne ? »</b>Un site où ses clients voient ses produits ou ses services et paient par carte (Stripe, PayPal), adapté au téléphone. Elle est comprise dans Ultimate Launch et dans Premium, et LLC Facile la lance avec lui. Le client fournit ses produits : photos, prix, descriptions.</div>
<div class="qa"><b>« Boutique sur mesure ou Shopify ? »</b>Au choix. Sur mesure : un site léger et rapide, sans abonnement Shopify ni extensions à mettre à jour. Shopify : un outil très connu, mais avec son abonnement mensuel à la charge du client.</div>
<div class="qa"><b>« Pourquoi pas un site WordPress ? »</b>Les sites WordPress, Joomla et autres reposent sur des extensions : ils sont souvent lourds, demandent des mises à jour sans arrêt et sont des cibles fréquentes des pirates. La boutique sur mesure est légère, rapide et protégée.</div>
<div class="qa"><b>« Je serai trouvé par ChatGPT ? »</b>La boutique est construite pour que les IA comprennent bien ses produits, ce qui augmente ses chances d'être proposée quand quelqu'un cherche.</div>
"""


def _split_txt(cur):
    from build import SPLIT
    i = 1 if cur == "mad" else 0
    f = (lambda n: dh(n)) if cur == "mad" else (lambda n: f"{n} €")
    return {k: f"{f(SPLIT[k][0][i])} à la commande, puis {f(SPLIT[k][1][i])}" for k in SPLIT}


def boutique_qa(cur="eur"):
    t = _split_txt(cur)
    return BOUTIQUE_QA_T.replace("{SP}", t["ultimate_launch"]).replace("{SQ}", t["premium"])


BOUTIQUE_QA = None


def kit_html(f):
    nom = f"{f['prenom']} {f['nom']}"
    code = e(f["code"])
    lien = f"llcfacile.com/commander?code={code}"
    b = bareme(f)
    cal = "".join(f"<div>{fdate(x)}</div>" for x in echeances(f["date_debut"], 8)) if f.get("date_debut") else ""
    prix = "".join(f'<tr><td><b>{NOMS[k]}</b></td><td>{x}</td><td class="n">{PRICES[k][0]} €<br><span class="muted">≈ {dh(PRICES[k][1])}</span></td></tr>' for k, x in (
        ("ultimate", "Création de la LLC au Wyoming (frais d'État inclus), <b>domiciliation au Wyoming incluse 12 mois</b>, <b>numéro de téléphone américain</b>, EIN, aide pour Stripe, PayPal et Payoneer, ouverture de 2 ou 3 comptes bancaires pro US au choix (Mercury, Wise, Airwallex), accompagnement complet."),
        ("ultimate_launch", "Tout Ultimate + boutique en ligne ou boutique Shopify au choix, paiements Stripe/PayPal branchés, lancement accompagné. <b>Notre formule recommandée</b> (paiement en 2 fois possible)."),
        ("premium", "Tout Ultimate Launch + comptabilité de la 1re année, déclaration Form 5472 de la 1re année, 1er rapport annuel du Wyoming et domiciliation de la 2e année. <b>L'offre complète : 999 € au lieu de 1 389 € (valeur réelle).</b>")))
    body = head(f"Kit de démarrage<br>{e(nom)}", f"Apporteur d'affaires LLC Facile · Code <b>{code}</b>", kick="LLC Facile · Document personnel et confidentiel") + f'''
<div class="card"><h3>Vos accès</h3><dl class="acc">
<dt>Votre espace</dt><dd class="mono">{ESPACE}</dd>
<dt>Votre code</dt><dd class="mono">{code}</dd>
<dt>Mot de passe</dt><dd>envoyé séparément sur WhatsApp — ne le donnez à personne</dd>
<dt>Votre lien client</dt><dd class="mono">{lien}</dd>
<dt>Début du contrat</dt><dd>{fdate(f["date_debut"]) if f.get("date_debut") else "—"} · réf. {v(f, "ref_contrat", "—")}</dd></dl>
<p class="note" style="margin:3mm 0 0">Votre <b>code</b> peut être donné aux clients (ils le saisissent dans le formulaire du site). Votre <b>mot de passe</b>, jamais.</p></div>

<h2 style="font-size:15pt;margin:6mm 0 3mm">Inscrire un client pendant l'appel</h2>
<ol class="steps">
<li><b>Ouvrez votre espace</b> sur votre téléphone : {ESPACE}, onglet « + Inscrire un client ».</li>
<li><b>Choisissez la formule</b> avec le client : Ultimate, Ultimate Launch ou Premium.</li>
<li><b>Remplissez ses informations</b> : prénom, nom (comme sur le passeport), WhatsApp avec l'indicatif, e-mail, pays, ville, nom souhaité pour la société, activité. Choisissez sa langue (français, darija, anglais).</li>
<li><b>Demandez son accord</b> et cochez la case, puis touchez « Ouvrir le dossier et envoyer le lien ».</li>
<li><b>Envoyez-lui le lien sur WhatsApp</b> avec le bouton vert, pendant que vous l'avez encore au téléphone. Il le reçoit aussi par e-mail.</li>
<li><b>Le client finalise seul</b> : il vérifie son dossier, ajoute son adresse et son passeport, accepte les conditions de vente et paie par carte. Vous êtes prévenu(e) par e-mail dès qu'il a payé.</li>
<li><b>Suivez tout dans votre espace</b> : « Mes clients » (lien envoyé, payé, en cours…) et « Mes commissions ». Un client n'a pas encore payé ? Bouton « Renvoyer le lien ».</li>
</ol>
<div class="no" style="margin-top:2mm"><b>Jamais d'argent en main propre ni sur votre compte.</b> Le client paie uniquement par son lien sécurisé LLC Facile.</div>

<div class="pb"></div>
<h2 style="font-size:15pt;margin:0 0 3mm">Les formules à présenter</h2>
<table class="t"><thead><tr><th>Formule</th><th>Ce qui est inclus</th><th class="n">Prix</th></tr></thead><tbody>{prix}
</tbody></table>
<p class="note"><b>ITIN :</b> pas besoin pour Stripe, PayPal ou le compte bancaire (l'EIN de la société suffit). Il ne sert que dans de rares cas, comme Shopify Payments. Vous ne le vendez pas : si un client en a besoin, notez-le dans « Note pour l'équipe », LLC Facile s'en occupe avec lui.</p>
<p class="note">Le paiement se fait en euros par carte ; les montants en dirhams sont indicatifs. Dès la 2e année : maintenance annuelle de 290 € (domiciliation et agent enregistré, rapport annuel, déclarations fédérales).</p>

<h2 style="font-size:15pt;margin:6mm 0 2mm">Script d'appel</h2>
<p><b>1. Se présenter (10 secondes)</b></p><div class="say">Bonjour, je suis {e(f["prenom"])}, je vous appelle de la part de LLC Facile. Est-ce que vous avez deux minutes ?</div>
<p><b>2. Poser la bonne question</b></p><div class="say">Vous vendez en ligne ou vous travaillez avec des clients à l'étranger ? Est-ce que vous avez déjà eu du mal à utiliser Stripe ou PayPal, ou à recevoir des paiements internationaux ?</div>
<p><b>3. Présenter simplement</b></p><div class="say">LLC Facile vous aide à créer une société américaine, une LLC au Wyoming (une LLC, c'est comme une SARL, ça s'appelle juste comme ça aux États-Unis), 100 % en ligne et en français, sans vous déplacer. Avec elle, vous pouvez ouvrir un compte bancaire américain et demander Stripe et PayPal au nom de votre société. On s'occupe de tout, et vous avez un vrai interlocuteur sur WhatsApp du début à la fin.</div>
<div class="sarl-say"><b>🏛️ À DIRE DÈS LE DÉBUT : UNE LLC, C'EST UNE SARL AMÉRICAINE</b><i>« Une LLC, c'est exactement comme une SARL, sauf qu'aux États-Unis ça s'appelle une LLC. C'est une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming. »</i><span>Beaucoup de gens ne connaissent pas le mot « LLC » et ont peur que ce ne soit pas sérieux : avec la comparaison à la SARL, ils comprennent tout de suite. LLC = Limited Liability Company = société à responsabilité limitée.</span></div>
<div class="anon-say"><b>🔒 ARGUMENT FORT : LA LLC ANONYME</b><i>« Et en plus, au Wyoming, votre société est anonyme : votre nom n'apparaît pas dans le registre public. C'est l'adresse de votre agent enregistré qui figure à la place de la vôtre. Vos concurrents, vos clients ou les curieux ne voient pas qui est derrière la société. »</i><span>Si on vous pose la question : anonyme vis-à-vis du public. L'IRS (le fisc américain), la banque et Stripe connaissent l'identité du client, comme la loi l'exige.</span></div>
<div class="say"><b>🇨🇭 La confiance suisse :</b> « LLC Facile est fondée et dirigée par des entrepreneurs suisses installés au Maroc. Vous avez l'expérience, la qualité de travail et la droiture suisses : des prix clairs, un vrai suivi, et on ne vous promet rien qu'on ne peut pas tenir. »</div>
<p><b>4. Donner le prix</b></p><div class="say">Notre formule recommandée, c'est Ultimate Launch à 699 € : la création de la société, le numéro fiscal américain EIN, l'accompagnement pour le compte bancaire, Stripe et PayPal, et en plus votre boutique en ligne ou Shopify prête à vendre. Si vous n'avez pas besoin de boutique, la formule Ultimate est à 499 € (environ 5 390 dirhams). Et la formule Premium à 999 € ajoute la comptabilité de la première année : au lieu de 1 389 € si on prend tout séparément, le client économise 390 €. Ultimate Launch et Premium peuvent se payer en 2 fois.</div>
{compta_block()}
{boutique_block("eur")}
<p><b>5. Conclure</b></p><div class="say">Si ça vous convient, je vous ouvre le dossier maintenant : ça prend deux minutes. Vous recevez ensuite un lien sur WhatsApp et par e-mail pour vérifier vos informations, ajouter votre passeport et payer en toute sécurité.</div>
<p><b>6. Si la personne hésite</b></p><div class="say">Pas de souci. Je vous envoie le lien du site, et je peux vous rappeler quand vous voulez : quel jour vous arrange ?</div>

<h2 style="font-size:15pt;margin:6mm 0 3mm">Réponses aux questions fréquentes</h2>
<div class="qa"><b>« C'est quoi une LLC ? C'est légal ? »</b>Une LLC, c'est la SARL américaine : c'est exactement comme une SARL, ça s'appelle juste LLC aux États-Unis. Oui, c'est une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming, avec un numéro fiscal (EIN) de l'IRS. Pour les impôts et le change dans son pays, le client se renseigne auprès d'un comptable : on peut le mettre en relation.</div>
{COMPTA_QA}
{boutique_qa()}
<div class="qa"><b>« Mon nom sera-t-il public ? »</b>Non : au Wyoming, la LLC est anonyme vis-à-vis du public. Le nom du propriétaire n'apparaît pas dans le registre, c'est l'agent enregistré qui figure. Depuis août 2026, il n'y a pas non plus de déclaration des bénéficiaires (BOI) à faire. En revanche, le fisc américain, la banque et Stripe connaissent son identité.</div>
<div class="qa"><b>« Il faut payer une domiciliation ? »</b>Non : la société est <b>domiciliée au Wyoming pendant 12 mois, c'est inclus</b> dans toutes les formules. L'adresse de l'agent enregistré est l'adresse légale de la LLC et reçoit le courrier officiel. Au Maroc, la domiciliation se paie à part : ici, rien à payer en plus. Ensuite, elle est renouvelée avec la maintenance annuelle (et la 2e année est incluse dans Premium).</div>@@NMQA@@
<div class="qa"><b>« C'est légal ? »</b>Oui. Créer une LLC aux États-Unis est une démarche officielle, ouverte aux non-résidents. LLC Facile est une marque de Sovereignlife Immo SARL, société enregistrée à Casablanca.</div>
<div class="qa"><b>« Et les impôts ? »</b>Il n'y a pas d'impôt d'État sur les sociétés au Wyoming, mais les impôts du client dépendent de son pays de résidence (et, au Maroc, des règles de l'Office des Changes). LLC Facile ne donne pas de conseil fiscal : dites que vous transmettez la question à l'équipe.</div>
<div class="qa"><b>« Je dois aller aux États-Unis ? »</b>Non, tout se fait en ligne. Il faut seulement un passeport valide.</div>
<div class="qa"><b>« Combien de temps ça prend ? »</b>La société est généralement enregistrée en quelques jours ouvrés. L'EIN (numéro fiscal) peut prendre de quelques jours à plusieurs semaines selon l'IRS.</div>
<div class="qa"><b>« J'aurai Stripe et un compte bancaire à coup sûr ? »</b>On prépare et accompagne les demandes, mais la décision finale appartient à la banque, à Stripe ou à PayPal : rien n'est garanti.</div>
<div class="qa"><b>« Il me faut un ITIN ? »</b>Non, pas pour Stripe, PayPal ou la banque : l'EIN de la société suffit. Shopify Payments demande un ITIN, mais la boutique se configure très bien avec Stripe et PayPal. Si le client y tient vraiment, LLC Facile s'en occupe directement avec lui.</div>
<div class="qa"><b>« Il y a des frais chaque année ? »</b>Oui, dès la 2e année : 290 € par an pour la domiciliation (agent enregistré), le rapport annuel et les déclarations fédérales obligatoires.</div>
<div class="qa"><b>« Je peux me rétracter ? »</b>Oui, le client dispose de 14 jours, sauf s'il demande à démarrer tout de suite (les frais déjà engagés ne sont alors pas remboursés).</div>
<div class="qa"><b>Une question à laquelle vous ne savez pas répondre ?</b>Ne devinez pas : « Je transmets votre question à l'équipe, on vous répond sur WhatsApp. » WhatsApp LLC Facile : {SOC["wa"]}.</div>

<div class="two" style="margin-top:5mm">
<div class="ok"><b>À faire</b><ul class="g" style="margin-top:2mm"><li>Appeler à des heures raisonnables</li><li>Rester poli(e), souriant(e), patient(e)</li><li>Inscrire un client seulement s'il est d'accord</li><li>Renvoyer vers l'équipe pour les questions fiscales ou juridiques</li></ul></div>
<div class="no"><b>À ne jamais faire</b><ul class="g" style="margin-top:2mm"><li>Promettre « 0 impôt » ou donner un conseil fiscal</li><li>Promettre une banque, Stripe, PayPal ou un ITIN « garanti »</li><li>Encaisser de l'argent soi-même</li><li>Insister auprès de quelqu'un qui dit non, ou partager la liste de contacts</li></ul></div></div>

<h2 style="font-size:15pt;margin:6mm 0 2mm">Vos commissions</h2>
{table_bareme(f)}
<p>Versées tous les 15 jours, au moins 14 jours après le paiement du client. Vos prochaines dates : </p><div class="cal">{cal}</div>
<p class="note">Contact LLC Facile : WhatsApp {SOC["wa"]} · {SOC["mail"]}</p>'''
    return page(body, f"Kit de démarrage {nom}")


# ---------------------------------------------------------------- relevé et note de commission
def releve_data(f):
    r = f["releve"]
    lignes = r["lignes"]
    total = sum(int(x["montant_dh"]) for x in lignes)
    return r, lignes, total


def releve_html(f):
    r, lignes, total = releve_data(f)
    nom = f"{f['prenom']} {f['nom']}"
    rows = "".join(f'<tr><td>{e(x.get("client", ""))}<br><span class="muted">{e(x.get("reference", ""))}</span></td><td>{e(NOMS.get(x.get("type") if x.get("type") == "itin" else x.get("formule"), x.get("formule", "")))}</td><td>{fdate(x["client_paye_le"]) if x.get("client_paye_le") else ""}</td><td class="n">{dh(x["montant_dh"])}</td></tr>' for x in lignes) or '<tr><td colspan="4">Aucune commission sur cette période.</td></tr>'
    body = head("Relevé de commissions", f"{e(nom)} · code <b>{e(f['code'])}</b> · contrat {v(f, 'ref_contrat', '—')}", kick="LLC Facile · Apporteurs d'affaires") + f'''
<div class="parties"><div class="box"><h3>Versement</h3><p>Date de versement : <b>{fdate(r["date_versement"])}</b></p><p>Période : contrats payés jusqu'au {fdate(r["paye_jusquau"]) if r.get("paye_jusquau") else "—"}</p><p>Mode : {e(r.get("mode") or f.get("mode_paiement") or "—")}</p></div>
<div class="box w"><h3>Apporteur</h3><p><b>{e(nom)}</b></p><p>{v(f, "telephone", "")}</p><p>RIB / n° : {v(f, "rib", "—")}</p></div></div>
<table class="t"><thead><tr><th>Client</th><th>Contrat</th><th>Payé par le client le</th><th class="n">Commission</th></tr></thead><tbody>{rows}</tbody>
<tfoot><tr><td colspan="3">Total versé</td><td class="n">{dh(total)}</td></tr></tfoot></table>
{f'<p><b>Déduction :</b> {e(r["deduction_motif"])} : − {dh(r["deduction_dh"])}. <b>Net versé : {dh(total - int(r["deduction_dh"]))}</b></p>' if r.get("deduction_dh") else ""}
<p class="note">Commissions calculées selon l'Annexe 1 de votre contrat (50 % du bénéfice net, barème forfaitaire par formule), versées au moins 14 jours après le paiement du client. Retrouvez le détail à tout moment dans votre espace : {ESPACE}.</p>
<p class="note">Document établi par {SOC["nom"]} le {fdate(dt.date.today())}.</p>'''
    return page(body, f"Relevé de commissions {nom}")


def note_html(f):
    r, lignes, total = releve_data(f)
    net = total - int(r.get("deduction_dh") or 0)
    nom = f"{f['prenom']} {f['nom']}"
    num = r.get("numero") or f"{f['code']}-{d(r['date_versement']).strftime('%Y%m%d')}"
    rows = "".join(f'<tr><td>Commission d\'apport d\'affaires – client {e(x.get("client", ""))} ({e(x.get("reference", ""))})</td><td class="n">{dh(x["montant_dh"])}</td></tr>' for x in lignes)
    body = head("Note de commission", f"N° <b>{e(num)}</b> · {fdate(r['date_versement'])}", kick="Apporteur d'affaires indépendant") + f'''
<div class="parties"><div class="box w"><h3>Émetteur</h3><p><b>{e(nom)}</b></p><p>{v(f, "adresse", "")} {v(f, "ville", "")}</p><p>CIN {v(f, "cin")}</p><p>{("IF / ICE " + e(f["if_ice"])) if f.get("if_ice") else "Statut : " + v(f, "statut_juridique", "……………")}</p></div>
<div class="box"><h3>Destinataire</h3><p><b>{SOC["nom"]}</b></p><p>Casablanca · RC {SOC["rc"]}</p><p>ICE {SOC["ice"]}</p></div></div>
<table class="t"><thead><tr><th>Désignation</th><th class="n">Montant</th></tr></thead><tbody>{rows}</tbody>
<tfoot>{f'<tr><td>Déduction : {e(r["deduction_motif"])}</td><td class="n">− {dh(r["deduction_dh"])}</td></tr>' if r.get("deduction_dh") else ""}<tr><td>Net à payer</td><td class="n">{dh(net)}</td></tr></tfoot></table>
<p>Contrat d'apporteur d'affaires réf. {v(f, "ref_contrat", "—")}. Règlement par {e(r.get("mode") or f.get("mode_paiement") or "virement")} — RIB / n° : {v(f, "rib", "……………")}.</p>
<p class="note">Note pré-remplie par {SOC["nom"]} à partir du relevé de commissions. Si vous êtes auto-entrepreneur, vous pouvez la remplacer par votre propre facture (mentions obligatoires de votre statut). Vous restez seul(e) responsable de la déclaration de ces revenus.</p>
<div class="sign"><div></div><div class="box w"><h4>SIGNATURE DE L'APPORTEUR</h4><p class="muted">Fait à ……………………, le ……………………</p></div></div>'''
    return page(body, f"Note de commission {nom}")


# ---------------------------------------------------------------- avenant, fin, attestation
def avenant_html(f):
    a = f["avenant"]
    nom = f"{f['prenom']} {f['nom']}"
    nb = bareme({"commissions": a.get("commissions", {})}) if a.get("commissions") else None
    items = []
    if nb:
        items.append(f"<p><b>Barème des commissions.</b> À compter du {fdate(a['date_effet'])}, le barème de l'Annexe 1 est remplacé par le suivant :</p>{table_bareme({'commissions': nb})}")
    for t in a.get("autres", []):
        items.append(f"<p>{e(t)}</p>")
    body = head(f"Avenant n° {e(str(a.get('numero', 1)))}<br>au contrat d'apporteur d'affaires", f"Contrat réf. <b>{v(f, 'ref_contrat', '—')}</b> · {e(nom)} · code {e(f['code'])}") + f'''
<p>Entre <b>{SOC["nom"]}</b>, RC {SOC["ville"]} {SOC["rc"]}, ICE {SOC["ice"]} (« la Société »), et <b>{e(nom)}</b>, CIN {v(f, "cin")} (« l'Apporteur d'affaires »), il est convenu ce qui suit, en modification du contrat d'apporteur d'affaires réf. {v(f, "ref_contrat", "—")} :</p>
<div class="art"><h2><small>ARTICLE 1</small>Modification</h2>{"".join(items)}</div>
<div class="art"><h2><small>ARTICLE 2</small>Date d'effet</h2><p>Le présent avenant prend effet le {fdate(a["date_effet"])}. Il s'applique aux contrats payés par les clients à compter de cette date ; les commissions sur les contrats payés avant restent calculées selon les conditions précédentes.</p></div>
<div class="art"><h2><small>ARTICLE 3</small>Autres clauses</h2><p>Toutes les autres clauses du contrat restent inchangées.</p></div>
<p style="margin-top:5mm">Fait à {SOC["ville"]}, le …………………………… · en deux exemplaires.</p>
<div class="sign"><div class="box w"><h4>POUR LA SOCIÉTÉ</h4><p class="muted">Signature et cachet</p></div><div class="box w"><h4>L'APPORTEUR D'AFFAIRES</h4><p><b>{e(nom)}</b></p><p class="muted">« Lu et approuvé », signature</p></div></div>'''
    return page(body, f"Avenant {nom}")


def fin_html(f):
    x = f["fin"]
    nom = f"{f['prenom']} {f['nom']}"
    motif = {"preavis_societe": f"Conformément à l'article 13 du contrat, nous vous informons que nous mettons fin à notre contrat d'apporteur d'affaires, avec un préavis de 15 jours. Le contrat prendra fin le <b>{fdate(x['date_fin'])}</b>.",
             "preavis_apporteur": f"Nous accusons réception de votre décision de mettre fin à notre contrat d'apporteur d'affaires. Conformément à l'article 13, le contrat prendra fin le <b>{fdate(x['date_fin'])}</b>, à l'issue du préavis de 15 jours.",
             "faute": f"En raison d'un manquement grave à vos obligations ({e(x.get('details', 'voir ci-dessous'))}), et conformément à l'article 13 du contrat, nous mettons fin à notre contrat d'apporteur d'affaires avec effet immédiat, le <b>{fdate(x['date_fin'])}</b>.",
             "accord": f"D'un commun accord, nous mettons fin à notre contrat d'apporteur d'affaires le <b>{fdate(x['date_fin'])}</b>."}[x.get("type", "accord")]
    body = head("Fin du contrat<br>d'apporteur d'affaires", f"Contrat réf. <b>{v(f, 'ref_contrat', '—')}</b> · {e(nom)}") + f'''
<p class="right">{SOC["ville"]}, le {fdate(x.get("date_lettre") or dt.date.today())}</p>
<p><b>{e(nom)}</b><br>{v(f, "adresse", "")} {v(f, "ville", "")}</p>
<p><b>Objet : fin du contrat d'apporteur d'affaires réf. {v(f, "ref_contrat", "—")}</b></p>
<p>{"Madame" if f.get("civilite") == "Mme" else "Monsieur" if f.get("civilite") == "M." else "Madame, Monsieur"},</p>
<p>{motif}</p>
<p>À cette date, votre accès à l'espace apporteur et votre code <span class="mono">{e(f["code"])}</span> seront désactivés.</p>
<p>Les commissions dues sur les contrats payés par vos clients avant la fin du contrat vous restent acquises et seront versées aux dates prévues{(" : " + dh(x["commissions_restantes_dh"]) + " à ce jour") if x.get("commissions_restantes_dh") else ""}.</p>
<p>Nous vous rappelons que les obligations de confidentialité (2 ans) et de non-sollicitation (12 mois) prévues aux articles 10 et 11 continuent de s'appliquer, et vous remercions de supprimer ou de nous restituer les listes de contacts qui vous ont été confiées.</p>
<p>{e(x.get("mot_de_fin", "Nous vous remercions pour votre collaboration."))}</p>
<p style="margin-top:8mm">Pour {SOC["nom"]}<br><span class="muted">Signature et cachet</span></p>'''
    return page(body, f"Fin de contrat {nom}")


def attestation_html(f):
    x = f["attestation"]
    nom = f"{f['prenom']} {f['nom']}"
    body = head("Attestation de commissions", f"{e(nom)} · contrat <b>{v(f, 'ref_contrat', '—')}</b>") + f'''
<p style="margin-top:8mm">Nous soussignés, <b>{SOC["nom"]}</b>, RC {SOC["ville"]} {SOC["rc"]}, ICE {SOC["ice"]}, attestons avoir versé à <b>{e(nom)}</b>, CIN {v(f, "cin")}, au titre de son contrat d'apporteur d'affaires indépendant réf. {v(f, "ref_contrat", "—")}, la somme totale de <b>{dh(x["total_dh"])}</b> de commissions, pour la période du {fdate(x["du"])} au {fdate(x["au"])}.</p>
<p>L'intéressé(e) exerce en tant qu'apporteur d'affaires indépendant, sans lien de subordination avec la Société.</p>
<p>Attestation délivrée à la demande de l'intéressé(e) pour servir et valoir ce que de droit.</p>
<p style="margin-top:10mm">Fait à {SOC["ville"]}, le {fdate(x.get("date") or dt.date.today())}</p>
<p style="margin-top:8mm">Pour {SOC["nom"]}<br><span class="muted">Signature et cachet</span></p>'''
    return page(body, f"Attestation {nom}")


# ---------------------------------------------------------------- dossier de présentation (générique)
def dossier_html(europe=False):
    b = COM_EUR if europe else BAREME_DEFAUT
    cm = eur if europe else dh
    wa = "+33 7 80 80 31 30" if europe else SOC["wa"]
    nm_on = dt.date.today() <= PROMO_FIN
    # (Ultimate, Ultimate Nouveau-Mexique, Launch, Premium)
    ex = [("Petit mois", (2, 2, 0, 0)), ("Mois régulier", (3, 3, 1, 1)), ("Très bon mois", (5, 5, 2, 2))] if nm_on else [("Petit mois", (2, 0, 0, 0)), ("Mois régulier", (3, 0, 1, 1)), ("Très bon mois", (5, 0, 2, 2))]
    def det(a, n, c, l):
        parts = [f"{a} Ultimate"] + ([f"{n} Nouveau-Mexique"] if n else []) + [f"{c} Launch", f"{l} Premium"]
        return ", ".join(parts)
    exr = "".join(f'<tr><td>{t}</td><td>{a + n + c + l} ({det(a, n, c, l)})</td><td class="n"><b>≈ {cm(a * b["ultimate"] + n * b["ultimate_nm"] + c * b["ultimate_launch"] + l * b["premium"])}</b></td></tr>' for t, (a, n, c, l) in ex)
    nm_note = (f'<div class="card" style="border:2px solid #C9A24A;background:#FBF3DC;margin:3mm 0"><h3>🎄 Offre spéciale fin d\'année : un argument de plus au téléphone</h3>'
               f'<p>Jusqu\'au 31 décembre 2026, la formule <b>Ultimate Nouveau-Mexique</b> est à <b>{PROMO_NM[0]} €{"" if europe else " (≈ " + dh(PROMO_NM[1]) + ")"}</b> au lieu de 499 €. Même contenu que l\'Ultimate, la société est créée au Nouveau-Mexique. '
               f'Votre commission : <b>{"≈ " if europe else ""}{cm(b["ultimate_nm"])}</b> par contrat payé. Un prix plus bas et une date limite : c\'est plus facile à conclure. '
               f'Pour cette offre, envoyez au client votre lien : <b>llcfacile.com/commander?formule=ultimate_nm&amp;code=VOTRECODE</b>.</p></div>') if nm_on else ""
    body = head("Devenez apporteur<br>d'affaires LLC Facile", "Travaillez depuis chez vous, en indépendant · <b>la moitié du bénéfice de chaque contrat</b>", kick="LLC Facile · Partenariat" + (" · France, Belgique, Suisse" if europe else "")) + f'''
<div class="pre">LLC Facile aide les entrepreneurs {"francophones (France, Belgique, Suisse…)" if europe else "marocains et francophones"} à créer leur société LLC aux États-Unis (Wyoming), 100 % en ligne et en français. Une LLC, c'est la SARL américaine : exactement comme une SARL, ça s'appelle juste LLC aux États-Unis. Une vraie société, tout à fait légale. Grâce à elle, ils ont un numéro de téléphone américain, 2 ou 3 comptes bancaires américains au choix (Mercury, Wise, Airwallex), Stripe et PayPal, pour encaisser des clients du monde entier, avec 6 mois d'accompagnement. Argument fort : au Wyoming, la LLC est anonyme, le nom du propriétaire n'apparaît pas dans le registre public. Et la société est domiciliée au Wyoming pendant 12 mois, c'est inclus : pas de domiciliation à payer en plus. Nous cherchons des apporteurs d'affaires indépendants qui téléphonent aux prospects depuis chez eux.</div>
<div class="two"><div class="card"><h3>Votre rôle</h3><ul class="g"><li>Appeler les contacts de la liste que nous vous donnons : agences web, freelances, boutiques en ligne, petites entreprises.</li><li>Présenter l'offre avec le script fourni.</li><li>Inscrire le client <b>pendant l'appel</b> depuis votre espace apporteur : il reçoit son lien de paiement sur WhatsApp et par e-mail.</li><li>Suivre vos clients et vos commissions dans votre espace.</li></ul></div>
<div class="card"><h3>Ce que nous fournissons</h3><ul class="g"><li>Les listes de contacts, une liste personnelle renouvelée régulièrement, et des contacts chauds venus de nos publicités.</li><li>Le script d'appel, les réponses aux questions et une formation offerte.</li><li>Votre code personnel, votre espace apporteur et votre lien client.</li><li>Tout le travail après la vente : création de la société, paiement sécurisé, suivi du client.</li></ul></div></div>
{'<div class="pb"></div>' if nm_on else ""}<h2 style="font-size:15pt;margin:{"0" if nm_on else "4mm"} 0 2mm">Combien vous gagnez</h2>
<p>Vous recevez la moitié du bénéfice de chaque contrat payé grâce à vous (prix payé par le client, moins les frais directs du dossier), sous forme d'un montant fixe par formule :</p>
{table_bareme({}, europe)}
{nm_note}
<table class="t"><thead><tr><th>Exemples par mois</th><th>Contrats payés</th><th class="n">Votre gain</th></tr></thead><tbody>{exr}</tbody></table>
<p class="note">Montants fixés dans votre contrat. Les gains dépendent du nombre de contrats payés ; ils ne sont pas garantis. Les premières semaines servent à prendre en main le script.</p>
<div class="pb"></div>
<h2 style="font-size:15pt;margin:0 0 2mm">Votre statut et votre paiement</h2>
<p>Vous travaillez en indépendant, pas en salarié : vous choisissez vos horaires, vous travaillez d'où vous voulez et vous pouvez garder d'autres activités. {"Vous déclarez vous-même vos commissions : en France, le statut de micro-entrepreneur est le plus simple ; en Belgique, celui d'indépendant (à titre complémentaire si vous avez déjà un emploi). Montants indiqués en euros, à titre indicatif : ils sont fixés dans votre contrat." if europe else "Le statut d'auto-entrepreneur est le plus simple pour déclarer vos commissions."}</p>
<table class="t"><thead><tr><th>Étape</th><th>Ce qui se passe</th></tr></thead><tbody>
<tr><td>1. Le client paie</td><td>Par carte, de façon sécurisée, avec le lien qu'il a reçu. Vous êtes prévenu(e) par e-mail.</td></tr>
<tr><td>2. 14 jours</td><td>Le client dispose de 14 jours pour se rétracter. Passé ce délai, votre commission est validée.</td></tr>
<tr><td>3. Versement</td><td>Tous les 15 jours à partir du début de votre contrat, avec un relevé détaillé, {"par virement bancaire (ou Wise)." if europe else "par virement ou Cash Plus."}</td></tr></tbody></table>
<div class="two"><div class="card"><h3>Le profil recherché</h3><ul class="g"><li>{"Vous parlez couramment français." if europe else "Vous parlez bien français (la darija est un plus)."}</li><li>Vous êtes à l'aise au téléphone, patient(e) et sérieux(se).</li><li>Vous avez un téléphone, internet et un peu de temps chaque semaine.</li></ul></div>
<div class="card"><h3>Les règles</h3><ul class="g"><li>Jamais de promesse « 0 % d'impôt » ni de conseil fiscal ou juridique.</li><li>Jamais de compte bancaire, Stripe ou ITIN « garanti ».</li><li>Jamais d'argent encaissé vous-même.</li><li>Les listes de contacts restent confidentielles ({"RGPD" if europe else "loi 09-08"}).</li></ul></div></div>
<h2 style="font-size:15pt;margin:4mm 0 2mm">Comment démarrer</h2>
<ol class="steps"><li>Écrivez-nous sur WhatsApp au {wa} : « Je veux devenir apporteur d'affaires ».</li><li>Court échange pour faire connaissance et répondre à vos questions.</li><li>Signature de votre contrat d'apporteur : inscription gratuite, sans engagement de durée.</li><li>Formation offerte, puis réception de votre code, de vos accès et de votre première liste.</li></ol>
<p class="note">Aucun frais d'inscription, aucun achat obligatoire. Contact : WhatsApp {wa} · {SOC["mail"]} · llcfacile.com/apporteurs</p>'''
    return page(body, "Dossier apporteur d'affaires LLC Facile" + (" – Europe" if europe else ""))


# ---------------------------------------------------------------- script d'appel Tunisie (générique)
def tunisie_html():
    p = {k: PRICES[k][0] for k in PRICES}
    body = head("Script d'appel<br>Tunisie", "Pour les apporteurs d'affaires · <b>Tunis, Grand Tunis et toute la Tunisie</b>", kick="LLC Facile · Document interne apporteurs") + f'''
<div class="pre"><b>Le message à faire passer :</b> une LLC, c'est une SARL américaine (même chose qu'une SARL, ça s'appelle juste LLC aux États-Unis). avec une LLC américaine, le prospect encaisse ses clients du monde entier avec Stripe et PayPal au nom de sa société, sur un compte bancaire américain. Ensuite, l'argent revient en Tunisie de façon <b>propre et déclarée</b>, avec l'aide d'un <b>comptable partenaire en Tunisie</b> que LLC Facile lui présente.</div>

<h2 style="font-size:15pt;margin:2mm 0 2mm">Qui appeler en priorité</h2>
<ul class="g"><li><b>Agences web, marketing, design, vidéo, développeurs, freelances</b> qui travaillent ou veulent travailler pour des clients en France, en Europe, dans le Golfe ou aux États-Unis.</li>
<li><b>Boutiques en ligne et marques</b> qui veulent vendre à l'étranger.</li>
<li><b>Tunisiens qui vivent à l'étranger</b> (France, Canada, Golfe…) : pour eux, les règles de change tunisiennes ne s'appliquent pas, c'est le cas le plus simple.</li></ul>

<h2 style="font-size:15pt;margin:5mm 0 2mm">Le script</h2>
<p><b>1. Se présenter (10 secondes)</b></p><div class="say">Bonjour, je suis [prénom], je vous appelle de la part de LLC Facile. Vous avez deux minutes ?</div>
<p><b>2. Trouver le besoin</b></p><div class="say">Vous travaillez avec des clients à l'étranger, ou vous aimeriez le faire ? Aujourd'hui, comment vous vous faites payer par un client en France ou aux États-Unis ? Vous avez déjà essayé Stripe ou PayPal ?</div>
<p class="note">Laissez parler. En Tunisie, la réponse est souvent : « c'est compliqué », « PayPal ne marche pas », « je passe par quelqu'un à l'étranger ». C'est exactement le problème qu'on règle.</p>
<p><b>3. Présenter la solution</b></p><div class="say">LLC Facile vous crée une société américaine, une LLC au Wyoming (une LLC, c'est comme une SARL, ça s'appelle juste comme ça aux États-Unis), 100 % en ligne et en français, sans vous déplacer. Au nom de cette société, vous pouvez ouvrir un compte bancaire américain et demander Stripe et PayPal. Vos clients du monde entier vous paient comme ils paieraient une entreprise américaine : par carte, en dollars ou en euros.</div>
<div class="sarl-say"><b>🏛️ À DIRE DÈS LE DÉBUT : UNE LLC, C'EST UNE SARL AMÉRICAINE</b><i>« Une LLC, c'est exactement comme une SARL, sauf qu'aux États-Unis ça s'appelle une LLC. C'est une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming. »</i><span>Beaucoup de gens ne connaissent pas le mot « LLC » et ont peur que ce ne soit pas sérieux : avec la comparaison à la SARL, ils comprennent tout de suite. LLC = Limited Liability Company = société à responsabilité limitée.</span></div>
<div class="anon-say"><b>🔒 ARGUMENT FORT : LA LLC ANONYME</b><i>« Et en plus, au Wyoming, votre société est anonyme : votre nom n'apparaît pas dans le registre public. C'est l'adresse de votre agent enregistré qui figure à la place de la vôtre. Vos concurrents, vos clients ou les curieux ne voient pas qui est derrière la société. »</i><span>Si on vous pose la question : anonyme vis-à-vis du public. L'IRS (le fisc américain), la banque et Stripe connaissent l'identité du client, comme la loi l'exige.</span></div>
<div class="say"><b>🇨🇭 La confiance suisse :</b> « LLC Facile est fondée et dirigée par des entrepreneurs suisses installés au Maroc. Vous avez l'expérience, la qualité de travail et la droiture suisses : des prix clairs, un vrai suivi, et on ne vous promet rien qu'on ne peut pas tenir. »</div>
<p><b>4. Rassurer sur le retour de l'argent en Tunisie</b></p><div class="say">Et pour ramener l'argent en Tunisie, ça se fait proprement : par exemple, si vous avez déjà une société en Tunisie, votre LLC lui sous-traite le travail et lui paie ses factures par virement. Pour la Tunisie, c'est de l'export de services. On vous met en relation avec notre comptable partenaire en Tunisie, qui organise tout et s'occupe de vos déclarations pour que tout soit en règle.</div>
<p><b>5. Donner le prix</b></p><div class="say">Notre formule recommandée, c'est Ultimate Launch à {p["ultimate_launch"]} € : la création de la société, le numéro fiscal américain EIN, l'accompagnement pour le compte bancaire, Stripe et PayPal, et en plus votre boutique en ligne ou Shopify prête à vendre. Si vous n'avez pas besoin de boutique, la formule Ultimate est à {p["ultimate"]} €. Et la formule Premium à {p["premium"]} € ajoute la comptabilité de la première année : au lieu de 1 389 € si on prend tout séparément, le client économise 390 €. Ultimate Launch et Premium peuvent se payer en 2 fois.</div>
{compta_block()}
{boutique_block("eur")}
<p><b>6. Conclure</b></p><div class="say">Si ça vous convient, je vous ouvre le dossier maintenant, ça prend deux minutes. Vous recevez ensuite un lien sur WhatsApp et par e-mail pour vérifier vos informations, ajouter votre passeport et payer en ligne.</div>
<p><b>7. Si la personne hésite</b></p><div class="say">Je comprends. Je vous envoie le lien du site sur WhatsApp, et si vous voulez, notre comptable en Tunisie peut d'abord répondre à vos questions. Je vous rappelle quel jour ?</div>

<h2 style="font-size:15pt;margin:5mm 0 3mm">Les avantages à mettre en avant</h2>
<div class="two">
<div class="card"><h3>Encaisser le monde entier</h3><ul class="g"><li>Stripe, PayPal et Payoneer au nom de la société américaine</li><li>Paiement par carte de clients en France, en Europe, au Golfe, aux États-Unis</li><li>2 ou 3 comptes bancaires américains au choix (Mercury, Wise, Airwallex), en dollars, et en euros selon la banque</li><li>Numéro de téléphone américain inclus</li></ul></div>
<div class="card"><h3>Crédibilité et simplicité</h3><ul class="g"><li>Une vraie société américaine pour facturer des clients étrangers</li><li>Vendre sur Shopify, Amazon, Etsy, ou proposer ses services en ligne</li><li>100 % en ligne et en français, interlocuteur sur WhatsApp</li></ul></div></div>

<h2 style="font-size:15pt;margin:3mm 0 2mm">Comment l'argent revient en Tunisie</h2>
<ol class="steps">
<li><b>Le client étranger paie la LLC</b> par Stripe ou PayPal (carte bancaire).</li>
<li><b>L'argent arrive sur le compte bancaire américain</b> de la LLC.</li>
<li><b>La LLC envoie l'argent en Tunisie par virement</b>, avec une justification : le plus courant est le paiement des factures de la société tunisienne du client, qui fait le travail en sous-traitance (export de services). Le comptable choisit la bonne solution selon chaque cas.</li>
<li><b>Le comptable partenaire en Tunisie</b> s'occupe de la comptabilité et des déclarations (impôts, Banque centrale) pour que tout soit en règle.</li></ol>
<p class="note">Depuis la Loi de Finances 2026, un Tunisien résidant en Tunisie peut ouvrir un compte en devises sans autorisation préalable de la Banque centrale. Un nouveau Code des changes est en préparation. Ne citez pas de règle précise au téléphone : renvoyez vers le comptable.</p>

<h2 style="font-size:15pt;margin:4mm 0 2mm">Questions fréquentes en Tunisie</h2>
<div class="qa"><b>« C'est quoi une LLC ? C'est légal ? »</b>Une LLC, c'est la SARL américaine : c'est exactement comme une SARL, ça s'appelle juste LLC aux États-Unis. Oui, c'est une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming, avec un numéro fiscal (EIN) de l'IRS. Pour les impôts et le change dans son pays, le client se renseigne auprès d'un comptable : on peut le mettre en relation.</div>
{COMPTA_QA}
{boutique_qa()}
<div class="qa"><b>« Mon nom sera-t-il public ? »</b>Non : au Wyoming, la LLC est anonyme vis-à-vis du public. Le nom du propriétaire n'apparaît pas dans le registre, c'est l'agent enregistré qui figure. Depuis août 2026, il n'y a pas non plus de déclaration des bénéficiaires (BOI) à faire. En revanche, le fisc américain, la banque et Stripe connaissent son identité.</div>
<div class="qa"><b>« Il faut payer une domiciliation ? »</b>Non : la société est <b>domiciliée au Wyoming pendant 12 mois, c'est inclus</b> dans toutes les formules. L'adresse de l'agent enregistré est l'adresse légale de la LLC et reçoit le courrier officiel. Au Maroc, la domiciliation se paie à part : ici, rien à payer en plus. Ensuite, elle est renouvelée avec la maintenance annuelle (et la 2e année est incluse dans Premium).</div>@@NMQA@@
<div class="qa"><b>« C'est légal pour un Tunisien ? »</b>Oui, créer une LLC aux États-Unis est ouvert à tous. Pour un Tunisien qui vit en Tunisie, posséder une société à l'étranger doit être déclaré : c'est le rôle de notre comptable partenaire en Tunisie, qui l'accompagne pour être en règle. Pour un Tunisien qui vit à l'étranger, la question ne se pose pas.</div>
<div class="qa"><b>« PayPal ne marche pas en Tunisie, non ? »</b>Pour un compte personnel tunisien, c'est limité. Ici, le compte Stripe ou PayPal est au nom de la société américaine, avec son adresse et son compte bancaire américains. L'ouverture reste décidée par Stripe et PayPal : on accompagne la demande, mais rien n'est garanti.</div>
<div class="qa"><b>« Comment je récupère mon argent ? »</b>Par virement depuis le compte américain de la LLC vers la Tunisie, avec une justification (par exemple les factures de sa société tunisienne). Le comptable en Tunisie organise tout.</div>
<div class="qa"><b>« Et les impôts ? »</b>Pas d'impôt d'État sur les sociétés au Wyoming, mais les impôts dépendent du pays où la personne vit. Ne promettez jamais « 0 impôt » : « notre comptable en Tunisie vous expliquera votre situation ».</div>
<div class="qa"><b>« Comment je paie LLC Facile ? »</b>En ligne, par carte bancaire, en euros, avec le lien sécurisé. Il faut une carte qui permet les paiements à l'étranger. Si ce n'est pas possible, notez-le dans « Note pour l'équipe » : LLC Facile voit avec lui.</div>
<div class="qa"><b>« Je dois aller aux États-Unis ? »</b>Non, tout se fait en ligne avec un passeport valide.</div>
<div class="qa"><b>« Il y a des frais chaque année ? »</b>Oui, dès la 2e année : {RENEW[0]} € par an (domiciliation et agent enregistré, rapport annuel, déclarations fédérales). La comptabilité tunisienne est faite par le comptable partenaire, sur devis.</div>

<div class="two" style="margin-top:4mm">
<div class="ok"><b>À dire</b><ul class="g" style="margin-top:2mm"><li>« Une LLC, c'est comme une SARL, ça s'appelle juste LLC aux États-Unis »</li><li>« C'est possible, et notre comptable en Tunisie vous aide à tout déclarer »</li><li>« On accompagne la demande Stripe et PayPal »</li><li>« L'argent revient en Tunisie par virement, avec des factures »</li></ul></div>
<div class="no"><b>À ne jamais dire</b><ul class="g" style="margin-top:2mm"><li>« 0 impôt », « personne ne le saura », « pas besoin de déclarer »</li><li>« Stripe, PayPal ou la banque sont garantis »</li><li>« Gardez l'argent aux États-Unis, ça ne regarde pas la Tunisie »</li></ul></div></div>
<p class="note" style="margin-top:3mm">LLC Facile a une équipe complète, avec un juriste et un comptable : les questions fiscales et de change sont traitées par notre comptable. Contact : WhatsApp {SOC["wa"]} · {SOC["mail"]}</p>'''
    return page(body, "Script d'appel Tunisie LLC Facile")


def maroc_html():
    p = {k: PRICES[k] for k in PRICES}
    body = head("Script d'appel<br>Maroc", "Pour les apporteurs d'affaires · <b>Casablanca, Rabat, Marrakech, Tanger, Agadir et tout le Maroc</b>", kick="LLC Facile · Document interne apporteurs") + f'''
<div class="pre"><b>Le message à faire passer :</b> une LLC, c'est une SARL américaine (même chose qu'une SARL, ça s'appelle juste LLC aux États-Unis). Stripe n'accepte pas les sociétés marocaines. Avec une LLC américaine au Wyoming, le prospect encaisse ses clients du monde entier par carte, avec Stripe et PayPal au nom de sa société, sur un compte bancaire américain. Et sa société est <b>anonyme</b> : son nom n'apparaît pas dans le registre public.</div>

<h2 style="font-size:15pt;margin:2mm 0 2mm">Qui appeler en priorité</h2>
<ul class="g"><li><b>Formateurs, coachs, créateurs de contenu</b> qui vendent des formations, ebooks ou accompagnements en ligne.</li>
<li><b>E-commerce, dropshipping, boutiques Shopify</b> qui veulent vendre en Europe et ailleurs.</li>
<li><b>Agences web et marketing, développeurs, freelances</b> qui travaillent pour des clients en France, en Europe ou dans le Golfe.</li>
<li><b>Marocains du monde (MRE)</b> qui veulent une structure simple pour vendre en ligne.</li></ul>

<h2 style="font-size:15pt;margin:5mm 0 2mm">Le script</h2>
<p><b>1. Se présenter (10 secondes)</b></p><div class="say">Bonjour, je suis [prénom], je vous appelle de la part de LLC Facile. Vous avez deux minutes ?</div>
<p><b>2. Trouver le besoin</b></p><div class="say">Vous vendez en ligne ou vous travaillez avec des clients à l'étranger ? Aujourd'hui, comment vos clients en France ou en Europe vous paient ? Vous avez déjà essayé d'ouvrir Stripe ?</div>
<p class="note">Laissez parler. Au Maroc, la réponse est souvent : « Stripe n'accepte pas le Maroc », « je passe par un ami en France », « mes clients ne peuvent pas payer par carte ». C'est exactement le problème qu'on règle.</p>
<p><b>3. Présenter la solution</b></p><div class="say">LLC Facile vous crée une société américaine, une LLC au Wyoming (une LLC, c'est comme une SARL, ça s'appelle juste comme ça aux États-Unis), 100 % en ligne et en français, sans vous déplacer. Au nom de cette société, vous pouvez ouvrir un compte bancaire américain et demander Stripe et PayPal. Vos clients du monde entier vous paient par carte, en dollars ou en euros, comme ils paieraient une entreprise américaine.</div>
<div class="sarl-say"><b>🏛️ À DIRE DÈS LE DÉBUT : UNE LLC, C'EST UNE SARL AMÉRICAINE</b><i>« Une LLC, c'est exactement comme une SARL, sauf qu'aux États-Unis ça s'appelle une LLC. C'est une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming. »</i><span>Beaucoup de gens ne connaissent pas le mot « LLC » et ont peur que ce ne soit pas sérieux : avec la comparaison à la SARL, ils comprennent tout de suite. LLC = Limited Liability Company = société à responsabilité limitée.</span></div>
<div class="anon-say"><b>🔒 ARGUMENT FORT : LA LLC ANONYME</b><i>« Et en plus, au Wyoming, votre société est anonyme : votre nom n'apparaît pas dans le registre public. C'est l'adresse de votre agent enregistré qui figure à la place de la vôtre. Vos concurrents, vos clients ou les curieux ne voient pas qui est derrière la société. »</i><span>Si on vous pose la question : anonyme vis-à-vis du public. L'IRS (le fisc américain), la banque et Stripe connaissent l'identité du client, comme la loi l'exige.</span></div>
<div class="say"><b>🇨🇭 La confiance suisse :</b> « LLC Facile est fondée et dirigée par des entrepreneurs suisses installés au Maroc. Vous avez l'expérience, la qualité de travail et la droiture suisses : des prix clairs, un vrai suivi, et on ne vous promet rien qu'on ne peut pas tenir. »</div>
<p><b>4. Donner le prix</b></p><div class="say">Notre formule recommandée, c'est Ultimate Launch à {dh(p["ultimate_launch"][1])} (environ {p["ultimate_launch"][0]} €) : la création de la société, le numéro fiscal américain EIN, l'accompagnement pour le compte bancaire, Stripe et PayPal, et en plus votre boutique en ligne ou Shopify prête à vendre. Si vous n'avez pas besoin de boutique, la formule Ultimate est à {dh(p["ultimate"][1])}. Et la formule Premium à {dh(p["premium"][1])} ajoute la comptabilité de la première année : au lieu de 15 080 DH si on prend tout séparément, le client économise 4 230 DH. Ultimate Launch et Premium peuvent se payer en 2 fois.</div>
{compta_block()}
{boutique_block("mad")}
<p><b>5. Conclure</b></p><div class="say">Si ça vous convient, je vous ouvre le dossier maintenant, ça prend deux minutes. Vous recevez ensuite un lien sur WhatsApp et par e-mail pour vérifier vos informations, ajouter votre passeport et payer en ligne.</div>
<p><b>6. Si la personne hésite</b></p><div class="say">Pas de souci. Je vous envoie la brochure et le lien du site sur WhatsApp, et je vous rappelle quand vous voulez : quel jour vous arrange ?</div>

<h2 style="font-size:15pt;margin:5mm 0 3mm">Les avantages à mettre en avant</h2>
<div class="two">
<div class="card"><h3>Encaisser le monde entier</h3><ul class="g"><li>Stripe, PayPal et Payoneer au nom de la société américaine</li><li>Paiement par carte de clients en France, en Europe, au Golfe, aux États-Unis</li><li>2 ou 3 comptes bancaires américains au choix (Mercury, Wise, Airwallex), en dollars</li><li>Numéro de téléphone américain inclus</li></ul></div>
<div class="card"><h3>Anonyme, simple, crédible</h3><ul class="g"><li><b>LLC anonyme</b> : le nom du propriétaire n'est pas dans le registre public</li><li>Pas d'impôt d'État au Wyoming, frais annuels faibles</li><li>100 % en ligne et en français, interlocuteur sur WhatsApp</li></ul></div></div>

<h2 style="font-size:15pt;margin:4mm 0 2mm">Questions fréquentes au Maroc</h2>
<div class="qa"><b>« C'est quoi une LLC ? C'est légal ? »</b>Une LLC, c'est la SARL américaine : c'est exactement comme une SARL, ça s'appelle juste LLC aux États-Unis. Oui, c'est une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming, avec un numéro fiscal (EIN) de l'IRS. Pour les impôts et le change dans son pays, le client se renseigne auprès d'un comptable : on peut le mettre en relation.</div>
{COMPTA_QA}
{boutique_qa("mad")}
<div class="qa"><b>« Mon nom sera-t-il public ? »</b>Non : au Wyoming, la LLC est anonyme vis-à-vis du public. Le nom du propriétaire n'apparaît pas dans le registre, c'est l'agent enregistré qui figure. Depuis août 2026, il n'y a pas non plus de déclaration des bénéficiaires (BOI) à faire. En revanche, le fisc américain, la banque et Stripe connaissent son identité.</div>
<div class="qa"><b>« Il faut payer une domiciliation ? »</b>Non : la société est <b>domiciliée au Wyoming pendant 12 mois, c'est inclus</b> dans toutes les formules. L'adresse de l'agent enregistré est l'adresse légale de la LLC et reçoit le courrier officiel. Au Maroc, la domiciliation se paie à part : ici, rien à payer en plus. Ensuite, elle est renouvelée avec la maintenance annuelle (et la 2e année est incluse dans Premium).</div>@@NMQA@@
<div class="qa"><b>« C'est légal pour un Marocain ? »</b>Oui, créer une LLC aux États-Unis est ouvert à tous. Pour un Marocain qui vit au Maroc, les règles de l'Office des Changes s'appliquent (déclaration, rapatriement des revenus) : LLC Facile propose un rendez-vous avec un comptable habilité au Maroc ({dh(COMPTA["rdv"][1])} l'heure). Pour un MRE, la question se pose selon son pays de résidence.</div>
<div class="qa"><b>« Stripe va vraiment marcher ? »</b>Le compte Stripe est au nom de la société américaine, avec son EIN et son compte bancaire américain. On accompagne toute la demande, mais l'ouverture reste décidée par Stripe : ne jamais dire « garanti ».</div>
<div class="qa"><b>« Comment je récupère mon argent au Maroc ? »</b>Par virement depuis le compte américain de la LLC, avec une justification. Les règles exactes dépendent de l'Office des Changes : « notre comptable au Maroc vous explique la bonne façon de faire ».</div>
<div class="qa"><b>« Et les impôts ? »</b>Pas d'impôt d'État sur les sociétés au Wyoming, mais les impôts dépendent du pays où la personne vit. Ne promettez jamais « 0 impôt » : « un comptable habilité vous expliquera votre situation ».</div>
<div class="qa"><b>« Comment je paie LLC Facile ? »</b>En ligne, par carte bancaire, avec le lien sécurisé. La carte doit permettre les paiements à l'étranger (carte internationale ou dotation e-commerce). Sinon, notez-le dans « Note pour l'équipe » : LLC Facile voit avec lui.</div>
<div class="qa"><b>« Je dois aller aux États-Unis ? »</b>Non, tout se fait en ligne avec un passeport valide.</div>
<div class="qa"><b>« Il y a des frais chaque année ? »</b>Oui, dès la 2e année : {dh(RENEW[1])} par an (domiciliation et agent enregistré, rapport annuel, déclarations fédérales américaines).</div>

<div class="two" style="margin-top:4mm">
<div class="ok"><b>À dire</b><ul class="g" style="margin-top:2mm"><li>« Une LLC, c'est comme une SARL, ça s'appelle juste LLC aux États-Unis »</li><li>« Votre LLC est anonyme : votre nom n'est pas dans le registre public »</li><li>« On accompagne la demande Stripe et PayPal »</li><li>« Un comptable habilité au Maroc peut vous conseiller »</li></ul></div>
<div class="no"><b>À ne jamais dire</b><ul class="g" style="margin-top:2mm"><li>« 0 impôt », « pas besoin de déclarer », « le fisc ne saura rien »</li><li>« Stripe, PayPal ou la banque sont garantis »</li><li>« Vous n'avez rien à déclarer au Maroc »</li></ul></div></div>
<p class="note" style="margin-top:3mm">LLC Facile est un service d'accompagnement administratif, pas un cabinet comptable ni juridique. Contact : WhatsApp {SOC["wa"]} · {SOC["mail"]}</p>'''
    return page(body, "Script d'appel Maroc LLC Facile")


def europe_html():
    p = {k: PRICES[k] for k in PRICES}
    body = head("Script d'appel<br>France et Europe", "Pour les apporteurs d'affaires · <b>France, Belgique, Suisse et francophones d'Europe</b>", kick="LLC Facile · Document interne apporteurs") + f'''
<div class="pre"><b>Le message à faire passer :</b> une LLC, c'est une SARL américaine (même chose qu'une SARL, ça s'appelle juste LLC aux États-Unis). une LLC au Wyoming, c'est une société américaine simple et peu coûteuse, créée 100 % en ligne et en français, pour vendre aux États-Unis et dans le monde avec Stripe US, PayPal et un compte bancaire américain. Et elle est <b>anonyme</b> : le nom du propriétaire n'apparaît pas dans le registre public.</div>

<h2 style="font-size:15pt;margin:2mm 0 2mm">Qui appeler en priorité</h2>
<ul class="g"><li><b>Entrepreneurs du web</b> : SaaS, applications, formations en ligne, créateurs de contenu.</li>
<li><b>E-commerce et vendeurs Amazon</b> qui visent le marché américain.</li>
<li><b>Freelances et agences</b> qui travaillent avec des clients américains ou internationaux.</li></ul>

<h2 style="font-size:15pt;margin:5mm 0 2mm">Le script</h2>
<p><b>1. Se présenter (10 secondes)</b></p><div class="say">Bonjour, je suis [prénom], je vous appelle de la part de LLC Facile. Vous avez deux minutes ?</div>
<p><b>2. Trouver le besoin</b></p><div class="say">Vous vendez en ligne ou vous avez des clients aux États-Unis ou à l'international ? Vous avez déjà pensé à avoir une structure américaine pour vendre là-bas ?</div>
<p class="note">Laissez parler. En France, on entend souvent : « je veux vendre aux États-Unis », « je veux un compte en dollars », « je veux une structure simple pour tester un projet ».</p>
<p><b>3. Présenter la solution</b></p><div class="say">LLC Facile vous crée une société américaine, une LLC au Wyoming (une LLC, c'est comme une SARL, ça s'appelle juste comme ça aux États-Unis), 100 % en ligne et en français, sans vous déplacer. Vous avez un compte bancaire américain, Stripe US et PayPal au nom de votre société, et vous accédez à tout l'écosystème américain. Les frais annuels sont faibles et la gestion est simple.</div>
<div class="sarl-say"><b>🏛️ À DIRE DÈS LE DÉBUT : UNE LLC, C'EST UNE SARL AMÉRICAINE</b><i>« Une LLC, c'est exactement comme une SARL, sauf qu'aux États-Unis ça s'appelle une LLC. C'est une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming. »</i><span>Beaucoup de gens ne connaissent pas le mot « LLC » et ont peur que ce ne soit pas sérieux : avec la comparaison à la SARL, ils comprennent tout de suite. LLC = Limited Liability Company = société à responsabilité limitée.</span></div>
<div class="anon-say"><b>🔒 ARGUMENT FORT : LA LLC ANONYME</b><i>« Et en plus, au Wyoming, votre société est anonyme : votre nom n'apparaît pas dans le registre public. C'est l'adresse de votre agent enregistré qui figure à la place de la vôtre. Vos concurrents, vos clients ou les curieux ne voient pas qui est derrière la société. »</i><span>Si on vous pose la question : anonyme vis-à-vis du public. L'IRS (le fisc américain), la banque et Stripe connaissent l'identité du client, comme la loi l'exige.</span></div>
<div class="say"><b>🇨🇭 La confiance suisse :</b> « LLC Facile est fondée et dirigée par des entrepreneurs suisses installés au Maroc. Vous avez l'expérience, la qualité de travail et la droiture suisses : des prix clairs, un vrai suivi, et on ne vous promet rien qu'on ne peut pas tenir. »</div>
<p><b>4. Donner le prix</b></p><div class="say">Notre formule recommandée, c'est Ultimate Launch à {p["ultimate_launch"][0]} € : la création de la société, le numéro fiscal américain EIN, l'accompagnement pour le compte bancaire, Stripe et PayPal, et en plus votre boutique en ligne ou Shopify prête à vendre. Si vous n'avez pas besoin de boutique, la formule Ultimate est à {p["ultimate"][0]} €. Et la formule Premium à {p["premium"][0]} € ajoute la comptabilité de la première année : au lieu de 1 389 € si on prend tout séparément, le client économise 390 €. Ultimate Launch et Premium peuvent se payer en 2 fois. En Suisse : {p["ultimate_launch"][2]} CHF pour Ultimate Launch.</div>
{compta_block()}
{boutique_block("eur")}
<p><b>5. Conclure</b></p><div class="say">Si ça vous convient, je vous ouvre le dossier maintenant, ça prend deux minutes. Vous recevez ensuite un lien par e-mail et sur WhatsApp pour vérifier vos informations, ajouter votre passeport et payer en ligne.</div>
<p><b>6. Si la personne hésite</b></p><div class="say">Je comprends. Je vous envoie la brochure et le lien du site, et je vous rappelle quand vous voulez : quel jour vous arrange ?</div>

<h2 style="font-size:15pt;margin:5mm 0 3mm">Les avantages à mettre en avant</h2>
<div class="two">
<div class="card"><h3>Accès au marché américain</h3><ul class="g"><li>Stripe US, PayPal et compte bancaire en dollars</li><li>Vendre sur Amazon US et les marketplaces</li><li>Une société américaine qui rassure clients et partenaires</li></ul></div>
<div class="card"><h3>Anonyme, simple, peu coûteuse</h3><ul class="g"><li><b>LLC anonyme</b> : le nom du propriétaire n'est pas dans le registre public</li><li>Pas d'impôt d'État au Wyoming, rapport annuel léger</li><li>100 % en ligne et en français, interlocuteur sur WhatsApp</li></ul></div></div>

<h2 style="font-size:15pt;margin:4mm 0 2mm">Questions fréquentes en France et en Europe</h2>
<div class="qa"><b>« C'est quoi une LLC ? C'est légal ? »</b>Une LLC, c'est la SARL américaine : c'est exactement comme une SARL, ça s'appelle juste LLC aux États-Unis. Oui, c'est une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming, avec un numéro fiscal (EIN) de l'IRS. Pour les impôts et le change dans son pays, le client se renseigne auprès d'un comptable : on peut le mettre en relation.</div>
{COMPTA_QA}
{boutique_qa()}
<div class="qa"><b>« Mon nom sera-t-il public ? »</b>Non : au Wyoming, la LLC est anonyme vis-à-vis du public. Le nom du propriétaire n'apparaît pas dans le registre, c'est l'agent enregistré qui figure. Depuis août 2026, il n'y a pas non plus de déclaration des bénéficiaires (BOI) à faire. En revanche, le fisc américain, la banque et Stripe connaissent son identité.</div>
<div class="qa"><b>« Il faut payer une domiciliation ? »</b>Non : la société est <b>domiciliée au Wyoming pendant 12 mois, c'est inclus</b> dans toutes les formules. L'adresse de l'agent enregistré est l'adresse légale de la LLC et reçoit le courrier officiel. Au Maroc, la domiciliation se paie à part : ici, rien à payer en plus. Ensuite, elle est renouvelée avec la maintenance annuelle (et la 2e année est incluse dans Premium).</div>@@NMQA@@
<div class="qa"><b>« C'est légal pour un Français, un Belge, un Suisse ? »</b>Oui, créer une LLC aux États-Unis est ouvert à tous. En revanche, la personne reste soumise aux règles fiscales de son pays de résidence (déclaration de la société, des revenus et du compte à l'étranger). LLC Facile propose un rendez-vous avec un comptable habilité ({COMPTA["rdv"][0]} € l'heure).</div>
<div class="qa"><b>« Et les impôts ? »</b>Pas d'impôt d'État sur les sociétés au Wyoming. Mais un résident français, belge ou suisse est en principe imposé dans son pays : ne promettez jamais « 0 impôt », dites « un comptable habilité vous expliquera votre situation ».</div>
<div class="qa"><b>« Pourquoi pas Delaware ? »</b>Le Wyoming est plus simple et moins cher à maintenir pour une petite société, et la LLC y est anonyme vis-à-vis du public.</div>
<div class="qa"><b>« Je dois aller aux États-Unis ? »</b>Non, tout se fait en ligne avec un passeport valide.</div>
<div class="qa"><b>« Il y a des frais chaque année ? »</b>Oui, dès la 2e année : {RENEW[0]} € par an (domiciliation et agent enregistré, rapport annuel, déclarations fédérales américaines). Comptabilité en option : {COMPTA["compta"][0]} € par an.</div>

<div class="two" style="margin-top:4mm">
<div class="ok"><b>À dire</b><ul class="g" style="margin-top:2mm"><li>« Une LLC, c'est comme une SARL, ça s'appelle juste LLC aux États-Unis »</li><li>« Votre LLC est anonyme : votre nom n'est pas dans le registre public »</li><li>« On accompagne la demande de banque, Stripe et PayPal »</li><li>« Un comptable habilité peut vous expliquer vos impôts »</li></ul></div>
<div class="no"><b>À ne jamais dire</b><ul class="g" style="margin-top:2mm"><li>« 0 impôt », « le fisc ne saura rien », « pas besoin de déclarer en France »</li><li>« Stripe, PayPal ou la banque sont garantis »</li><li>« C'est une optimisation fiscale »</li></ul></div></div>
<p class="note" style="margin-top:3mm">LLC Facile est un service d'accompagnement administratif, pas un cabinet comptable ni juridique. Contact : WhatsApp France / Europe +33 7 80 80 31 30 · {SOC["mail"]}</p>'''
    return page(body, "Script d'appel France et Europe LLC Facile")



def offres_html(maroc=True):
    """Script d'appel « Offres du moment » (9 déc. 2026, demandé par Angélica) : Nouveau-Mexique 299 € jusqu'au 31/12/2026
    + application « Ma compta » offerte 1 an jusqu'au 9 mars 2027 (COMPTA_UNTIL de tools/build.py). Maroc (dirhams, phrases en darija) ou France / Europe (euros)."""
    P = PRICES
    px = (lambda k: f"{dh(P[k][1])} (environ {P[k][0]} €)") if maroc else (lambda k: f"{P[k][0]} €")
    nm = f"{dh(PROMO_NM[1])} (environ {PROMO_NM[0]} €)" if maroc else f"{PROMO_NM[0]} €"
    nm_old = dh(P["ultimate"][1]) if maroc else f"{P['ultimate'][0]} €"
    sp = _split_txt("mad" if maroc else "eur")
    renew = dh(RENEW[1]) if maroc else f"{RENEW[0]} €"
    zone = "Maroc" if maroc else "France / Europe"
    villes = "Casablanca, Rabat, Marrakech, Tanger, Agadir et tout le Maroc" if maroc else "France, Belgique, Suisse, Luxembourg et toute l'Europe francophone"
    besoin = ("Au Maroc, la réponse est souvent : « Stripe n'accepte pas le Maroc », « je passe par un ami en France », « mes clients ne peuvent pas payer par carte ». C'est exactement le problème qu'on règle."
              if maroc else "En France, on entend souvent : « je vends surtout à l'international », « je veux une structure simple pour mon activité en ligne », « Stripe et PayPal me compliquent la vie ». Écoutez, puis présentez la LLC comme un outil pour vendre en ligne et à l'international, jamais comme un moyen d'éviter l'impôt.")
    darija = ""
    if maroc:
        darija = """<div class="say" dir="rtl" style="text-align:right"><b>بالدارجة :</b> « دابا عندنا جوج عروض مزيانين : حتى لـ 31 دجنبر، LLC فنيو مكسيكو بـ 3 290 درهم عوض 5 390، وكلشي داخل. وزيد على هادشي، أي واحد تسجل قبل 9 مارس كياخد فابور لمدة عام التطبيق ديالنا « Ma compta » باش يتبع المبيعات والمصاريف والفواتير، والمحاسب ديالو كياخد الملف كامل بكليك وحدة. »</div>"""
    wa = ("Bonjour [prénom], c'est [votre prénom] de LLC Facile, merci pour notre échange 🙏<br>Comme promis :<br>🔥 Jusqu'au 31 décembre : votre LLC au Nouveau-Mexique à " + nm + " au lieu de " + nm_old
          + ", tout compris (numéro américain, EIN, comptes bancaires US, Stripe, PayPal, 6 mois de suivi).<br>🎁 Jusqu'au 9 mars 2027 : l'application « Ma compta » offerte pendant 1 an avec toutes les formules.<br>"
          + "La brochure : llcfacile.com/documents/ma-compta-llc-facile.pdf<br>Pour commander : llcfacile.com/commander?code=VOTRECODE<br>Je reste disponible pour toute question.")
    wa_ar = ""
    if maroc:
        wa_ar = """<div class="say" dir="rtl" style="text-align:right">السلام [الاسم]، معاك [سميتك] من LLC Facile، شكرا على المكالمة 🙏<br>بحال ما قلت ليك :<br>🔥 حتى لـ 31 دجنبر : LLC ديالك فنيو مكسيكو بـ 3 290 درهم عوض 5 390، كلشي داخل.<br>🎁 حتى لـ 9 مارس 2027 : التطبيق « Ma compta » فابور لمدة عام مع جميع العروض.<br>باش تسجل : llcfacile.com/ar/commander?code=VOTRECODE<br>إلى عندك شي سؤال، أنا هنا.</div>"""
    body = head(f"Script d'appel<br>Offres du moment · {zone}", f"Décembre 2026 à mars 2027 · <b>{villes}</b>", kick="LLC Facile · Document interne apporteurs") + f"""
<div class="pre"><b>Pourquoi appeler maintenant :</b> deux offres limitées dans le temps donnent une vraie raison de se décider vite. <b>1.</b> Jusqu'au <b>31 décembre 2026</b>, la LLC au Nouveau-Mexique à <b>{nm}</b> au lieu de {nm_old}. <b>2.</b> Jusqu'au <b>9 mars 2027</b>, l'application <b>« Ma compta »</b> est offerte pendant 1 an avec <b>toutes les formules</b>. Utilisez ces dates : c'est le meilleur argument pour conclure pendant l'appel.</div>

<h2 style="font-size:15pt;margin:4mm 0 2mm">Les offres en un coup d'œil</h2>
<div class="two">
<div class="card"><h3>🔥 Ultimate Nouveau-Mexique · {nm}</h3><ul class="g"><li>Au lieu de {nm_old}, <b>jusqu'au 31 décembre 2026</b></li><li>LLC anonyme au Nouveau-Mexique, frais d'État inclus</li><li>Numéro de téléphone américain, EIN</li><li>Domiciliation aux États-Unis 12 mois</li><li>2 ou 3 comptes bancaires pro US au choix (Mercury, Wise, Airwallex)</li><li>Stripe, PayPal, Payoneer · 6 mois de suivi</li><li>Aucun rapport annuel à déposer auprès de l'État</li></ul></div>
<div class="card"><h3>🎁 Application « Ma compta » offerte 1 an</h3><ul class="g"><li>Avec <b>toutes les formules</b>, pour toute souscription <b>jusqu'au 9 mars 2027</b></li><li>Ventes, dépenses et résultat de la LLC en un coup d'œil</li><li>Factures en photo ou en PDF, classées automatiquement</li><li>Dossier complet pour le comptable (Excel + factures) en un clic</li><li>Sur ordinateur et téléphone, réservée aux clients LLC Facile</li></ul></div></div>
<div class="two" style="margin-top:3mm">
<div class="card"><h3>Nos formules habituelles (Wyoming)</h3><ul class="g"><li><b>Ultimate</b> : {px("ultimate")}</li><li><b>Ultimate Launch</b> (recommandée, avec boutique en ligne) : {px("ultimate_launch")} · en 2 fois : {sp["ultimate_launch"]}</li><li><b>Premium</b> (+ comptabilité de la 1re année) : {px("premium")} · en 2 fois : {sp["premium"]}</li><li>🎁 « Ma compta » offerte 1 an avec chacune</li></ul></div>
<div class="card"><h3>Quelle offre pour qui ?</h3><ul class="g"><li><b>Petit budget, veut juste encaisser</b> (Stripe, PayPal) : Nouveau-Mexique</li><li><b>Vend en ligne ou veut se lancer</b> : Ultimate Launch</li><li><b>Veut être tranquille côté comptabilité</b> : Premium</li><li><b>Préfère le Wyoming</b> : Ultimate classique</li></ul></div></div>

<h2 style="font-size:15pt;margin:5mm 0 2mm">Le script</h2>
<p><b>1. Se présenter (10 secondes)</b></p><div class="say">Bonjour, je suis [prénom], de LLC Facile. Je vous appelle parce qu'on a deux offres de fin d'année pour les entrepreneurs qui vendent en ligne ou à l'étranger. Vous avez deux minutes ?</div>
<p><b>2. Trouver le besoin</b></p><div class="say">Vous vendez en ligne ou vous avez des clients à l'étranger ? Aujourd'hui, comment vos clients vous paient ? Vous avez déjà essayé Stripe ou PayPal ?</div>
<p class="note">{besoin}</p>
<p><b>3. Présenter la LLC</b></p><div class="say">LLC Facile vous crée une société américaine, une LLC : c'est comme une SARL, ça s'appelle juste LLC aux États-Unis. Tout se fait en ligne et en français. Au nom de la société, vous avez un numéro américain, des comptes bancaires américains, et vous demandez Stripe et PayPal pour encaisser vos clients du monde entier. Et votre LLC est anonyme : votre nom n'apparaît pas dans le registre public.</div>
<p><b>4. L'offre de fin d'année</b></p><div class="say">Et c'est le bon moment : jusqu'au 31 décembre, on crée votre LLC au Nouveau-Mexique à {nm} au lieu de {nm_old}, tout compris. Le Nouveau-Mexique, c'est l'autre grand État des LLC anonymes, et il n'y a même pas de rapport annuel à déposer. Vous gardez tout l'accompagnement : le numéro américain, l'EIN, les comptes bancaires, Stripe, et 6 mois de suivi après la création.</div>
<p><b>5. Le cadeau « Ma compta »</b></p><div class="say">Et en plus, si vous vous inscrivez avant le 9 mars, vous recevez gratuitement pendant un an notre application « Ma compta ». Vous notez vos ventes et vos dépenses, vous prenez vos factures en photo avec le téléphone, et en fin d'année votre comptable reçoit tout le dossier en un clic. Plus de papiers perdus, et votre déclaration annuelle américaine est beaucoup plus simple à préparer.</div>
{darija}
<p><b>6. Si la personne vend en ligne</b></p><div class="say">Vous vendez des produits ou des formations ? Alors je vous conseille plutôt Ultimate Launch à {px("ultimate_launch")} : en plus de la société, on vous crée votre boutique en ligne ou Shopify, avec le paiement par carte déjà branché. Et vous pouvez payer en 2 fois : {sp["ultimate_launch"]}. L'application « Ma compta » est offerte aussi.</div>
<p><b>7. Conclure</b></p><div class="say">Le prix de fin d'année s'arrête le 31 décembre. Si ça vous convient, je vous envoie le lien maintenant sur WhatsApp : vous remplissez vos informations, vous ajoutez votre passeport et vous payez par carte en ligne. Ça prend cinq minutes.</div>
<p class="note"><b>Offre Nouveau-Mexique :</b> elle ne s'inscrit pas depuis votre espace. Envoyez au client le lien <b>llcfacile.com/commander?formule=ultimate_nm&amp;code=VOTRECODE</b> (votre code est ajouté automatiquement). Pour les autres formules, inscrivez le client depuis votre espace comme d'habitude, ou envoyez <b>llcfacile.com/commander?code=VOTRECODE</b>.</p>
<p><b>8. Si la personne hésite</b></p><div class="say">Pas de souci. Je vous envoie la brochure de l'application et le lien du site sur WhatsApp. Le prix du Nouveau-Mexique s'arrête le 31 décembre : je vous rappelle quel jour ?</div>

<h2 style="font-size:15pt;margin:5mm 0 2mm">Le message WhatsApp à envoyer après l'appel</h2>
<div class="say">{wa}</div>
{wa_ar}

<h2 style="font-size:15pt;margin:5mm 0 2mm">Questions fréquentes sur ces offres</h2>
<div class="qa"><b>« Pourquoi le Nouveau-Mexique et pas le Wyoming ? »</b>Ce sont les deux grands États des LLC anonymes. Le Nouveau-Mexique ne demande pas de rapport annuel. Le contenu de l'offre est le même que l'Ultimate. Si le client préfère le Wyoming, l'Ultimate classique reste disponible à {px("ultimate")}.</div>
<div class="qa"><b>« Jusqu'à quand ? »</b>Nouveau-Mexique : jusqu'au 31 décembre 2026 inclus, formule Ultimate uniquement. Après, le site ne la propose plus. Application « Ma compta » offerte : pour toute souscription jusqu'au 9 mars 2027 inclus.</div>
<div class="qa"><b>« Je peux payer l'offre Nouveau-Mexique en 2 fois ? »</b>Non : le paiement en 2 fois existe seulement pour Ultimate Launch ({sp["ultimate_launch"]}) et Premium ({sp["premium"]}).</div>
<div class="qa"><b>« L'application est payante après ? »</b>Elle est offerte la première année. Ensuite, le client choisit de la renouveler ou non ; LLC Facile lui donnera le tarif à ce moment-là. Dans tous les cas, ses données restent consultables et téléchargeables.</div>
<div class="qa"><b>« L'application remplace le comptable ? »</b>Non. C'est un outil de suivi : elle prépare tout pour le comptable (tableau Excel + factures), qui fait les déclarations. Le résultat affiché est indicatif.</div>
<div class="qa"><b>« Comment j'ai accès à l'application ? »</b>Après le paiement, LLC Facile envoie au client son code d'accès personnel sur WhatsApp. Il l'ouvre sur llcfacile.com/compta, et peut l'installer sur son ordinateur ou son téléphone.</div>
<div class="qa"><b>« Il y a des frais chaque année ? »</b>Oui, dès la 2e année : {renew} par an (agent enregistré, domiciliation, déclarations fédérales américaines).</div>

<div class="two" style="margin-top:4mm">
<div class="ok"><b>À dire</b><ul class="g" style="margin-top:2mm"><li>« Prix de fin d'année, jusqu'au 31 décembre »</li><li>« Application offerte pendant 1 an, jusqu'au 9 mars »</li><li>« Elle prépare tout pour votre comptable »</li><li>« Une LLC, c'est comme une SARL, ça s'appelle juste LLC aux États-Unis »</li></ul></div>
<div class="no"><b>À ne jamais dire</b><ul class="g" style="margin-top:2mm"><li>« L'application est gratuite à vie » ou « elle remplace le comptable »</li><li>« 0 impôt », « le fisc ne saura rien »</li><li>« Stripe, PayPal ou la banque sont garantis »</li><li>Inventer une autre remise ou une autre date</li></ul></div></div>
<p class="note" style="margin-top:3mm">Brochure à envoyer : « Application Ma compta offerte 1 an » (espace apporteur → Documents → À donner aux clients). Contact LLC Facile : WhatsApp {SOC["wa"]} · {SOC["mail"]}</p>"""
    return page(body, f"Script offres du moment {zone} LLC Facile")



# ---------------------------------------------------------------- main
def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__); sys.exit(1)
    doc = args[0]
    sortie = None
    if "--sortie" in args:
        sortie = args[args.index("--sortie") + 1]
    if doc == "type":
        asyncio.run(rendre([(contrat_html(None), os.path.join(ROOT, "admin/documents/Contrat-type-apporteur-affaires.pdf"), True)])); return
    if doc == "offres-maroc":
        asyncio.run(rendre([(offres_html(True), os.path.join(ROOT, "admin/documents/Script-offres-du-moment-Maroc.pdf"), False)])); return
    if doc == "offres-europe":
        asyncio.run(rendre([(offres_html(False), os.path.join(ROOT, "admin/documents/Script-offres-du-moment-France-Europe.pdf"), False)])); return
    if doc == "maroc":
        asyncio.run(rendre([(maroc_html(), os.path.join(ROOT, "admin/documents/Script-appel-Maroc.pdf"), False)])); return
    if doc == "europe":
        asyncio.run(rendre([(europe_html(), os.path.join(ROOT, "admin/documents/Script-appel-France-Europe.pdf"), False)])); return
    if doc == "tunisie":
        asyncio.run(rendre([(tunisie_html(), os.path.join(ROOT, "admin/documents/Script-appel-Tunisie.pdf"), False)])); return
    if doc == "dossier":
        asyncio.run(rendre([(dossier_html(), os.path.join(ROOT, "documents/dossier-apporteur-affaires-llc-facile.pdf"), False)])); return
    if doc == "dossier-europe":
        asyncio.run(rendre([(dossier_html(True), os.path.join(ROOT, "admin/documents/Dossier-apporteur-Europe-LLC-Facile.pdf"), False)])); return
    if len(args) < 2:
        print("Il manque la fiche JSON de l'apporteur."); sys.exit(1)
    f = json.load(open(args[1], encoding="utf-8"))
    nomdos = slug(f"{f.get('ref_contrat') or f['code']}-{f['prenom']}-{f['nom']}")
    out = sortie or os.path.join(ROOT, "sortie", "apporteurs", nomdos)
    base = slug(f"{f['prenom']}-{f['nom']}")
    jobs = {
        "contrat": lambda: (contrat_html(f), os.path.join(out, f"Contrat-apporteur-{nomdos}.pdf"), True),
        "kit": lambda: (kit_html(f), os.path.join(out, f"Kit-demarrage-{base}.pdf"), False),
        "releve": lambda: (releve_html(f), os.path.join(out, f"Releve-commissions-{base}-{f['releve']['date_versement']}.pdf"), False),
        "note": lambda: (note_html(f), os.path.join(out, f"Note-commission-{base}-{f['releve']['date_versement']}.pdf"), False),
        "avenant": lambda: (avenant_html(f), os.path.join(out, f"Avenant-{f['avenant'].get('numero', 1)}-{nomdos}.pdf"), True),
        "fin": lambda: (fin_html(f), os.path.join(out, f"Fin-de-contrat-{nomdos}.pdf"), False),
        "attestation": lambda: (attestation_html(f), os.path.join(out, f"Attestation-commissions-{base}.pdf"), False),
    }
    todo = ["contrat", "kit"] if doc == "tout" else [doc]
    for t in todo:
        if t not in jobs:
            print("Document inconnu :", t); sys.exit(1)
    asyncio.run(rendre([jobs[t]() for t in todo]))


if __name__ == "__main__":
    main()
