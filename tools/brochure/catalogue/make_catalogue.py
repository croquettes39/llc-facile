#!/usr/bin/env python3
"""Catalogue LLC Facile : 30 produits tendance en dropshipping (PDF A4)."""
import html, os
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
e = html.escape

# Illustrations (traits SVG, 24x24)
IC = {
 "ring": '<circle cx="12" cy="13" r="6"/><circle cx="12" cy="13" r="3.2"/><path d="M10 5h4l-1 2h-2z"/>',
 "mask": '<path d="M4 9c0-3 3.5-5 8-5s8 2 8 5v4c0 4-3.5 7-8 7s-8-3-8-7z"/><circle cx="9" cy="11" r="1.4"/><circle cx="15" cy="11" r="1.4"/><path d="M9.5 16h5M7 6l.5 1M17 6l-.5 1M12 4.5V6"/>',
 "posture": '<circle cx="12" cy="4.5" r="2"/><path d="M12 7v8M8 10l4-2 4 2M9 21l3-6 3 6"/><rect x="10.5" y="9.5" width="3" height="3" rx=".6"/>',
 "massage": '<path d="M5 6h9a3 3 0 0 1 0 6H5z"/><path d="M9 12l-1 8h3l1-8"/><path d="M2 7.5v3"/>',
 "earbuds": '<path d="M7 5a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3v6M17 5a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3v6"/><circle cx="7" cy="9" r="1"/><circle cx="17" cy="9" r="1"/>',
 "speaker": '<rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="12" cy="14" r="3.2"/><circle cx="12" cy="7" r="1.2"/>',
 "sunlamp": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>',
 "projector": '<rect x="3" y="8" width="18" height="10" rx="2"/><circle cx="15" cy="13" r="3"/><path d="M6 11h4M6 14h3M7 18v2M17 18v2"/>',
 "blender": '<path d="M8 3h8l-1 13H9z"/><rect x="8" y="16" width="8" height="5" rx="1.2"/><path d="M10 9l4-2M10 12l4-2"/>',
 "espresso": '<path d="M9 2h6v3H9zM8 5h8v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z"/><path d="M5 21h14M12 9v4"/>',
 "solar": '<path d="M4 9h16l-2 5H6z"/><path d="M8 9l-.8 5M12 9v5M16 9l.8 5M12 14v7M9 21h6"/>',
 "diffuser": '<path d="M7 12h10l-1.5 9h-7z"/><path d="M10 9c-1-2 1-3 0-5M14 9c-1-2 1-3 0-5"/>',
 "organizer": '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M12 4v16"/>',
 "blanket": '<path d="M4 6h16v12H4z"/><path d="M4 10h16M4 14h16M8 6v12M12 6v12M16 6v12"/>',
 "petcam": '<circle cx="12" cy="10" r="6"/><circle cx="12" cy="10" r="2.5"/><path d="M8 20h8M12 16v4"/>',
 "gps": '<path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
 "fountain": '<path d="M4 15h16l-2 5H6z"/><path d="M12 15V9M9 10c0-3 6-3 6 0M8 6c0 0 1-2 4-2s4 2 4 2"/>',
 "petbed": '<ellipse cx="12" cy="15" rx="9" ry="5"/><ellipse cx="12" cy="14" rx="5" ry="2.5"/>',
 "petbrush": '<rect x="4" y="9" width="12" height="7" rx="3"/><path d="M16 12h5M6 16v2M9 16v2M12 16v2M7 6c0-1 1-2 2-2"/>',
 "hairbrush": '<path d="M5 4h6v9H5z"/><path d="M8 13v8M5 6.5h6M5 9h6M5 11.5h6M15 6c2 0 3 1 3 3s-1 3-3 3"/>',
 "patch": '<path d="M3 12c2-4 6-5 9-5s7 1 9 5c-2 1.5-5 2-9 2s-7-.5-9-2z"/>',
 "guasha": '<path d="M6 4c6 0 12 4 12 10a6 6 0 0 1-12 0z"/><circle cx="10" cy="10" r="1.5"/>',
 "serum": '<path d="M10 2h4v3h-4zM9 5h6v2l1 2v11H8V9l1-2z"/><path d="M8 13h8"/>',
 "vest": '<path d="M8 3l-4 3v15h6V9h4v12h6V6l-4-3-2 3h-4z"/><path d="M12 13l-1 2h2l-1 2"/>',
 "socks": '<path d="M8 3h6v9l4 4a3 3 0 0 1-4 4l-6-6z"/><path d="M8 7h6M11 14l-1 2h2l-1 2"/>',
 "lounge": '<path d="M8 3l-5 3 2 4 3-1v12h8V9l3 1 2-4-5-3c0 2-2 3-4 3s-4-1-4-3z"/>',
 "jewel": '<path d="M7 4h10l3 5-8 11L4 9z"/><path d="M4 9h16M9 4l3 16 3-16"/>',
 "bottle": '<path d="M10 2h4v3h-4zM8 5h8a1 1 0 0 1 1 1v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1z"/><path d="M7 10h10M12 14v3"/>',
 "mat": '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M6 10h0M9 10h0M12 10h0M15 10h0M18 10h0M7.5 13h0M10.5 13h0M13.5 13h0M16.5 13h0"/>',
 "stars": '<path d="M12 3l1.8 3.9 4.2.5-3.1 2.9.8 4.2L12 12.4 8.3 14.5l.8-4.2L6 7.4l4.2-.5z"/><path d="M5 18l.6 1.3 1.4.2-1 1 .2 1.4L5 21.2l-1.2.7.2-1.4-1-1 1.4-.2zM18 17l.5 1 1 .2-.7.7.1 1-.9-.5-.9.5.1-1-.7-.7 1-.2z"/>',
}

