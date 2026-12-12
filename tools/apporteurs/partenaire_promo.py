"""Contrat de partenariat de promotion (influence / réseaux sociaux) – LLC Facile.

12 déc. 2026, demandé par Sandra pour Katia (KATIA-JWJY) : la partenaire met en avant LLC Facile
sur ses réseaux (YouTube, Facebook, VK…, vidéos, lives) et touche 50 % du bénéfice (barème apporteur)
sur les contrats payés par les clients venus avec son code ; elle obtient sa propre LLC Premium
au Nouveau-Mexique au prix de 399 €.

Usage : python3 tools/apporteurs/partenaire_promo.py fiche.json
Fiche : mêmes champs que les apporteurs (prenom, nom, code, date_debut, date_signature, signe_societe,
date_naissance, lieu_naissance, cin, adresse, ville, telephone, email, commissions) + "reseaux" (texte)
+ "llc_prix" (prix de sa LLC, ex. 399).
"""
import asyncio
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import generer as G  # noqa: E402

e, v, fdate, dh, SOC = G.e, G.v, G.fdate, G.dh, G.SOC
NOMS = {"ultimate": "Ultimate", "ultimate_launch": "Ultimate Launch", "premium": "Premium",
        "ultimate_nm": "Ultimate Nouveau-Mexique", "launch_nm": "Ultimate Launch Nouveau-Mexique", "premium_nm": "Premium Nouveau-Mexique"}
PRIX = {"ultimate": (499, 5390), "ultimate_launch": (699, 7590), "premium": (999, 10850),
        "ultimate_nm": (399, 4310), "launch_nm": (549, 5930), "premium_nm": (799, 8630)}