EU, US, CN = "BigBuy · Syncee · CJ (Europe)", "Spocket · Zendrop · CJ (USA)", "AliExpress (DSers) · CJdropshipping"
# (nom, catégorie, icône, description, cible, achat min, achat max, vente min, vente max, saison, attention, fournisseurs EU/US/CN)
P = [
 ("Bague connectée", "Tech & santé", "ring", "Suit le sommeil, les pas, le cœur et le cycle féminin ; prend des photos d'un geste de la main. Plusieurs couleurs, boîtier de charge.", "Sportifs, actifs, bien-être", 12, 34, 89, 129, "Toute l'année", "AliExpress, 8 déc. 2026 : 129 DH (offre nouveau client), 364 DH prix normal.", (EU, US, CN)),
 ("Masque LED lumière rouge", "Beauté", "mask", "Luminothérapie à plusieurs couleurs, pour la routine beauté à la maison.", "Femmes 25–45 ans", 20, 40, 69, 119, "Toute l'année, fort à Noël", "Aucune promesse médicale dans les textes.", (EU, US, CN)),
 ("Correcteur de posture", "Bien-être", "posture", "Sangle dorsale réglable, discrète sous les vêtements. Femmes et hommes.", "Télétravail, bureaux", 3, 8, 19, 35, "Rentrée, janvier", "Ne pas promettre de soigner le mal de dos.", (EU, US, CN)),
 ("Pistolet de massage", "Bien-être", "massage", "Récupération après le sport ou une longue journée : écran, 30 vitesses, 6 têtes et mallette de rangement.", "Sportifs, plus de 30 ans", 15, 30, 49, 79, "Toute l'année, fort à Noël", "Vérifier la batterie et la puissance réelle.", (EU, US, CN)),
 ("Écouteurs pour dormir", "Tech", "earbuds", "Écouteurs plats et doux pour dormir ou méditer.", "Personnes qui dorment mal, voyageurs", 10, 20, 35, 59, "Toute l'année", "Viser un usage précis (sommeil), pas l'audio en général.", (EU, US, CN)),
 ("Enceinte de voyage étanche", "Tech", "speaker", "Petite enceinte robuste pour la plage, la douche ou la randonnée.", "Jeunes, voyageurs, sportifs", 10, 20, 35, 55, "Printemps-été", "Marché concurrentiel : soigner les vidéos.", (EU, US, CN)),
 ("Réveil lumineux", "Bien-être", "sunlamp", "Simule le lever du soleil pour se réveiller en douceur.", "Personnes fatiguées en hiver, étudiants", 12, 25, 39, 69, "Automne-hiver", "Pas d'allégation santé (dépression saisonnière).", (EU, US, CN)),
 ("Mini projecteur portable", "Tech", "projector", "Projecteur orientable : cinéma sur un mur ou au plafond.", "Familles, étudiants, couples", 35, 60, 99, 149, "Automne-hiver, Noël", "Annoncer la vraie luminosité, sinon retours.", (EU, US, CN)),
 ("Blender portable", "Maison & cuisine", "blender", "Smoothies et shakes partout, rechargeable en USB.", "Sportifs, actifs, gens pressés", 8, 15, 29, 45, "Printemps-été", "Produit vite copié : miser sur la marque.", (EU, US, CN)),
 ("Presse à café portable", "Maison & cuisine", "espresso", "Presse manuelle avec filtre espresso, pour le voyage ou le bureau.", "Amateurs de café, voyageurs", 20, 40, 59, 99, "Toute l'année", "Solidité et nettoyage : lire les avis du fournisseur.", (EU, US, CN)),
 ("Projecteur solaire d'extérieur", "Maison & jardin", "solar", "Panneau solaire et télécommande, sans câble ni facture.", "Jardins, cours, garages", 5, 12, 25, 39, "Printemps-été", "Vendre en lot de 2 pour augmenter le panier.", (EU, US, CN)),
 ("Diffuseur effet flamme", "Maison & déco", "diffuseur" if False else "diffuser", "Humidificateur d'huiles essentielles avec effet de flamme apaisant.", "Déco cocooning, bien-être", 10, 20, 35, 55, "Automne-hiver", "Bien indiquer la contenance et l'autonomie.", (EU, US, CN)),
 ("Boîtes de conservation", "Maison", "organizer", "Boîtes hermétiques avec égouttoir pour fruits et légumes au frigo.", "Familles, petits appartements", 5, 12, 19, 35, "Janvier (rangement), rentrée", "Vendre en lot de 3 tailles plutôt qu'à l'unité.", (EU, US, CN)),
 ("Plaid chauffant à porter", "Maison & hiver", "blanket", "Poncho doux à zip, chauffant en USB, plusieurs couleurs.", "Frileux, seniors, télétravail", 20, 40, 59, 99, "Automne-hiver", "Normes électriques CE / UL obligatoires.", (EU, US, CN)),
 ("Gamelle connectée avec caméra", "Animaux", "petcam", "Repas à heure fixe, caméra et appli pour voir son animal à distance.", "Maîtres qui travaillent", 25, 45, 69, 119, "Toute l'année", "La fiabilité du Wi-Fi et de l'appli fait tout.", (EU, US, CN)),
 ("Collier localisateur pour animaux", "Animaux", "gps", "Collier avec balise : on retrouve son chat ou son chien sur le téléphone.", "Animaux fugueurs, voyages", 8, 20, 29, 49, "Toute l'année", "Dire si c'est une balise Bluetooth (portée limitée) ou un GPS avec abonnement.", (EU, "Essential Pet Products · Spocket · CJ (USA)", CN)),
 ("Fontaine à eau en inox", "Animaux", "fountain", "Fontaine filtrée de 3,2 L en inox : chats et chiens boivent plus.", "Chats et petits chiens", 15, 30, 45, 69, "Toute l'année", "Proposer les filtres de rechange (vente répétée).", (EU, "Essential Pet Products · Spocket · CJ (USA)", CN)),
 ("Lit grotte pour animaux", "Animaux", "petbed", "Lit en peluche fermé, douillet, où le chat se cache pour dormir.", "Chats et petits chiens", 10, 20, 35, 59, "Automne-hiver", "Volumineux : vérifier les frais de port.", (EU, "Essential Pet Products · Spocket · CJ (USA)", CN)),
 ("Brosse vapeur pour animaux", "Animaux", "petbrush", "Brosse patte de chat qui retire les poils morts avec une fine vapeur.", "Propriétaires de chats et chiens à poils longs", 4, 8, 19, 29, "Printemps (mue)", "Prix bas : vendre en lot ou avec un accessoire.", (EU, US, CN)),
 ("Brosse soufflante", "Beauté", "hairbrush", "Brosse plate soufflante : sèche et lisse en même temps, effet brushing.", "Femmes, cheveux longs", 15, 30, 49, 79, "Toute l'année, Noël", "Normes électriques et adaptateur selon le pays.", (EU, US, CN)),
 ("Patchs yeux hydratants", "Beauté", "patch", "Patchs hydratants au collagène, en pot de 60.", "Femmes et hommes, routine beauté", 2, 5, 15, 25, "Toute l'année", "Cosmétiques : composition conforme à l'UE.", ("SelfNamed · BigBuy · Syncee", "Blanka · Spocket", CN)),
 ("Gua sha et rouleau visage", "Beauté", "guasha", "Gua sha et rouleau en quartz rose, très présents sur TikTok.", "Passionnées de skincare", 3, 8, 19, 35, "Toute l'année, Noël", "Indiquer la vraie pierre (quartz rose, jade…).", (EU, US, CN)),
 ("Sérum à votre marque", "Beauté (marque privée)", "serum", "Pas sur AliExpress : sérums fabriqués et expédiés avec votre nom et votre logo, sans minimum.", "Clients qui veulent une vraie marque", 6, 12, 29, 49, "Toute l'année", "Prix d'achat plus élevé, mais clients fidèles.", ("SelfNamed (Lettonie)", "Blanka · Supliful", "—")),
 ("Gilet chauffant", "Mode & hiver", "vest", "Gilet doudoune sans manches, zones chauffantes et batterie USB.", "Travailleurs en extérieur, motards, ski", 20, 35, 59, 99, "Automne-hiver (maintenant)", "Batterie certifiée, sinon refus des transporteurs.", (EU, US, CN)),
 ("Chaussettes chauffantes", "Mode & hiver", "socks", "Pieds au chaud grâce à 2 boîtiers à piles, en gris ou en noir.", "Frileux, sports d'hiver, seniors", 10, 20, 35, 59, "Automne-hiver (maintenant)", "Saisonnier : arrêter les pubs au printemps.", (EU, US, CN)),
 ("Pyjama polaire", "Mode", "lounge", "Ensemble polaire tout doux pour la maison, plusieurs couleurs.", "Femmes 20–40 ans", 12, 25, 39, 69, "Toute l'année", "Guide des tailles précis pour limiter les retours.", ("BrandsGateway · Syncee", "Trendsi · Spocket", CN)),
 ("Bijoux acier inoxydable", "Mode & accessoires", "jewel", "Colliers dorés à pendentif, en acier qui ne noircit pas.", "Femmes et hommes, cadeaux", 2, 6, 19, 39, "Toute l'année, fêtes", "Préciser « acier inoxydable » et non « or ».", (EU, US, CN)),
 ("Tasse chauffante pour la voiture", "Voyage & auto", "bottle", "Chauffe l'eau, le thé ou le café sur la prise de la voiture.", "Conducteurs, routiers, voyageurs", 10, 20, 35, 55, "Automne-hiver", "Préciser la prise (12 V ou 24 V) et les normes CE.", (EU, US, CN)),
 ("Tapis d'acupression", "Bien-être", "mat", "Tapis et coussin à picots pour se détendre le dos et la nuque.", "Stressés, sportifs, yoga", 8, 15, 29, 49, "Janvier (bonnes résolutions)", "Rester sur « détente », pas « soin ».", (EU, US, CN)),
 ("Projecteur d'étoiles enfants", "Enfants & déco", "stars", "Veilleuse qui projette ciel étoilé et galaxie.", "Parents, chambres d'enfants et d'ados", 6, 12, 25, 39, "Toute l'année, Noël", "Jouets / enfants : normes CE obligatoires.", (EU, US, CN)),
]
assert len(P) == 30
# Prix relevés (à compléter au fur et à mesure) : numéro -> (AliExpress, fournisseur local)
RELEVES = {1: ("12–34 €<small>129–364 DH, 8/12/2026</small>", None)}
KW = ['smart ring', 'red light therapy mask', 'posture corrector brace', 'massage gun', 'sleep earbuds', 'waterproof bluetooth speaker', 'sunrise alarm clock', 'mini portable projector', 'portable blender', 'portable coffee press espresso', 'solar flood light remote', 'flame aroma diffuser', 'food storage container drain basket', 'wearable heated blanket', 'automatic pet feeder camera', 'pet tracker collar', 'stainless steel pet water fountain', 'cat cave bed', 'cat steam brush', 'hot air brush', 'under eye patches', 'gua sha facial tool', 'face serum', 'heated vest', 'heated socks battery', 'women fleece pajama set', 'stainless steel flower pendant necklace', 'car electric heating cup', 'acupressure mat', 'star projector night light']
SITES = {"BigBuy": "https://www.bigbuy.eu", "Syncee": "https://syncee.com", "CJ": "https://cjdropshipping.com", "CJdropshipping": "https://cjdropshipping.com",
         "Spocket": "https://www.spocket.co", "Zendrop": "https://www.zendrop.com", "AliExpress": "https://www.aliexpress.com", "DSers": "https://www.dsers.com",
         "BrandsGateway": "https://brandsgateway.com", "SelfNamed": "https://selfnamed.com", "Trendsi": "https://www.trendsi.com", "Blanka": "https://blankabrand.com",
         "Supliful": "https://supliful.com", "Essential Pet Products": "https://www.essentialpetproducts.com"}
# Liens « Voir le produit » qui ne vont pas vers AliExpress
LIENS = {23: "https://www.selfnamed.com/en/private-label-products/face-care/vitamin-c-serum"}
CONTAIN = {2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30}  # photos carrées montrées en entier
import re as _re


def linkify(txt):
    out = e(txt)
    for name in sorted(SITES, key=len, reverse=True):
        out = _re.sub(r'(?<![\w>/])' + _re.escape(name) + r'(?![\w<])', f'<a href="{SITES[name]}">{name}</a>', out, count=1)
    return out


def rel(i, k):
    v = RELEVES.get(i, (None, None))[k]
    return f"<b>{v}</b>" if v else '<em>à relever</em>'


def photo(i):
    for ext in ("jpg", "jpeg", "png", "webp"):
        f = os.path.join(HERE, "photos", f"{i:02d}.{ext}")
        if os.path.exists(f):
            return f'photos/{i:02d}.{ext}'
    return None


CSS = """
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: "Inter", sans-serif; color: #0B1A33; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3, p { margin: 0; }
.d { font-family: "Inter Display", "Inter", sans-serif; }
.page { width: 794px; height: 1123px; position: relative; overflow: hidden; page-break-after: always; background: #F4F2EE; display: flex; flex-direction: column; }
.page:last-child { page-break-after: auto; }
.logo { font-family: "Inter Display", "Inter", sans-serif; font-weight: 800; letter-spacing: -0.4px; }
.logo i { color: #E8A33D; } .logo span { color: #9AA6B8; font-weight: 600; }
.head { display: flex; justify-content: space-between; align-items: center; padding: 30px 48px 12px; }
.head .logo { font-size: 17px; } .head .logo i { color: #8A6514; } .head .logo span { color: #3B4656; }
.head .tag { font-size: 12px; font-weight: 600; color: #3B4656; }
.rule { height: 1px; background: #D9D4CA; margin: 0 48px; }
.kicker { font-size: 12px; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; color: #8A6514; }
.foot { margin-top: auto; padding: 0 48px 22px; display: flex; justify-content: space-between; font-size: 11px; color: #5A6575; }
.prod { margin: 14px 48px 0; background: #fff; border-radius: 16px; display: flex; overflow: hidden; height: 322px; }
.pic { flex: none; width: 210px; background: #0B1A33; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; position: relative; }
.pic svg { width: 110px; height: 110px; fill: none; stroke: #E8A33D; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.pic .n { position: absolute; top: 14px; left: 16px; font-family: "Inter Display"; font-weight: 800; font-size: 26px; color: #E8A33D; }
.pic .cat { font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: #B9C3D1; text-align: center; padding: 0 12px; }
.body { flex: 1; padding: 16px 22px; display: flex; flex-direction: column; gap: 8px; }
.body h3 { font-family: "Inter Display"; font-size: 21px; font-weight: 800; letter-spacing: -0.3px; }
.desc { font-size: 13px; line-height: 1.45; color: #3B4656; }
.meta { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; font-size: 12px; color: #3B4656; }
.meta b { color: #0B1A33; }
.price { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.price div { background: #F4F2EE; border-radius: 10px; padding: 6px 10px; }
.price span { display: block; font-size: 9.5px; color: #5A6575; text-transform: uppercase; letter-spacing: .6px; }
.price b { font-size: 14.5px; white-space: nowrap; } .price small { display: block; font-size: 10px; font-weight: 500; color: #5A6575; } .price em { display: block; font-size: 11px; color: #8A93A0; font-style: normal; margin-top: 3px; } .price .r { background: #fff; border: 1.5px dashed #D9D4CA; }
.price .g { background: #FBF3DC; } .price .g b { color: #8A6514; }
.sc { font-size: 12px; line-height: 1.45; background: #0B1A33; color: #D5DCE6; border-radius: 10px; padding: 8px 12px; }
.sc b { color: #E8A33D; }
.sup { font-size: 11.5px; line-height: 1.5; color: #3B4656; }
.sup b { color: #0B1A33; }
.warn { font-size: 11.5px; color: #8A3B14; }
.sup a { color: #0B1A33; text-decoration: underline; text-decoration-color: #E8A33D; }
.go { display: inline-block; margin-left: 8px; font-size: 11.5px; font-weight: 700; color: #8A6514; }
.pic img { width: 100%; height: 100%; object-fit: cover; object-position: 62% 50%; position: absolute; inset: 0; }
.pic.ph .n, .pic.ph .cat { position: absolute; z-index: 2; } .pic.ph .cat { bottom: 12px; background: rgba(11,26,51,.85); border-radius: 999px; padding: 4px 10px; }
"""