def contrat(f):
    nom = f"{f['prenom']} {f['nom']}"
    debut = fdate(f["date_debut"])
    reseaux = e(f.get("reseaux") or "YouTube, Facebook, VK, Instagram, TikTok et tout autre réseau")
    prix = f.get("llc_prix", 399)
    b = {**G.BAREME_DEFAUT, "launch_nm": 2050, "premium_nm": 3050, **f.get("commissions", {})}
    naiss = fdate(f["date_naissance"]) + (f" à {e(f['lieu_naissance'])}" if f.get("lieu_naissance") else "")
    part = f'''<h3>La Partenaire</h3>
<p><b>{e((f.get("civilite") or "") + " " + nom).strip()}</b></p>
<p>Née le {naiss}</p>
<p>{v(f, "cin")}</p>
<p>Demeurant {v(f, "adresse")}{", " + e(f["ville"]) if f.get("ville") else ""}</p>
<p>Tél. {v(f, "telephone")} · {v(f, "email")}</p>
<p>Statut : {v(f, "statut_juridique", "personne physique")}</p>
<p class="muted">Code partenaire : <b class="mono" style="color:#0B0F14">{v(f, "code")}</b></p>
<p class="muted">Ci-après « la Partenaire »</p>'''
    A = []

    def art(n, t, body):
        A.append(f'<div class="art"><h2><small>ARTICLE {n}</small>{t}</h2>{body}</div>')

    art(1, "Objet", f"<p>Le présent contrat définit les conditions dans lesquelles la Partenaire fait connaître auprès de son public l'offre <b>LLC Facile</b> de la Société (accompagnement à la création de sociétés LLC aux États-Unis), notamment sur ses réseaux sociaux ({reseaux}), dans ses vidéos, ses lives et ses publications, et la rémunération qu'elle perçoit sur les contrats payés par les clients qu'elle apporte.</p>")
    art(2, "Statut d'indépendante", "<p>La Partenaire exerce sa mission en toute indépendance. Elle choisit librement ses contenus, son rythme de publication et ses moyens, dans le respect du présent contrat.</p><p>Le présent contrat ne crée aucun lien de subordination et ne constitue en aucun cas un contrat de travail. La Partenaire n'est ni salariée, ni mandataire, ni agent commercial de la Société. Elle est seule responsable de ses obligations fiscales, sociales et administratives liées aux sommes perçues.</p>")
    art(3, "Mission de la Partenaire", f"""<p>La Partenaire s'engage à :</p><ul class="g">
<li>présenter régulièrement l'offre LLC Facile à son public : vidéos, lives, publications, stories, groupes et messages, sur {reseaux} ;</li>
<li>mettre en avant son <b>lien personnel</b> et son <b>code partenaire</b>, pour que les clients qu'elle apporte lui soient rattachés ;</li>
<li>présenter les services de la Société de façon loyale, exacte et conforme aux informations et supports fournis par la Société ;</li>
<li>indiquer clairement à son public qu'il s'agit d'un partenariat commercial (par exemple « collaboration commerciale » ou « publicité »), comme le demandent les règles applicables dans son pays et celles des plateformes ;</li>
<li>orienter vers la Société toute personne intéressée ou toute question précise (WhatsApp, site llcfacile.com, formulaire de commande).</li></ul>""")
    art(4, "Engagements de la Société", """<p>La Société s'engage à :</p><ul class="g">
<li>fournir à la Partenaire les informations, tarifs, visuels, textes et supports nécessaires, et à répondre à ses questions ;</li>
<li>participer, si les Parties le souhaitent, à des lives ou vidéos communs pour répondre aux questions du public ;</li>
<li>lui ouvrir un espace personnel lui permettant de suivre les clients qui ont commandé avec son code et ses commissions ;</li>
<li>traiter les personnes intéressées et assurer seule l'exécution des prestations vendues ;</li>
<li>la tenir informée des contrats conclus grâce à elle et du détail de ses commissions.</li></ul>""")
    art(5, "Code partenaire et accès personnel", "<p>La Société attribue à la Partenaire un <b>code partenaire</b> et un <b>lien personnel</b> de commande, qui permettent de lui rattacher les clients qui commandent avec ce code ou ce lien, ainsi qu'un <b>mot de passe</b> donnant accès à son espace personnel (llcfacile.com/espace-apporteur).</p><p>Le mot de passe est strictement personnel et confidentiel : la Partenaire ne le communique à personne et prévient sans délai la Société en cas de perte ou d'usage suspect. L'accès est désactivé à la fin du contrat.</p>")
    art(6, "Limites de la mission", "<p>La Partenaire n'a aucun pouvoir de représenter la Société ni de conclure un contrat en son nom. Elle n'encaisse <b>aucune somme</b> : le client paie uniquement sur la page de paiement sécurisée de la Société. Elle ne modifie pas les tarifs ni les conditions de vente.</p><p>Elle s'interdit toute promesse ou affirmation non validée par la Société, notamment en matière fiscale, juridique ou bancaire (absence d'impôt, ouverture garantie d'un compte bancaire, de Stripe ou de PayPal, obtention garantie d'un ITIN, gains attendus). Toute présentation trompeuse engage sa seule responsabilité et peut entraîner la résiliation immédiate du contrat.</p>")
    art(7, "Commission", """<div class="big"><b>50 %</b><span>du bénéfice net réalisé par la Société sur chaque contrat conclu et payé par un client apporté par la Partenaire.</span></div>
<p>Le bénéfice net s'entend du prix hors taxes effectivement payé par le client, diminué des frais directement liés à la prestation (frais d'enregistrement de la société aux États-Unis, agent enregistré, numéro américain, frais administratifs et bancaires, frais de paiement en ligne). Pour simplifier, la commission est fixée <b>forfaitairement par formule</b> dans le barème de l'Annexe 1 ; elle baisse de 10 % quand le client paie une formule en une seule fois avec la remise de 10 %. Ce barème peut être révisé par avenant si les prix ou les frais changent.</p>
<p>Un client est réputé apporté lorsqu'il a commandé avec le code ou le lien personnel de la Partenaire, et que le contrat est payé dans les 3 (trois) mois suivant sa commande.</p>
<p>Aucune commission n'est due si le client ne paie pas, se rétracte, annule sa commande ou est remboursé. Une commission déjà versée sur un contrat ensuite remboursé est déduite des commissions suivantes.</p>""")
    art(8, "Modalités de paiement", f"""<p>La commission n'est due qu'après encaissement effectif et complet du paiement du client par la Société.</p>
<p>Les commissions sont versées <b>tous les 15 jours</b>, à compter de la date de début du contrat ({debut}), selon le calendrier de l'Annexe 1. Chaque commission est versée à la première date de versement qui tombe au moins <b>14 jours après le paiement du client</b> (délai de rétractation du client). Chaque versement est accompagné d'un relevé détaillé, également consultable dans l'espace personnel.</p>
<p>Le paiement est effectué par virement bancaire ou par tout autre moyen convenu entre les Parties. La Partenaire remet, le cas échéant, une facture ou une note de commission correspondant aux sommes perçues.</p>""")
    art(9, "Sa propre LLC au tarif partenaire", f"""<p>Pour lui permettre de présenter le service en connaissance de cause, la Société crée pour la Partenaire une LLC avec la formule la plus complète, la <b>Premium au Nouveau-Mexique</b>, au prix préférentiel de <b>{prix} €</b> au lieu de 799 € (prix de l'offre de fin d'année ; la Premium au Wyoming est à 999 €).</p>
<p>Elle comprend : la création de la LLC (frais d'État inclus), la domiciliation et l'agent enregistré pendant 2 ans, le numéro de téléphone américain, l'EIN, l'ouverture de 2 ou 3 comptes bancaires pro US au choix (soumise à l'acceptation de chaque banque), Stripe et PayPal, la boutique en ligne ou Shopify, la comptabilité et la déclaration fédérale de la 1re année, l'application Ma compta pendant 1 an et 6 mois d'accompagnement.</p>
<p>Ce tarif est personnel, réservé à la Partenaire et non cessible. Il est payé par le lien de paiement sécurisé de la Société. La maintenance des années suivantes reste à sa charge, au tarif en vigueur. Aucune commission n'est due sur sa propre LLC.</p>""")
    art(10, "Frais", "<p>Sauf accord écrit préalable de la Société, la Partenaire conserve à sa charge les frais engagés pour sa mission (matériel, internet, publicités payantes lancées à son initiative). Aucun remboursement ni rémunération fixe n'est dû en dehors de la commission prévue à l'article 7 et de l'avantage prévu à l'article 9.</p>")
    art(11, "Image, contenus et données personnelles", """<p>La Société autorise la Partenaire à utiliser le nom, le logo et les visuels LLC Facile uniquement pour la promotion prévue au présent contrat. La Partenaire autorise la Société à partager ses contenus consacrés à LLC Facile (republication, mention de son nom de partenaire), pendant la durée du contrat.</p>
<p>Les tarifs, les méthodes de travail et les informations transmises par la Société sont confidentiels. Chaque Partie respecte les règles de protection des données personnelles (RGPD en Europe, loi n° 09-08 au Maroc) : la Partenaire ne transmet les coordonnées d'une personne qu'avec son accord.</p>""")
    art(12, "Non-sollicitation et absence d'exclusivité", "<p>Le présent contrat n'est pas exclusif. La Partenaire peut exercer d'autres activités. Pendant la durée du contrat et 12 (douze) mois après sa fin, elle s'interdit de détourner les clients et prospects de la Société au profit d'un service concurrent.</p>")
    art(13, "Durée et résiliation", "<p>Le présent contrat prend effet à sa date de début, pour une durée indéterminée. Chaque Partie peut y mettre fin à tout moment, par écrit (y compris par e-mail ou WhatsApp), avec un préavis de 15 (quinze) jours.</p><p>En cas de manquement grave, notamment aux articles 3, 5, 6 ou 11, l'autre Partie peut résilier le contrat immédiatement, sans préavis. Les commissions dues sur les contrats payés par les clients avant la fin du contrat restent versées à la Partenaire, aux dates prévues.</p>")
    art(14, "Droit applicable et litiges", "<p>Le présent contrat est soumis au droit marocain. En cas de différend, les Parties rechercheront d'abord une solution amiable. À défaut d'accord dans un délai de 30 (trente) jours, le litige sera porté devant les tribunaux compétents de Casablanca.</p>")
    art(15, "Dispositions finales", "<p>L'Annexe 1 fait partie intégrante du contrat. Toute modification du présent contrat doit faire l'objet d'un avenant écrit signé par les deux Parties. Si une clause est déclarée nulle, les autres clauses restent applicables.</p>")

    fait = f"Fait à {SOC['ville']}, le {fdate(f.get('date_signature') or f['date_debut'])}"
    sign = f'''<p style="margin-top:5mm">{fait} · en deux exemplaires originaux, un pour chaque Partie.</p>
<div class="sign"><div class="box w" style="position:relative">{G.signature_societe(f) if f.get("signe_societe") else ""}</div>
<div class="box w"><h4>LA PARTENAIRE</h4><p><b>{e(nom)}</b></p><p class="muted">Mention « Lu et approuvé »</p><p class="muted">Signature</p></div></div>'''

    rows = "".join(f'<tr{" style=\"background:#FBF3DC\"" if k.endswith("_nm") else ""}><td>{NOMS[k]}{"<br><span class=\"muted\">Offre de fin d&#39;année, jusqu&#39;au 31/12/2026</span>" if k.endswith("_nm") else ""}</td>'
                   f'<td class="n">{PRIX[k][0]} € (≈ {dh(PRIX[k][1])})</td><td class="n"><b>{dh(b[k])}</b></td></tr>'
                   for k in ("ultimate", "ultimate_launch", "premium", "ultimate_nm", "launch_nm", "premium_nm"))
    rows += f'<tr><td>Option ITIN</td><td class="n">249 € (≈ {dh(2690)})</td><td class="n">pas de commission</td></tr>'
    cal = "".join(f"<div>{fdate(x)}</div>" for x in G.echeances(f["date_debut"]))
    annexe = f'''<div class="pb"></div><div class="annexe"><h2 style="font-size:17pt;margin-bottom:1mm">Annexe 1</h2><p class="muted" style="margin-top:0">Barème des commissions et calendrier des versements · Contrat {e(f["code"])} · {e(nom)}</p>
<h3 style="font-size:12pt;margin:5mm 0 1mm">1. Barème (par contrat payé)</h3>
<p>Montants forfaitaires correspondant à 50 % du bénéfice net estimé de chaque formule (article 7). Le prix est encaissé en euros ; les montants en dirhams sont indicatifs. Quand le client paie Ultimate Launch, Premium ou Premium Nouveau-Mexique en une seule fois avec 10 % de remise, la commission baisse aussi de 10 %.</p>
<table class="t"><thead><tr><th>Formule payée par le client</th><th class="n">Prix public</th><th class="n">Commission de la Partenaire</th></tr></thead><tbody>{rows}</tbody></table>
<p class="note">Les gains dépendent du nombre de contrats payés ; ils ne sont pas garantis.</p>
<h3 style="font-size:12pt;margin:5mm 0 1mm">2. Calendrier des versements</h3>
<p>Date de début du contrat : <b>{debut}</b>. Dates de versement des 12 premiers mois (puis tous les 15 jours) :</p><div class="cal">{cal}</div>
<p>Règle : une commission est versée à la première date du calendrier qui tombe au moins 14 jours après le paiement du client.</p>
<h3 style="font-size:12pt;margin:5mm 0 1mm">3. Coordonnées de paiement</h3>
<p>Mode : {v(f, "mode_paiement", "virement bancaire : ……………………")} · IBAN / RIB : {v(f, "rib")}</p>
<div class="sign" style="margin-top:4mm;break-inside:avoid"><div class="box w" style="min-height:24mm;position:relative"><h4>POUR LA SOCIÉTÉ</h4>{G.signature_societe(f, court=True) if f.get("signe_societe") else ""}</div><div class="box w" style="min-height:24mm"><h4>LA PARTENAIRE</h4></div></div></div>'''

    pre = ('<div class="pre"><b>Préambule.</b> La Société propose notamment, sous sa marque <b>LLC Facile</b>, un service d\'accompagnement administratif à la création de sociétés aux États-Unis (une LLC, c\'est comme une SARL, ça s\'appelle juste LLC aux États-Unis). La Partenaire dispose d\'une audience sur les réseaux sociaux et souhaite faire connaître ce service. Les Parties ont donc convenu de ce qui suit.</div>')
    soc = f'''<div class="box"><h3>La Société</h3><p><b>{SOC["nom"]}</b></p><p>{SOC["forme"]}</p><p>RC {SOC["ville"]} n° {SOC["rc"]} · ICE {SOC["ice"]}</p><p class="muted">Ci-après « la Société »</p></div>'''
    sub = f'Réf. <b>{e(f["code"])}</b> · Établi à {SOC["ville"]} · Début : <b>{debut}</b>'
    body = G.head("Contrat de partenariat<br>de promotion", sub) + f'<div class="parties">{soc}<div class="box w">{part}</div></div>' + pre + "".join(A) + sign + annexe
    return G.page(body, f"Contrat de partenariat de promotion {f['code']}")


if __name__ == "__main__":
    f = json.load(open(sys.argv[1], encoding="utf-8"))
    out = os.path.join(G.ROOT, "sortie", "partenaires", G.slug(f"{f['code']}-{f['prenom']}-{f['nom']}"))
    path = os.path.join(out, f"Contrat-partenariat-{G.slug(f['code'] + '-' + f['prenom'] + '-' + f['nom'])}.pdf")
    asyncio.run(G.rendre([(contrat(f), path, True)]))