def svg(k):
    return f'<svg viewBox="0 0 24 24">{IC[k]}</svg>'


def head(t):
    return f'<div class="head"><div class="logo"><i>LLC</i> Facile<span>.com</span></div><div class="tag">{e(t)}</div></div><div class="rule"></div>'


def card(i, p):
    name, cat, ic, desc, who, a1, a2, v1, v2, season, warn, (eu, us, cn) = p
    am, vm = (a1 + a2) / 2, (v1 + v2) / 2
    marge = vm - am
    pct = round(marge / vm * 100)
    mois = round(marge * 40)  # 10 ventes par semaine ≈ 40 par mois
    ph = photo(i)
    fit = ' style="object-fit:contain;object-position:50% 50%"' if i in CONTAIN else ''
    pic = f'<div class="pic ph" style="background:#fff"><img src="{ph}"{fit}><div class="n" style="background:#0B1A33;border-radius:10px;padding:2px 8px">{i:02d}</div><div class="cat">{e(cat)}</div></div>' if ph else f'<div class="pic"><div class="n">{i:02d}</div>{svg(ic)}<div class="cat">{e(cat)}</div></div>'
    url = LIENS.get(i) or "https://www.aliexpress.com/w/wholesale-" + KW[i - 1].replace(" ", "-") + ".html"
    return f'''<div class="prod">{pic}
<div class="body"><h3>{e(name)}<a class="go" href="{url}">Voir le produit →</a></h3><p class="desc">{e(desc)}</p>
<div class="meta"><div><b>Pour qui :</b> {e(who)}</div><div><b>Saison :</b> {e(season)}</div></div>
<div class="price"><div><span>Achat estimé</span><b>{a1}–{a2} €</b></div><div class="r"><span>Prix AliExpress</span>{rel(i, 0)}</div><div class="r"><span>Stock local</span>{rel(i, 1)}</div><div class="g"><span>Vente conseillée</span><b>{v1}–{v2} €</b></div></div>
<div class="sc"><b>Scénario :</b> ≈ {round(marge)} € par vente ({pct} %) × 40 ventes par mois = <b>≈ {f'{mois:,}'.replace(',', ' ')} € de marge brute</b>, avant pub et frais.</div>
<div class="sup"><b>Europe (France, Belgique) :</b> {linkify(eu)}<br><b>États-Unis :</b> {linkify(us)} · <b>Chine :</b> {linkify(cn)}</div>
<div class="warn">⚠ {e(warn)}</div></div></div>'''


def cover():
    pts = [("Aucun stock à acheter", "Vous vendez d'abord, le produit est commandé ensuite."),
           ("Le fournisseur livre", "Emballage et envoi faits pour vous, directement au client."),
           ("Boutique Shopify prête", "Créée, configurée et reliée aux fournisseurs."),
           ("Paiements encaissés", "Stripe et PayPal, sur votre LLC américaine.")]
    pills = "".join(f'<div style="background:#13243D;border:1px solid #2A3B57;border-radius:14px;padding:12px 14px"><div style="font-size:14px;font-weight:800;color:#E8A33D">✓ {e(t)}</div><div style="font-size:12px;line-height:1.4;color:#C9D1DD;margin-top:3px">{e(d)}</div></div>' for t, d in pts)
    ids = [2, 8, 4, 15, 14, 20, 7, 12, 22, 17, 26, 30]
    cells = []
    for i in ids:
        ph = photo(i)
        cells.append(f'<div style="background:#fff;border-radius:12px;height:124px;overflow:hidden;display:flex;align-items:center;justify-content:center"><img src="{ph}" style="width:100%;height:100%;object-fit:{"contain" if i in CONTAIN else "cover"}"></div>' if ph else '')
    grid = "".join(cells)
    st = [("1", "Le client commande", "sur votre boutique et paie en ligne."), ("2", "Le fournisseur reçoit", "la commande automatiquement."), ("3", "Il livre votre client", "et vous gardez la différence.")]
    steps = "".join(f'<div style="border-top:3px solid #E8A33D;padding-top:10px"><div class="d" style="font-size:26px;font-weight:800;color:#E8A33D">{n}</div><div style="font-size:14px;font-weight:700">{e(t)}</div><div style="font-size:12px;color:#C9D1DD;line-height:1.4">{e(d)}</div></div>' for n, t, d in st)
    return f'''<section class="page" style="background:#0B1A33;color:#fff">
<div style="display:flex;justify-content:space-between;align-items:center;padding:36px 56px 0"><div class="logo" style="font-size:24px"><i>LLC</i> Facile<span>.com</span></div>
<div style="font-size:12px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#E8A33D;border:1px solid #E8A33D;border-radius:999px;padding:7px 16px">Formule Ultimate Launch</div></div>
<div style="padding:30px 56px 0"><div class="kicker" style="color:#E8A33D">Catalogue · 30 produits tendance · décembre 2026</div>
<h1 class="d" style="margin-top:12px;font-size:48px;line-height:1.05;font-weight:800;letter-spacing:-1.4px">Vendez en ligne<br><span style="color:#E8A33D">sans stock, sans livraison</span></h1>
<p style="margin-top:14px;font-size:16px;line-height:1.55;color:#D5DCE6;max-width:640px">Le dropshipping avec Shopify : vous choisissez les produits, vous faites connaître votre boutique, et le fournisseur s'occupe du reste. Pas d'entrepôt, pas de colis, pas de logistique.</p>
<div style="margin-top:18px;display:grid;grid-template-columns:1fr 1fr;gap:10px">{pills}</div></div>
<div style="margin:20px 56px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:10px">{grid}</div>
<div style="margin:20px 56px 0;display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px">{steps}</div>
<div style="margin-top:auto;padding:0 56px 26px;display:flex;justify-content:space-between;font-size:12px;color:#9AA6B8"><span>Pour chaque produit : prix d'achat, prix de vente, marge et fournisseurs</span><span>llcfacile.com</span></div></section>'''


def guide():
    sup = [("BigBuy", "Espagne", "Maison, marques, high-tech", "Europe"), ("Syncee", "Marketplace", "Filtre par entrepôt européen, tous rayons", "Europe / USA"),
           ("BrandsGateway", "Suède", "Mode haut de gamme, livraison 1–5 jours en Europe", "Europe"), ("SelfNamed", "Lettonie", "Cosmétiques à votre marque, sans minimum", "Europe / USA"),
           ("Spocket", "Marketplace", "Fournisseurs USA et Europe, échantillons", "USA / Europe"), ("Zendrop", "USA", "Entrepôts US, automatisation, marque privée", "USA"),
           ("Trendsi", "USA", "Mode féminine, livraison 2–5 jours", "USA"), ("CJdropshipping", "Chine + entrepôts", "Tous rayons, entrepôts USA et Europe", "Monde"),
           ("AliExpress + DSers", "Chine", "Le plus grand choix, le moins cher, plus lent", "Monde")]
    rows = "".join(f'<tr><td><b>{e(a)}</b></td><td>{e(b)}</td><td>{e(c)}</td><td>{e(d)}</td></tr>' for a, b, c, d in sup)
    rules = [("Comparez 2 sources", "Pour chaque produit, notez le prix livré sur AliExpress et chez un fournisseur avec stock local. Écart faible : prenez le local (livraison rapide, moins de litiges). Écart fort : AliExpress pour tester."),
             ("Prix de vente", "Vendez en général 2,5 à 3 fois le prix d'achat livraison comprise : la marge doit payer la publicité."),
             ("Échantillon d'abord", "Commandez toujours un exemplaire avant de vendre : qualité, emballage et délai réel."),
             ("Entrepôt dans le pays", "Clients en France ou en Belgique : fournisseur en Europe. Clients aux États-Unis : stock aux États-Unis (les petits colis venant de Chine y paient des droits de douane)."),
             ("Une niche, 5 à 10 produits", "Une boutique claire (animaux, beauté, hiver…) vend mieux qu'un bazar."),
             ("Pas de promesse santé", "Bien-être et beauté : parlez de confort et de routine, jamais de soin ou de guérison."),
             ("Normes", "Électrique, cosmétiques, enfants : demandez au fournisseur les certificats (CE en Europe)."),
             ("Expédié depuis", "Sur AliExpress, choisissez « Expédié depuis » France, Espagne ou États-Unis quand c'est proposé : prix AliExpress, livraison rapide.")]
    rl = "".join(f'<div style="background:#fff;border-radius:12px;padding:9px 12px"><b style="font-size:13px">{e(a)}</b><p style="font-size:12px;line-height:1.4;color:#3B4656;margin-top:2px">{e(b)}</p></div>' for a, b in rules)
    return f'''<section class="page">{head("Mode d'emploi du catalogue")}
<div style="padding:22px 48px 0"><div class="kicker">Avant de choisir</div><h2 class="d" style="font-size:28px;font-weight:800;margin-top:6px">Les 8 règles d'un produit qui se vend</h2></div>
<div style="margin:12px 48px 0;display:grid;grid-template-columns:1fr 1fr;gap:8px">{rl}</div>
<div style="padding:16px 48px 0"><div class="kicker">Les fournisseurs du catalogue</div></div>
<table style="margin:10px 48px 0;border-collapse:collapse;font-size:12.5px;background:#fff;border-radius:12px;overflow:hidden;width:calc(100% - 96px)">
<tr style="background:#0B1A33;color:#fff;text-align:left"><th style="padding:9px 12px">Fournisseur</th><th style="padding:9px 12px">Basé</th><th style="padding:9px 12px">Spécialité</th><th style="padding:9px 12px">Livre</th></tr>{rows.replace("<td>", '<td style="padding:6px 12px;border-top:1px solid #E6E1D8">')}</table>
<p style="margin:14px 48px 0;font-size:11.5px;line-height:1.5;color:#5A6575">Prix d'achat et de vente : fourchettes indicatives en euros, livraison comprise, à vérifier chez le fournisseur au moment de la commande. Marges et scénarios : calculés au milieu des fourchettes, avant publicité, commissions d'influenceurs et frais de paiement. Aucun revenu n'est garanti : les ventes dépendent du produit, de la boutique et de la publicité.</p>
<div class="foot"><span>Catalogue LLC Facile · décembre 2026</span><span>2</span></div></section>'''


def last():
    return f'''<section class="page" style="background:#0B1A33;color:#fff">
<div style="padding:60px 56px 0"><div class="logo" style="font-size:24px"><i>LLC</i> Facile<span>.com</span></div>
<h2 class="d" style="margin-top:40px;font-size:40px;line-height:1.1;font-weight:800">On choisit vos produits<br><span style="color:#E8A33D">avec vous.</span></h2>
<p style="margin-top:18px;font-size:16px;line-height:1.6;color:#D5DCE6;max-width:600px">Avec la formule Ultimate Launch, on crée votre LLC américaine, on installe votre boutique, on sélectionne avec vous les produits de ce catalogue qui conviennent à votre pays et à votre budget, et on relie les fournisseurs à votre boutique. Puis on reste avec vous pendant 6 mois.</p>
<div style="margin-top:30px;display:flex;align-items:baseline;gap:14px"><div class="d" style="font-size:56px;font-weight:800;color:#E8A33D">699 €</div><div style="font-size:14px;color:#D5DCE6">paiement unique · soit 7 590 MAD<br>ou en 2 fois : 350 € + 349 €</div></div>
<div style="margin-top:34px;display:grid;grid-template-columns:1fr 1fr;gap:14px;max-width:560px">
<div style="border:1px solid #2A3B57;border-radius:14px;padding:16px 18px"><span style="font-size:11px;color:#B9C3D1;text-transform:uppercase;letter-spacing:1px">WhatsApp Maroc</span><br><b style="font-size:18px;color:#E8A33D">+212 6 63 28 51 19</b></div>
<div style="border:1px solid #2A3B57;border-radius:14px;padding:16px 18px"><span style="font-size:11px;color:#B9C3D1;text-transform:uppercase;letter-spacing:1px">WhatsApp France / Europe</span><br><b style="font-size:18px;color:#E8A33D">+33 7 80 80 31 30</b></div></div>
<p style="margin-top:22px;font-size:15px;color:#D5DCE6">contact@llcfacile.com · <b style="color:#fff">llcfacile.com/offre-ultimate-launch</b></p></div>
<div style="margin-top:auto;padding:0 56px 30px;font-size:11.5px;line-height:1.5;color:#9AA6B8">LLC Facile est une marque de Sovereignlife immo SARL (Casablanca). Prix en dirhams indicatif. Abonnement de la boutique, publicité et commissions des influenceurs à la charge du client.</div></section>'''


def build():
    pages = [cover(), guide()]
    n = 3
    for k in range(0, 30, 3):
        cards = "".join(card(i + 1, P[i]) for i in range(k, k + 3))
        pages.append(f'<section class="page">{head(f"Produits {k + 1} à {k + 3}")}{cards}<div class="foot"><span>Fourchettes indicatives, à vérifier chez le fournisseur</span><span>{n}</span></div></section>')
        n += 1
    pages.append(last())
    return f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Catalogue LLC Facile – 30 produits tendance</title><style>{CSS}</style></head><body>{"".join(pages)}</body></html>'


if __name__ == "__main__":
    src = os.path.join(HERE, "catalogue.html")
    open(src, "w", encoding="utf-8").write(build())
    out = os.path.join(HERE, "Catalogue LLC Facile 30 produits tendance.pdf")
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 794, "height": 1123})
        pg.goto("file://" + src)
        pg.wait_for_timeout(300)
        pg.pdf(path=out, width="210mm", height="297mm", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
        for k in (0, 1, 2, 11, 12):
            pg.locator(".page").nth(k).screenshot(path=f"/tmp/cat-{k}.png")
        b.close()
    print("ok", out)
