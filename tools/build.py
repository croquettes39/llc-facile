#!/usr/bin/env python3
"""Génère les pages du site LLC Facile en français, darija (ar) et anglais.

Usage : python3 tools/build.py   (depuis la racine du dépôt)
Le contenu est dans tools/content_fr.py, content_ar.py, content_en.py.
Les pages légales (cgv.html, mentions-legales.html, confidentialite.html) sont écrites à la main, en français.
"""
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content_fr import T as FR  # noqa: E402
from content_ar import T as AR  # noqa: E402
from content_en import T as EN  # noqa: E402

SITE = "https://llcfacile.com"
HREFLANG = {"fr": "fr", "ar": "ar-MA", "en": "en"}  # darija = arabe du Maroc
LANGS = {"fr": FR, "ar": AR, "en": EN}
PREFIX = {"fr": "", "ar": "/ar", "en": "/en"}
# clé de page -> chemin (sans préfixe de langue)
SLUGS = {
    "fr": {"home": "/", "c_fr": "/creer-llc-depuis-la-france", "c_tn": "/creer-llc-depuis-la-tunisie", "notfound": "/404", "c_be": "/creer-llc-depuis-la-belgique", "c_ch": "/creer-llc-depuis-la-suisse", "c_ma": "/creer-llc-depuis-le-maroc", "benefits": "/avantages", "how": "/comment-ca-marche", "pricing": "/tarifs", "faq": "/faq", "order": "/commander", "contact": "/contact", "partners": "/apporteurs", "partner_space": "/espace-apporteur", "finalize": "/finaliser", "services": "/paiements", "apply": "/devenir-apporteur", "paid": "/paiement-confirme", "track": "/suivi", "of_ultimate": "/offre-ultimate", "of_ultimate_launch": "/offre-ultimate-launch", "of_premium": "/offre-premium", "uk": "/societe-royaume-uni", "gc": "/gestion-conciergerie", "cmp": "/comparatif-sarl-maroc-llc", "nm": "/offre-nouveau-mexique", "team": "/notre-equipe"},
    "ar": {"home": "/", "benefits": "/avantages", "how": "/comment-ca-marche", "pricing": "/tarifs", "faq": "/faq", "order": "/commander", "contact": "/contact", "finalize": "/finaliser", "services": "/paiements", "paid": "/paiement-confirme", "track": "/suivi", "of_ultimate": "/offre-ultimate", "of_ultimate_launch": "/offre-ultimate-launch", "of_premium": "/offre-premium", "uk": "/societe-royaume-uni", "gc": "/gestion-conciergerie", "nm": "/offre-nouveau-mexique"},
    "en": {"home": "/", "benefits": "/benefits", "how": "/how-it-works", "pricing": "/pricing", "faq": "/faq", "order": "/order", "contact": "/contact", "finalize": "/finalize", "services": "/payments", "paid": "/payment-confirmed", "track": "/tracking", "of_ultimate": "/offer-ultimate", "of_ultimate_launch": "/offer-ultimate-launch", "of_premium": "/offer-premium", "uk": "/uk-company", "gc": "/property-manager-app", "nm": "/new-mexico-offer"},
}
NAV = ["benefits", "how", "pricing", "faq", "contact"]
# Pages « détail de l'offre » (8 déc. 2026) : une par formule, avec sa présentation PDF (sources : tools/brochure/offres/)
OFFERS = {"of_ultimate": "ultimate", "of_ultimate_launch": "ultimate_launch", "of_premium": "premium"}
OFFER_OF = {v: k for k, v in OFFERS.items()}
OFFER_PDF = {"ultimate": "/documents/offre-ultimate-llc-facile.pdf", "ultimate_launch": "/documents/offre-ultimate-launch-llc-facile.pdf", "premium": "/documents/offre-premium-llc-facile.pdf"}
# pages qui n'existent qu'en français (pas de version darija / anglaise)
COUNTRIES = ["c_ma", "c_tn", "c_fr", "c_be", "c_ch"]
# noms des pays dans le menu (les pages pays sont en français)
COUNTRY_NAMES = {"en": {"c_ma": "Morocco", "c_tn": "Tunisia", "c_fr": "France", "c_be": "Belgium", "c_ch": "Switzerland"},
                 "ar": {"c_ma": "المغرب", "c_tn": "تونس", "c_fr": "فرنسا", "c_be": "بلجيكا", "c_ch": "سويسرا"}}
# menu : groupes déroulants
MENU_INFO = ["team", "how", "faq", "contact"]
FR_ONLY = {"partners", "partner_space", "apply", "notfound", "cmp", "team"} | set(COUNTRIES)
# pages privées : pas dans le sitemap, balise noindex
NOINDEX = {"partner_space", "finalize", "services", "paid", "track", "notfound"}
APPORTEUR_URL = "https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-apporteur"
PARTNER_PDF = "/documents/dossier-apporteur-affaires-llc-facile.pdf"
WA_MA = "212663285119"
WA_FR = "33780803130"
CONTACT_URL = "https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-contact"
FUNCTION_URL = "https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-commande"
SUIVI_URL = "https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-suivi"
# (EUR, MAD, CHF) — MAD et CHF : conversions arrondies, indicatives
PRICES = {"ultimate": (499, 5390, 479), "ultimate_launch": (699, 7590, 669), "premium": (999, 10850, 959)}
# Anciennes formules (dossiers déjà enregistrés, plus proposées) : basic = Basic 299 €, retirée le 4 déc. 2026
# Valeur si achetée séparément : Premium = Ultimate Launch (699) + maintenance et comptabilité (690)
PLAN_VALUE = {"premium": tuple(a + b for a, b in zip((699, 7590, 669), (690, 7490, 659)))}
PLAN_NAMES = {"basic": "Basic", "ultimate": "Ultimate", "ultimate_launch": "Ultimate Launch", "premium": "Premium", "ultimate_nm": "Ultimate Nouveau-Mexique", "launch_nm": "Ultimate Launch Nouveau-Mexique", "premium_nm": "Premium Nouveau-Mexique"}
# Offre spéciale fin d'année (7 déc. 2026) : Ultimate créée au Nouveau-Mexique, 399 € au lieu de 499 € (remis à 399 € le 11 déc. 2026 ; 299 € du 9 au 11 déc.), jusqu'au 31/12/2026.
# Mêmes montants dans llcfacile-commande / -apporteur / -stripe. Masquée côté navigateur après la date (data-until) et refusée par le serveur.
PROMO_NM = (399, 4310, 385)
# 12 déc. 2026 (demandé par Sandra) : aussi Ultimate Launch (549 € au lieu de 699 €) et Premium (799 € au lieu de 999 €) au Nouveau-Mexique, jusqu'au 31/12.
# Paiement en une fois seulement (pas de paiement en 2 fois sur ces prix). Clé de formule -> (prix promo, formule Wyoming correspondante)
PROMO_NM_ALL = {"ultimate_nm": (PROMO_NM, "ultimate"), "launch_nm": ((549, 5930, 525), "ultimate_launch"), "premium_nm": ((799, 8630, 765), "premium")}
PROMO_UNTIL = "2026-12-31"
COMPTA_UNTIL = "2027-03-09"
COMPTA_PDF = "/documents/ma-compta-llc-facile.pdf"  # brochure « Ma compta » (tools/brochure/ma-compta/)  # application « Ma compta » offerte 1 an pour les souscriptions jusqu'à cette date incluse
ITIN = (249, 2690, 239)
# Offre « Société au Royaume-Uni » (Ltd), 10 déc. 2026 : tout compris (frais Companies House 100 £ inclus), commande sur WhatsApp
UK_PRICE = (349, 3790, 335)
UK_PDF = "/documents/societe-royaume-uni-llc-facile.pdf"  # brochure (tools/brochure/royaume-uni/make_pdf.py)
# Paiement en 2 fois (sur demande, par WhatsApp) : (1re partie à la commande, solde avant la livraison de la boutique) — décidé le 5 déc. 2026
SPLIT = {"ultimate_launch": ((350, 3800, 335), (349, 3790, 334)), "premium": ((500, 5430, 480), (499, 5420, 479)), "premium_nm": ((400, 4320, 383), (399, 4310, 382))}
# 12 déc. 2026 (demandé par Sandra) : -10 % si la formule est payée en une fois (formules de plus de 600 € qui peuvent se payer en 2 fois)
# Mêmes montants dans llcfacile-commande / -apporteur / -stripe (REMISE). Liens Stripe STRIPE_LINK_<FORMULE>_REMISE.
REMISE_ONCE = {"ultimate_launch": (629, 6830, 602), "premium": (899, 9770, 863), "premium_nm": (719, 7770, 689)}
RENEW = (290, 3150, 279)
# Liens Stripe de la page « paiements » (services hors formulaire : années suivantes, options)
LINK_RENEW = "https://buy.stripe.com/4gMeVf3sh2Ys4HWePM5J60t"
LINK_ITIN = "https://buy.stripe.com/00w00l1k96aEb6kazw5J60s"
# Options comptables (comptable partenaire, sur demande)
COMPTA = {"compta": (690, 7490, 659), "assoc": (990, 10750, 949), "rdv": (120, 1300, 115)}

e = html.escape


def url(lang, key):
    p = PREFIX[lang] + SLUGS[lang][key]
    return p if p == "/" else p.rstrip("/") if not p.endswith("/") or p == "/ar/" else p


def href(lang, key):
    p = PREFIX[lang] + SLUGS[lang][key]
    if p in ("/ar/", "/en/"):
        return p
    return p if p == "/" else p.rstrip("/")


def money(eur, mad, chf, lang, plus=False, per=""):
    s = "+ " if plus else ""
    de = f"{s}{eur:,} €{per}".replace(",", " ")
    dm = f"{s}{mad:,} MAD{per}".replace(",", " ")
    dc = f"{s}{chf:,} CHF{per}".replace(",", " ")
    first = dm if lang == "ar" else de
    return f'<span class="price" data-eur="{e(de)}" data-mad="{e(dm)}" data-chf="{e(dc)}">{e(first)}</span>'


def wa_link(num, text):
    from urllib.parse import quote
    return f"https://wa.me/{num}?text={quote(text)}"


CHECK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"></path></svg>'
ARROW = '<svg class="arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>'
CHAT = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"></path></svg>'
ICONS = {
    "card": '<rect x="2" y="5" width="20" height="14" rx="2"></rect><path d="M2 10h20M6 15h4"></path>',
    "bank": '<path d="M3 10l9-6 9 6M5 10v8M19 10v8M9 10v8M15 10v8M3 20h18"></path>',
    "globe": '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"></path>',
    "shield": '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"></path>',
    "coin": '<path d="M12 2v20M17 6H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6"></path>',
    "mail": '<path d="M4 6h16v12H4zM4 8l8 5 8-5"></path>',
    "star": '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"></path>',
    "doc": '<path d="M4 4h16v16H4zM8 9h8M8 13h8M8 17h5"></path>',
    "phone": '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.8 2z"></path>',
}


def icon(name):
    return f'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>'


# ---------------------------------------------------------------- mise en page
# Bannières partenaires (assets/bannieres.js) : une bannière différente à chaque page, vues et clics comptés
# (statistiques de l'admin). Pas sur les pages de commande, de paiement, de suivi ni sur l'espace apporteur.
NO_ADS = {"order", "finalize", "services", "paid", "track", "partner_space", "apply", "notfound"}
AD_LBL = {"fr": "Partenaire", "ar": "شريك", "en": "Partner"}


def ad_band(lang, key):
    if key in NO_ADS:
        return ""
    return f'''<section class="ad-band" hidden><div class="wrap"><p class="ad-lbl">{AD_LBL[lang]}</p><div class="ad-slot" id="ad-slot"></div></div></section>
<script src="/assets/bannieres.js?v=6" defer></script>'''


def layout(lang, key, title, desc, body, extra_head=""):
    t = LANGS[lang]
    d = "rtl" if lang == "ar" else "ltr"
    canon = SITE + href(lang, key)
    if key in FR_ONLY:
        alts = ""
    else:
        alts = "".join(f'<link rel="alternate" hreflang="{HREFLANG[l]}" href="{SITE}{href(l, key)}">\n' for l in LANGS)
        alts += f'<link rel="alternate" hreflang="x-default" href="{SITE}{href("fr", key)}">'
    nav = menu_html(lang, key)
    langs = "".join(
        f'<a href="{href(l, key if (key not in FR_ONLY or l == "fr") else "home")}" hreflang="{l}" lang="{l}"{" aria-current=true" if l == lang else ""}>{n}</a>'
        for l, n in (("fr", "FR"), ("ar", "دارجة"), ("en", "EN")))
    fonts = "family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700"
    if lang == "ar":
        fonts += "&family=Noto+Kufi+Arabic:wght@400;600;700"
    if key not in NO_ADS:  # polices de la bannière Jenny (bannieres.js)
        fonts += "&family=Great+Vibes&family=Cormorant+Garamond:wght@500;600;700"
    og_locale = {"fr": "fr_FR", "ar": "ar_MA", "en": "en_US"}[lang]
    # image d'aperçu des liens (WhatsApp, Facebook) : og/<lang>-<page>.jpg (tools/og/make_og.py), sinon hero.jpg
    _og = f"og/{lang}-{key}.jpg"
    og_img = (f'<meta property="og:image" content="{SITE}/{_og}?v=2">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">'
              if os.path.exists(os.path.join(ROOT, _og)) else f'<meta property="og:image" content="{SITE}/hero.jpg">')
    legal = "".join(f'<a href="/{p}">{e(n)}</a>' for p, n in t["legal_links"])
    legal += f'<a href="/compta/">{e(t["compta_app"]["app_title"])}</a>'
    legal += f'<a href="/espace-apporteur" hreflang="fr">{e(PARTNER_LBL[lang])}</a>'
    footnav = "".join(f'<a href="{href(lang, k)}">{e(t["nav"][k])}</a>' for k in ["home"] + NAV + ["order"])
    return f'''<!doctype html>
<html lang="{lang}" dir="{d}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{canon}">
{alts}
<meta property="og:type" content="website">
<meta property="og:site_name" content="LLC Facile">
<meta property="og:locale" content="{og_locale}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{canon}">
{og_img}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B1A33">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?{fonts}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=56">
{breadcrumb_ld(lang, key, title)}{extra_head}
</head>
<body>
<a class="sr" href="#main">{e(t["skip"])}</a>
<header class="top">
<div class="wrap">
<a class="logo" href="{href(lang, "home")}" aria-label="LLC Facile">
<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#D4A63A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"></rect><path d="M7.5 12.5l3 3 6-7"></path></svg>
<span><span class="l">LLC</span><span class="w">Facile</span><span class="c">.com</span></span>
</a>
<button class="burger" type="button" aria-expanded="false" aria-controls="menu">{e(t["menu"])}</button>
<nav class="menu" id="menu" aria-label="{e(t["menu"])}">
{nav}
<a class="app" href="/compta/" title="{e(t["compta_app"]["app_title"])}">{APP_ICON}<span>Ma compta</span></a>
<a class="app ap" href="/espace-apporteur" hreflang="fr" title="{e(PARTNER_LBL[lang])}"{" aria-current=page" if key == "partner_space" else ""}>{PARTNER_ICON}<span>{e(PARTNER_SHORT[lang])}</span></a>
<a class="cta" href="{href(lang, "order")}"{" aria-current=page" if key == "order" else ""}>{e(t["nav"]["order"])}</a>
<div class="langs" aria-label="Langue / Language">{langs}</div>
</nav>
</div>
</header>
<main id="main">
{body}
{ad_band(lang, key)}
</main>
<footer class="foot">
<div class="wrap">
<div class="cols">
<strong style="font-family:'Space Grotesk',sans-serif;font-size:16px;color:#0E1B2C">LLC Facile</strong>
<nav aria-label="{e(t["footer_nav"])}">{footnav}</nav>
<nav aria-label="{e(t["legal"])}">{legal}</nav>
</div>
{paybadge(lang, "paybadge pb-foot")}{country_links(lang)}<p>{e(t["contact_line"])} <a href="mailto:contact@llcfacile.com">contact@llcfacile.com</a> · WhatsApp <span class="price">+212 6 63 28 51 19</span> · <span class="price">+33 7 80 80 31 30</span></p>
<p class="legal">{e(t["disclaimer"])}</p>
</div>
</footer>
{chat_widget(lang)}
<script src="/assets/lea.js?v=26" defer></script>
<script src="/assets/site.js?v=19" defer></script>
</body>
</html>
'''


# ---------------------------------------------------------------- menu
# Bouton « Partenaires » du menu et lien du pied de page vers l'espace apporteur (15 déc. 2026, demandé par Sandra)
PARTNER_LBL = {"fr": "Espace partenaire (apporteurs)", "ar": "فضاء الشركاء", "en": "Partner area"}
PARTNER_SHORT = {"fr": "Partenaires", "ar": "الشركاء", "en": "Partners"}
PARTNER_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"></path><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.7.8 2.8 2.5 3 5.2"></path></svg>'
APP_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2.5"></rect><path d="M9 7h6M9 11h6M9 15h3"></path></svg>'
CHEVRON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>'


def country_name(lang, k):
    return LANGS["fr"]["countries"][k]["name"] if lang == "fr" else COUNTRY_NAMES[lang][k]


def menu_html(lang, key):
    """Avantages · Offres ▾ (formules + pays) · Infos ▾ (comment ça marche, FAQ, contact, apporteurs)."""
    t = LANGS[lang]
    cur = lambda k: " aria-current=page" if k == key or (k == "partners" and key == "apply") else ""

    def link(k, label=None):
        hl = ' hreflang="fr"' if lang != "fr" and k in FR_ONLY else ""
        return f'<a href="{href("fr" if k in FR_ONLY else lang, k)}"{hl}{cur(k)}>{e(label or t["nav"][k])}</a>'

    def group(gid, label, keys, inner):
        on = " cur" if key in keys or (key == "apply" and "partners" in keys) else ""
        return (f'<div class="dd"><button type="button" class="dd-b{on}" aria-expanded="false" aria-controls="dd-{gid}">{e(label)} {CHEVRON}</button>'
                f'<div class="dd-p" id="dd-{gid}">{inner}</div></div>')

    offers = link("pricing", t["nav"]["plans"]) + "".join(f'<a class="dd-sub" href="{href(lang, ok)}"{cur(ok)}>{e(t["pricing"]["plans"][pk]["name"])}</a>' for ok, pk in OFFERS.items()) + f'<a class="dd-sub" href="{href(lang, "nm")}"{cur("nm")} data-until="{PROMO_UNTIL}">{e(t["nav"]["nm"])}</a>' + f'<a class="dd-sub" href="{href(lang, "uk")}"{cur("uk")}>{e(t["nav"]["uk"])}</a>' + f'<a class="dd-sub" href="{href(lang, "gc")}"{cur("gc")}>{e(t["nav"]["gc"])}</a>' + f'<a class="dd-sub" href="{href("fr", "cmp")}"{' hreflang="fr"' if lang != "fr" else ""}{cur("cmp")}>{e(t["nav"]["cmp"])}</a>' + f'<span class="dd-h">{e(t["nav"]["countries"])}</span>' + "".join(link(k, country_name(lang, k)) for k in COUNTRIES)
    info = "".join(link(k) for k in MENU_INFO)
    return (link("benefits") + group("offres", t["nav"]["offers"], ["pricing", "nm", "uk", "gc", "cmp"] + COUNTRIES + list(OFFERS), offers)
            + group("infos", t["nav"]["info"], MENU_INFO, info))


def breadcrumb_ld(lang, key, title):
    if key in ("home", "notfound") or key in NOINDEX:
        return ""
    t = LANGS[lang]
    items = [{"@type": "ListItem", "position": 1, "name": t["crumb_home"], "item": SITE + href(lang, "home")}]
    if key in COUNTRIES or key in OFFERS or key in ("uk", "gc", "cmp", "nm"):
        items.append({"@type": "ListItem", "position": 2, "name": t["nav"]["plans"], "item": SITE + href(lang, "pricing")})
    items.append({"@type": "ListItem", "position": len(items) + 1, "name": title.split(" – ")[0], "item": SITE + href(lang, key)})
    return f'<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items}, ensure_ascii=False)}</script>\n'


# ---------------------------------------------------------------- blocs
def paybadge(lang, cls="paybadge"):
    """Visuel « Stripe · Visa, Mastercard, Maestro, American Express » (paiement sécurisé), fond transparent ;
    version claire (paiement-stripe-clair.png) sur les fonds sombres (sous les formules)."""
    b = LANGS[lang]["paybadge"]
    img = "paiement-stripe-clair.png" if "pb-plans" in cls else "paiement-stripe.png"
    return f'<div class="{cls}"><img src="/assets/img/{img}?v=4" width="593" height="188" alt="{e(b["alt"])}" loading="lazy" decoding="async"><span>{e(b["t"])}</span></div>'


def cta_band(lang):
    t = LANGS[lang]
    c = t["cta"]
    return f'''<section class="band"><div class="wrap">
<div class="ctaband">
<div style="flex:1 1 420px"><h2>{e(c["title"])}</h2><p>{e(c["text"])}</p></div>
<div class="row">
<a class="btn btn-gold" href="{href(lang, "order")}">{e(t["nav"]["order"])} {ARROW}</a>
<a class="btn btn-wa" href="{wa_link(WA_MA, t["wa_text"])}" target="_blank" rel="noopener">{CHAT}<span class="wa">{e(c["wa_ma"])}<small>+212 6 63 28 51 19</small></span></a>
<a class="btn btn-navy" href="{wa_link(WA_FR, t["wa_text"])}" target="_blank" rel="noopener">{CHAT}<span class="wa">{e(c["wa_fr"])}<small>+33 7 80 80 31 30</small></span></a>
</div>
</div>
</div></section>'''


def page_head(kicker, title, lead, dark=False):
    return f'''<section class="band {"dark" if dark else "white"}" style="padding-bottom:48px"><div class="wrap"><div class="head" style="margin-bottom:0">
<span class="kicker">{e(kicker)}</span><h1>{e(title)}</h1><p class="lead">{e(lead)}</p></div></div></section>'''


def benefits_grid(lang, limit=None):
    items = LANGS[lang]["benefits"]["items"][:limit] if limit else LANGS[lang]["benefits"]["items"]
    return '<div class="grid">' + "".join(
        f'<article class="card">{icon(i["icon"])}<h3>{e(i["t"])}</h3><p>{e(i["d"])}</p></article>' for i in items) + "</div>"


def steps_grid(lang, detail=False):
    items = LANGS[lang]["how"]["steps"]
    out = '<ol class="grid" style="list-style:none;margin:0;padding:0">'
    for n, s in enumerate(items, 1):
        extra = f'<p>{e(s["more"])}</p>' if detail else ""
        out += f'<li class="card"><span class="num">0{n}</span><h3>{e(s["t"])}</h3><p>{e(s["d"])}</p>{extra}</li>'
    return out + "</ol>"


def was(k, lang):
    """Prix barré (valeur si achetée séparément) + économie, pour les formules de PLAN_VALUE."""
    if k not in PLAN_VALUE:
        return ""
    p = LANGS[lang]["pricing"]
    v, n = PLAN_VALUE[k], PRICES[k]
    eco = tuple(a - b for a, b in zip(v, n))
    return f'<div class="was"><span>{e(p["was_t"])}</span> <del>{money(*v, lang)}</del><span class="save">{e(p["save_t"])} {money(*eco, lang)}</span></div>'


def split(k, lang):
    """Mention « ou en 2 fois » (Ultimate Launch et Premium)."""
    if k not in SPLIT:
        return ""
    p = LANGS[lang]["pricing"]
    a, b = SPLIT[k]
    once = f'<div class="once">💳 <b>{e(p["once_t"])}</b> {money(*REMISE_ONCE[k], lang)} <span>{e(p["once_e"])}</span></div>' if k in REMISE_ONCE else ""
    return once + f'<div class="split"><b>{e(p["split_t"])}</b>{money(*a, lang)} {e(p["split_m"])} {money(*b, lang)} {e(p["split_e"])}</div>'


def promo_band(lang, compact=False):
    w = LANGS[lang]["promo_nm"]
    pts = "".join(f'<li>{CHECK.format(c="#0E1B2C")}<span>{e(x)}</span></li>' for x in w["points"])
    rows = "".join(f'''<a class="nm-row" href="{href(lang, "order")}?formule={k}"><span class="nm-n">{e(w["names"][k])}</span><span class="nm-p"><del>{money(*PRICES[base], lang)}</del><b>{money(*pr, lang)}</b></span></a>''' for k, (pr, base) in PROMO_NM_ALL.items())
    return f'''<section class="nm-band{" nm-compact" if compact else ""}" data-until="{PROMO_UNTIL}"><div class="wrap"><div class="nm-box">
<div class="nm-l"><span class="nm-tag">{e(w["tag"])}</span><h2>{e(w["title"])}</h2><p>{e(w["lead"])}</p><ul class="feat">{pts}</ul></div>
<div class="nm-r"><div class="nm-rows">{rows}</div>
<a class="btn" href="{href(lang, "nm")}">{e(LANGS[lang]["nm_page"]["band_more"])} {ARROW}</a><p class="nm-until">{e(w["until"])}</p></div>
</div></div></section>
'''


def pay_band(lang, compact=False):
    """Paiement en une fois (-10 %) ou en 2 fois : bandeau mis en avant (12 déc. 2026, demandé par Sandra)."""
    w = LANGS[lang]["paybox"]
    t = LANGS[lang]
    nm = LANGS[lang]["promo_nm"]["names"]
    name = lambda k: nm[k] if k.endswith("_nm") else t["pricing"]["plans"][k]["name"]
    base = {"ultimate_launch": PRICES["ultimate_launch"], "premium": PRICES["premium"], "premium_nm": PROMO_NM_ALL["premium_nm"][0]}
    once = "".join(f'''<li data-until="{PROMO_UNTIL if k.endswith("_nm") else "2099-12-31"}"><span class="pb-n">{e(name(k))}</span><span class="pb-p"><del>{money(*base[k], lang)}</del><b>{money(*REMISE_ONCE[k], lang)}</b></span></li>''' for k in REMISE_ONCE)
    two = "".join(f'''<li data-until="{PROMO_UNTIL if k.endswith("_nm") else "2099-12-31"}"><span class="pb-n">{e(name(k))}</span><span class="pb-p"><b>{money(*SPLIT[k][0], lang)}</b><small>+ {money(*SPLIT[k][1], lang)}</small></span></li>''' for k in SPLIT)
    return f'''<section class="pay-band{" pb-compact" if compact else ""}"><div class="wrap">
<div class="head" style="margin-bottom:18px"><span class="kicker">{e(w["k"])}</span><h2>{e(w["title"])}</h2><p class="lead">{e(w["lead"])}</p></div>
<div class="pb-grid">
<article class="pb-card pb-gold"><span class="pb-tag">-10 %</span><h3>{e(w["once_t"])}</h3><p>{e(w["once_d"])}</p><ul>{once}</ul></article>
<article class="pb-card"><span class="pb-tag pb-navy">2×</span><h3>{e(w["two_t"])}</h3><p>{e(w["two_d"])}</p><ul>{two}</ul></article>
</div>
<p class="pb-note">{e(w["note"])} <a href="{href(lang, "order")}">{e(w["cta"])} {ARROW}</a></p>
</div></section>
'''


def uk_band(lang, compact=False):
    """Encart « Nouveau : société au Royaume-Uni » (accueil + tarifs), lien vers la page de l'offre (10 déc. 2026)."""
    u = LANGS[lang]["uk"]
    b = u["band"]
    pts = "".join(f'<li>{CHECK.format(c="#D4A63A")}<span>{e(x)}</span></li>' for x in b["points"])
    return f'''<section class="uk-band{" uk-compact" if compact else ""}"><div class="wrap"><div class="uk-box">
<div class="uk-l"><span class="uk-tag">{e(b["tag"])}</span><h2>{e(b["title"])}</h2><p>{e(b["lead"])}</p><ul class="feat">{pts}</ul></div>
<div class="uk-r"><div class="uk-price"><b>{money(*UK_PRICE, lang)}</b><small>{e(u["all_in"])}</small></div>
<a class="btn btn-gold" href="{href(lang, "uk")}">{e(b["cta"])} {ARROW}</a></div>
</div></div></section>
'''


def compta_band(lang, compact=False, v=None):
    """Bandeau « Ma compta » : application offerte 1 an (souscriptions jusqu'à COMPTA_UNTIL)."""
    w = v or LANGS[lang]["compta_app"]
    pts = "".join(f'<li>{CHECK.format(c="#D4A63A")}<span>{e(x)}</span></li>' for x in w["points"])
    return f'''<section class="ca-band{" ca-compact" if compact else ""}" data-until="{COMPTA_UNTIL}"><div class="wrap"><div class="ca-box">
<div class="ca-txt"><span class="ca-tag">{e(w["tag"])}</span><h2>{e(w["title"])}</h2><p>{e(w["lead"])}</p><ul class="feat">{pts}</ul>
<div class="ca-btns"><a class="btn" href="{href(lang, "order")}">{e(w["cta"])} {ARROW}</a><a class="btn ca-dl" href="{COMPTA_PDF}" download>{e(w["dl"])}</a></div><p class="ca-until">{e(w["until"])}</p><p class="ca-open">{e(w["already"])} <a href="/compta/">{e(w["open"])} {ARROW}</a></p></div>
<div class="ca-img"><span class="ca-badge">{e(w["badge"])}</span><img src="/assets/img/ma-compta-apercu.webp" width="1600" height="940" loading="lazy" decoding="async" alt="{e(w["alt"])}"></div>
</div></div></section>
'''


# Application « Gestion Conciergerie » (22 déc. 2026, demandée par Sandra). Textes des fonctions : tools/brochure/gestion-conciergerie/textes.py (les mêmes que la brochure), textes du site : T["gc"].
CONC_UNTIL = "2027-03-31"
GC_PDF = {"fr": "/documents/gestion-conciergerie-francais.pdf?v=2", "ar": "/documents/gestion-conciergerie-darija.pdf?v=2", "en": "/documents/gestion-conciergerie-anglais.pdf?v=2"}
sys.path.insert(0, os.path.join(ROOT, "tools", "brochure", "gestion-conciergerie"))
from textes import T as GC  # noqa: E402
# Offre -30 % agences immobilières et conciergeries (24 déc. 2026, demandée par Sandra) : prix et textes dans tools/brochure/agences-conciergeries/offre30.py (les mêmes que la brochure). Demande sur WhatsApp : liens Stripe à -30 % pas encore créés.
sys.path.insert(0, os.path.join(ROOT, "tools", "brochure", "agences-conciergeries"))
from offre30 import PRIX30, NOMS as NOMS30, O as O30, SITE30  # noqa: E402


def gc_img(lang, name, alt="", lazy=True):
    return f'<img class="gc-tel" src="/assets/img/gc/{lang}-{name}.webp?v=1" width="468" height="960" alt="{e(alt)}"{' loading="lazy" decoding="async"' if lazy else ""}>'


def gc_demo(lang):
    return f"/conciergerie/?demo&amp;l={lang}"


def gc_prix30(lang):
    """Les 6 prix à -30 % (Wyoming, Nouveau-Mexique jusqu'au 31/12/2026) et ce que contient chaque formule."""
    o, x = O30[lang], SITE30[lang]
    out = ""
    for et in ("wy", "nm"):
        cartes = ""
        for k, v in PRIX30[et].items():
            hi = k == "ultimate_launch"
            nom = f"{NOMS30[k]} {o[et]}"
            cartes += f'''<article class="g30{" hi" if hi else ""}"><span class="g30-r">{e(o["rec"]) if hi else ""}</span><h4><bdi>{NOMS30[k]}</bdi></h4><b class="g30-p">{money(v[3], v[4], v[5], lang)}</b><span>{e(o["au"])} <del>{money(v[0], v[1], v[2], lang)}</del></span><p>{e(o["d"][k])}</p><a class="btn{"" if hi else " btn-gold"}" href="{wa_link(WA_MA, x["wa"].format(nom))}" target="_blank" rel="noopener">{e(x["cta"])}</a></article>'''
        fin = f' data-until="{PROMO_UNTIL}"' if et == "nm" else ""
        out += f'''<div{fin}><h3 class="g30-t">{e(o[et])}</h3><p class="g30-s">{e(o[et + "p"])}</p><div class="g30-g">{cartes}</div></div>'''
    return out


# WebOrion (30 déc. 2026, demandé par Sandra) : le site et les applications, sans la LLC
WEBORION = "https://weborion.online"
WO = {
    "fr": ("Vous voulez seulement le site et les applications, sans LLC ?", "WebOrion crée votre site internet, votre application de gestion et votre application comptable, sans société américaine. Avec nos offres Ultimate Launch et Premium, vous avez le site et la LLC.", "Voir WebOrion"),
    "ar": ("باغي غير الموقع والتطبيقات، بلا LLC؟", "WebOrion كيصاوب ليك الموقع ديالك، تطبيق التسيير وتطبيق الحسابات، بلا شركة أمريكية. ومع العروض ديالنا Ultimate Launch و Premium، كيكون عندك الموقع والـ LLC.", "شوف WebOrion"),
    "en": ("Only want the website and the apps, without an LLC?", "WebOrion builds your website, your management app and your bookkeeping app, without a US company. With our Ultimate Launch and Premium offers, you get the website and the LLC.", "Visit WebOrion"),
}


def wo_band(lang):
    """Encart WebOrion : pour ceux qui ne veulent pas de LLC (accueil, tarifs, page Gestion Conciergerie)."""
    h, p, c = WO[lang]
    return f'''<section class="band" style="padding-top:28px;padding-bottom:28px"><div class="wrap"><article class="card soft"><h2 style="font-size:24px">{e(h)}</h2><p>{e(p)}</p><div class="row" style="margin-top:18px"><a class="btn btn-gold" href="{WEBORION}" target="_blank" rel="noopener">{e(c)} {ARROW}</a></div></article></div></section>
'''


# Avis (31 déc. 2026, envoyés par Sandra) : mots des clients, seule la ponctuation est corrigée.
# Katia est partenaire rémunérée (code KATIA) : la mention sous son nom doit rester.
AVIS = {
    "fr": ("Avis", "Ils nous ont fait confiance", "5 étoiles sur 5", "", [
        ("Merci à votre équipe pour votre travail. Maintenant, j'ai de vrais outils pour attirer mes clients.", "Mohamed", ""),
        ("Merci Sandra et son équipe. Ma boutique est fantastique et j'ai hâte de mettre en avant ma LLC.", "Katia", "Partenaire rémunérée de LLC Facile")]),
    "ar": ("آراء", "ناس دارو فينا الثقة", "5 نجوم على 5", "مترجم من الفرنسية", [
        ("شكرا للفريق ديالكم على الخدمة. دابا عندي أدوات ديال بصح باش نجيب الكليان ديالي.", "Mohamed", ""),
        ("شكرا Sandra والفريق ديالها. المتجر ديالي رائع ومتشوقة نبيّن الـ LLC ديالي.", "Katia", "شريكة كتاخد عمولة مع LLC Facile")]),
    "en": ("Reviews", "They trusted us", "5 out of 5 stars", "Translated from French", [
        ("Thank you to your team for your work. Now I have real tools to attract my clients.", "Mohamed", ""),
        ("Thank you Sandra and her team. My store is fantastic and I can't wait to showcase my LLC.", "Katia", "Paid partner of LLC Facile")]),
}


AVIS_F = {
    "fr": {"open": "Laisser un avis", "lead": "Vous êtes client ? Dites-nous ce que vous en pensez, en bien ou en moins bien. Votre avis est relu avant d'être publié.", "nom": "Prénom (affiché avec l'avis)", "ville": "Ville ou pays (facultatif)", "email": "E-mail (jamais publié)", "note": "Votre note", "pick": "Choisir", "notes": ["5 étoiles", "4 étoiles", "3 étoiles", "2 étoiles", "1 étoile"], "msg": "Votre avis", "ok_pub": "J'accepte que mon prénom, ma ville et mon avis soient publiés sur llcfacile.com et traduits.", "send": "Envoyer mon avis", "ok": "Merci ! Votre avis est bien envoyé.", "err": "L'envoi n'a pas abouti. Vérifiez les champs et la case à cocher, ou écrivez-nous sur WhatsApp."},
    "ar": {"open": "خلّي رأيك", "lead": "واش نتا كليان ديالنا؟ قول لينا رأيك، مزيان ولا ناقص. كنقراو الرأي قبل ما يتنشر.", "nom": "السمية (كتبان مع الرأي)", "ville": "المدينة ولا البلاد (اختياري)", "email": "الإيميل (عمرو ما كيتنشر)", "note": "النقطة ديالك", "pick": "اختار", "notes": ["5 نجوم", "4 نجوم", "3 نجوم", "جوج نجوم", "نجمة وحدة"], "msg": "الرأي ديالك", "ok_pub": "كنقبل السمية والمدينة والرأي ديالي يتنشرو فـ llcfacile.com ويتترجمو.", "send": "صيفط الرأي ديالي", "ok": "شكرا! الرأي ديالك توصلنا بيه.", "err": "ما تصيفطش. شوف الخانات وعلامة الموافقة، ولا كتب لينا فـ WhatsApp."},
    "en": {"open": "Leave a review", "lead": "Are you a client? Tell us what you think, good or bad. We read every review before publishing it.", "nom": "First name (shown with the review)", "ville": "City or country (optional)", "email": "Email (never published)", "note": "Your rating", "pick": "Choose", "notes": ["5 stars", "4 stars", "3 stars", "2 stars", "1 star"], "msg": "Your review", "ok_pub": "I agree to my first name, city and review being published on llcfacile.com and translated.", "send": "Send my review", "ok": "Thank you! Your review has been sent.", "err": "Your review was not sent. Check the fields and the checkbox, or message us on WhatsApp."},
}


def avis_form(lang):
    """Avis envoyés dans llcfacile.messages (sujet « avis ») : visibles dans l'admin, jamais publiés tout seuls."""
    w = AVIS_F[lang]
    req = ' <span class="req" aria-hidden="true">*</span>'
    ops = f'<option value="">{e(w["pick"])}</option>' + "".join(f'<option value="{5 - i}">{e(x)}</option>' for i, x in enumerate(w["notes"]))
    return f'''<div class="light" style="max-width:820px;margin-top:24px"><button type="button" class="btn btn-navy" id="avis-open" aria-expanded="false" aria-controls="avis-form">{e(w["open"])}</button>
<form class="form" id="avis-form" novalidate hidden style="margin-top:20px" data-endpoint="{CONTACT_URL}" data-lang="{lang}"><fieldset><legend>{e(w["open"])}</legend><p class="hint">{e(w["lead"])}</p>
<div class="hp" aria-hidden="true"><label>Site <input type="text" name="site_url" tabindex="-1" autocomplete="off"></label></div>
<div class="fields">
<div class="f"><label for="a-nom">{e(w["nom"])}{req}</label><input id="a-nom" name="nom" type="text" maxlength="60" required autocomplete="given-name"></div>
<div class="f"><label for="a-ville">{e(w["ville"])}</label><input id="a-ville" name="ville" type="text" maxlength="80"></div>
<div class="f"><label for="a-email">{e(w["email"])}{req}</label><input id="a-email" name="email" type="email" required autocomplete="email"></div>
<div class="f"><label for="a-note">{e(w["note"])}{req}</label><select id="a-note" name="note" required>{ops}</select></div>
<div class="f" style="grid-column:1/-1"><label for="a-msg">{e(w["msg"])}{req}</label><textarea id="a-msg" name="avis" maxlength="1500" required></textarea></div>
</div>
<label style="display:flex;gap:10px;align-items:flex-start;font-size:15px;min-height:44px"><input type="checkbox" name="accord" value="oui" required style="width:22px;height:22px;flex:none;margin:0"><span>{e(w["ok_pub"])}</span></label>
<div class="alert err" id="avis-err" role="alert" tabindex="-1" hidden>{e(w["err"])}</div>
<button class="btn btn-gold" type="submit" style="align-self:flex-start">{e(w["send"])}</button></fieldset></form>
<div class="done" id="avis-ok" hidden tabindex="-1"><b style="font-size:20px">{e(w["ok"])}</b></div></div>'''


def avis_band(lang):
    k, h, alt, note, items = AVIS[lang]
    cards = "".join(f'''<article class="card"><span role="img" aria-label="{e(alt)}" style="color:#B7791F;font-size:22px;letter-spacing:3px">★★★★★</span><p style="font-size:17px;color:var(--ink)">{e(q)}</p><div><b><bdi>{e(n)}</bdi></b>{f'<br><span style="font-size:14px;color:var(--muted)">{e(r)}</span>' if r else ""}</div></article>''' for q, n, r in items)
    fin = f'<p style="margin-top:14px;font-size:14px;color:var(--muted)">{e(note)}</p>' if note else ""
    return f'''<section class="band" id="avis"><div class="wrap"><div class="head"><span class="kicker">{e(k)}</span><h2>{e(h)}</h2></div><div class="grid grid-2">{cards}</div>{fin}{avis_form(lang)}</div></section>
'''


def gc_band(lang, compact=False):
    """Bandeau « Gestion Conciergerie » (accueil et tarifs) : démo sans compte + page de détail."""
    w = LANGS[lang]["gc"]
    pts = "".join(f'<li>{CHECK.format(c="#D4A63A")}<span>{e(x)}</span></li>' for x in w["points"])
    return f'''<section class="ca-band gc-band{" ca-compact" if compact else ""}"><div class="wrap"><div class="ca-box">
<div class="ca-txt"><span class="ca-tag">{e(SITE30[lang]["tag"])}</span><h2>{e(w["title"])}</h2><p>{e(w["lead"])}</p><ul class="feat">{pts}</ul>
<p class="g30-b"><a href="{href(lang, "gc")}#offre">{e(O30[lang]["big"])}</a></p><div class="ca-btns"><a class="btn" href="{gc_demo(lang)}">{e(w["demo"])} {ARROW}</a><a class="btn ca-dl" href="{href(lang, "gc")}">{e(w["more"])}</a></div><p class="ca-until" data-until="{CONC_UNTIL}">{e(GC[lang]["cadeau"])}</p></div>
<div class="gc-duo">{gc_img(lang, "jour", w["alt"])}{gc_img(lang, "photos", w["alt2"])}</div>
</div></div></section>
'''


def plans(lang, dark=True):
    t = LANGS[lang]
    p = t["pricing"]
    out = '<div class="grid" style="align-items:stretch">'
    for k in PRICES:
        pl = p["plans"][k]
        hi = k == "ultimate_launch"
        feats = "".join(f'<li>{CHECK.format(c="#D4A63A" if not hi else "#8A6514")}<span>{e(f)}</span></li>' for f in pl["features"])
        badge = f'<span class="badge">{e(p["popular"])}</span>' if hi else ""
        eur, mad, chf = PRICES[k]
        out += f'''<article class="plan{" hi" if hi else ""}">
<div class="top-l"><h3 style="font-size:24px">{e(pl["name"])}</h3>{badge}</div>
<p class="d">{e(pl["desc"])}</p>
<div class="amount">{money(eur, mad, chf, lang)}<span class="d">{e(p["normal"] if k in REMISE_ONCE else p["once"])}</span></div>{was(k, lang)}{split(k, lang)}
<p class="ca-gift" data-until="{COMPTA_UNTIL}">🎁 {e(t["compta_app"]["gift"])}</p>
<ul class="feat">{feats}</ul>
<a class="more" href="{href(lang, OFFER_OF[k])}">{e(t["offer"]["more"])} {ARROW}</a>
<a class="btn" href="{href(lang, "order")}?formule={k}">{e(p["choose"])} {e(pl["name"])}</a>
</article>'''
    out += "</div>"
    out += paybadge(lang, "paybadge pb-plans")
    out += f'''<div class="extra gold"><div style="flex:1 1 420px;display:flex;flex-direction:column;gap:6px">
<strong style="font-size:17px">{e(p["itin_t"])} {money(*ITIN, lang, plus=True)}</strong><span>{e(p["itin_d"])}</span></div></div>
<div class="extra"><div style="display:flex;flex-direction:column;gap:6px">
<strong style="font-size:17px">{e(p["renew_t"])} {money(*RENEW, lang, per=p["per_year"])}</strong><span>{e(p["renew_d"])}</span></div></div>'''
    c = p["compta"]
    rows = "".join(
        f'<li>{CHECK.format(c="#8A6514")}<span><strong>{e(it["name"])}</strong> {e(it.get("from", ""))}{money(*COMPTA[it["k"]], lang, per=it["per"])}<br>{e(it["d"])}</span></li>'
        for it in c["items"])
    out += f'''<div class="extra"><div style="display:flex;flex-direction:column;gap:10px">
<strong style="font-size:17px">{e(c["t"])}</strong><span>{e(c["lead"])}</span>
<ul class="feat">{rows}</ul>
<span class="hint">{e(c["note"])}</span></div></div>'''
    return out


def cur_toggle(lang, light=False):
    t = LANGS[lang]
    first = "MAD" if lang == "ar" else "EUR"
    b = lambda c, lbl: f'<button type="button" data-cur="{c}" aria-pressed="{"true" if c == first else "false"}">{lbl}</button>'
    return f'<div class="cur{" " if not light else ""}" role="group" aria-label="{e(t["currency"])}">{b("EUR", "EUR €")}{b("MAD", "MAD")}{b("CHF", "CHF")}</div>'


def faq_list(lang, items):
    return "".join(
        f'<details class="faq"{" open" if i == 0 else ""}><summary>{e(q)}</summary><p>{e(a)}</p></details>'
        for i, (q, a) in enumerate(items))


# ---------------------------------------------------------------- pages

LOCK = '<svg width="{w}" height="{w}" viewBox="0 0 24 24" fill="none" stroke="#D4A63A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="2.2"></rect><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path><circle cx="12" cy="15.6" r="1.4"></circle></svg>'


PARTNER_SARL = {"k": "Ce que vous proposez", "title": "Une LLC, c'est une SARL américaine",
    "lead": "Vous proposez la création d'une LLC : c'est exactement comme une SARL, sauf qu'aux États-Unis ça s'appelle une LLC (Limited Liability Company = société à responsabilité limitée). Une vraie société, tout à fait légale, enregistrée officiellement par l'État du Wyoming. Dites-le dès le début de l'appel : vos contacts comprennent tout de suite et voient que c'est sérieux.",
    "points": ["Phrase clé : « Une LLC, c'est une SARL américaine »", "Société officielle, enregistrée par l'État du Wyoming", "Les clients comprennent en une seconde et vous font confiance"]}

PARTNER_COMPTA = {**FR["compta_app"],
    "tag": "Nouvel argument de vente",
    "title": "L'application « Ma compta » offerte à vos clients pendant 1 an",
    "lead": "Jusqu'au 9 mars 2027, chaque client qui souscrit reçoit gratuitement « Ma compta », l'application LLC Facile pour suivre sa comptabilité : ventes, dépenses, factures en photo, dossier complet pour le comptable en un clic. Dites-le pendant l'appel : c'est un vrai plus pour le client, et ça le rassure sur le suivi après la création.",
    "cta": "Voir les formules",
}

def sarl_band(lang, compact=False, v=None):
    """Bandeau « LLC = SARL américaine » (pour que tout le monde comprenne ce qu'est une LLC)."""
    v = v or LANGS[lang]["sarl"]
    pts = "".join(f'<li>{CHECK.format(c="#8A6514")}<span>{e(x)}</span></li>' for x in v["points"])
    if compact:
        return f'''<div class="sarl-box"><span class="sarl-eq">LLC = SARL</span><div><span class="kicker">{e(v["k"])}</span><strong>{e(v["title"])}</strong><p>{e(v["lead"])}</p></div></div>'''
    return f'''<section class="sarl-band"><div class="wrap">
<div class="sarl-eq big">LLC<small>=</small>SARL</div>
<div class="sarl-txt"><span class="kicker">{e(v["k"])}</span><h2>{e(v["title"])}</h2><p class="lead">{e(v["lead"])}</p>
<ul class="sarl-list">{pts}</ul></div>
</div></section>'''

def privacy_band(lang, compact=False):
    """Grand bandeau « confidentialité Wyoming » (très visible), précédé du bandeau SARL."""
    if compact:
        return sarl_band(lang, True) + _privacy_band(lang, True)
    return sarl_band(lang) + _privacy_band(lang)

def _privacy_band(lang, compact=False):
    v = LANGS[lang]["privacy"]
    pts = "".join(f'<li>{CHECK.format(c="#D4A63A")}<span>{e(x)}</span></li>' for x in v["points"])
    if compact:
        return f'''<div class="privacy-box">{LOCK.format(w=44)}<div><span class="kicker">{e(v["k"])}</span><strong>{e(v["title"])}</strong><ul>{pts}</ul><p class="pv-note">{e(v["note"])}</p></div></div>'''
    return f'''<section class="privacy-band"><div class="wrap">
<div class="pv-ico">{LOCK.format(w=96)}</div>
<div class="pv-txt"><span class="kicker">{e(v["k"])}</span><h2>{e(v["title"])}</h2><p class="lead">{e(v["lead"])}</p>
<ul class="pv-list">{pts}</ul><p class="pv-note">{e(v["note"])}</p></div>
</div></section>'''

def p_home(lang):
    t = LANGS[lang]
    h = t["home"]
    if lang == "fr":  # pastilles = liens vers les pages pays
        ckeys = {LANGS["fr"]["countries"][k]["name"]: k for k in COUNTRIES}
        chips = "".join(f'<a class="chip" href="{href("fr", ckeys[c])}">{e(c)}</a>' if c in ckeys else f'<span class="chip">{e(c)}</span>' for c in h["chips"])
    else:
        chips = "".join(f'<span class="chip">{e(c)}</span>' for c in h["chips"])
    ticks = "".join(f'<li>{CHECK.format(c="#8A6514")}{e(x)}</li>' for x in h["ticks"])
    who = "".join(f'''<article class="card soft"><h3 style="font-size:26px">{e(w["t"])}</h3><p style="font-size:16px">{e(w["d"])}</p>
<ul>{"".join(f"<li>{e(x)}</li>" for x in w["list"])}</ul></article>''' for w in h["who"])
    teasers = "".join(f'''<article class="card"><span class="kicker">{e(x["k"])}</span><h3>{e(x["t"])}</h3><p>{e(x["d"])}</p>
<a class="more" href="{href(lang, x["page"])}">{e(x["link"])} {ARROW}</a></article>''' for x in h["teasers"])
    # Vidéo d'accueil retirée le 4 déc. 2026 : elle affichait l'ancienne formule Basic 299 €. À remettre (lang == "fr") quand une nouvelle vidéo sera prête.
    promo = '' if True else """<section class="promo-video" aria-label="Présentation LLC Facile en vidéo"><div class="wrap">
<video class="pv pv-l" muted loop playsinline preload="none" poster="/assets/video/llcfacile-paysage.jpg" data-src="/assets/video/llcfacile-paysage.mp4" width="1280" height="720" aria-label="Vidéo : créez votre LLC au Wyoming avec LLC Facile"></video>
<video class="pv pv-p" muted loop playsinline preload="none" poster="/assets/video/llcfacile-vertical.jpg" data-src="/assets/video/llcfacile-vertical.mp4" width="720" height="1280" aria-label="Vidéo : créez votre LLC au Wyoming avec LLC Facile"></video>
</div><script>(function(){var m=window.matchMedia('(max-width:700px)').matches,v=document.querySelector(m?'.pv-p':'.pv-l');if(!v)return;v.src=v.dataset.src;v.muted=true;var p=v.play();if(p&&p.catch)p.catch(function(){});})();</script></section>
"""
    body = promo + f'''<section class="hero"><div class="wrap">
<div class="txt">
<div class="chips">{chips}</div>
<h1>{e(h["title"])}</h1>
<p class="sarl-pill"><b>{e(t["sarl"]["pill"])}</b> {e(t["sarl"]["pill_d"])}</p>
<p class="lead">{e(h["lead"])}</p>
<div class="row"><a class="btn btn-gold" href="{href(lang, "order")}">{e(t["nav"]["order"])} {ARROW}</a>
<a class="btn btn-line" href="{href(lang, "pricing")}">{e(h["see_prices"])}</a></div>
<ul class="ticks">{ticks}</ul>
</div>
<div class="pic"><img src="/hero.jpg?v=2" width="1200" height="800" fetchpriority="high" alt="{e(h["img_alt"])}"></div>
</div></section>
{promo_band(lang)}{avis_band(lang)}{pay_band(lang)}{swiss_band(lang)}{included_band(lang)}{uk_band(lang)}{compta_band(lang)}{gc_band(lang)}{wo_band(lang)}{privacy_band(lang)}
{home_countries() if lang == "fr" else f"""<section class="band white" style="border-top:0"><div class="wrap">
<div class="head"><span class="kicker">{e(h["who_k"])}</span><h2>{e(h["who_t"])}</h2></div>
<div class="grid grid-2">{who}</div>
<p style="margin-top:24px"><a class="more" href="{href(lang, "benefits")}">{e(h["all_benefits"])} {ARROW}</a></p>
</div></section>"""}
<section class="band white"><div class="wrap">
<div class="head"><span class="kicker">{e(h["more_k"])}</span><h2>{e(h["more_t"])}</h2></div>
<div class="grid">{teasers}</div>
</div></section>
{cta_band(lang)}'''
    ld = {"@context": "https://schema.org", "@type": "ProfessionalService", "name": "LLC Facile", "alternateName": ALT_NAMES, "url": SITE + href(lang, "home"),
          "image": SITE + "/hero.jpg", "email": "contact@llcfacile.com", "telephone": "+212663285119",
          "areaServed": AREAS, "description": t["seo"]["home"][1],
          "parentOrganization": {"@type": "Organization", "name": "Sovereignlife immo SARL", "address": {"@type": "PostalAddress", "addressLocality": "Casablanca", "addressCountry": "MA"}},
          "makesOffer": offers_ld(lang)}
    site = {"@context": "https://schema.org", "@type": "WebSite", "name": "LLC Facile", "alternateName": ALT_NAMES, "url": SITE + "/", "inLanguage": ["fr", "ar", "en"]}
    return body, f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n<script type="application/ld+json">{json.dumps(site, ensure_ascii=False)}</script>'


def home_countries():
    """Accueil (FR) : une carte par pays, vers sa page, + les métiers visés."""
    t = LANGS["fr"]
    w = t["home_countries"]
    cards = "".join(f'''<a class="card cty" href="{href("fr", k)}" title="{e(t["countries"][k]["title"])}"><h3>{e(t["countries"][k]["name"])}</h3><p>{e(t["countries"][k]["card"])}</p><span class="more">{e(w["link"])} {ARROW}</span></a>''' for k in COUNTRIES)
    uses = "".join(f'<span class="chip">{e(u)}</span>' for u in w["uses"])
    return f'''<section class="band white" style="border-top:0"><div class="wrap">
<div class="head"><span class="kicker">{e(w["k"])}</span><h2>{e(w["t"])}</h2><p class="lead">{e(w["d"])}</p></div>
<div class="grid cty-grid">{cards}</div>
<div class="uses"><b>{e(w["uses_t"])} :</b> {uses}</div>
<p style="margin-top:24px"><a class="more" href="{href("fr", "benefits")}">{e(t["home"]["all_benefits"])} {ARROW}</a></p>
</div></section>'''


SWISS_FLAG = '<svg width="72" height="72" viewBox="0 0 32 32" role="img" aria-label="Suisse"><rect width="32" height="32" rx="5" fill="#D52B1E"></rect><path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="#fff"></path></svg>'


def included_band(lang):
    w = LANGS[lang]["included"]
    items = "".join(f'<li>{icon(i)}<div><b>{e(t)}</b><span>{e(d)}</span></div></li>' for i, t, d in w["items"])
    return f'''<section class="inc-band"><div class="wrap">
<div class="head"><span class="kicker">{e(w["k"])}</span><h2>{e(w["t"])}</h2></div>
<div class="inc-grid"><div class="inc-phone">{icon("phone")}<div><b>{e(w["phone_t"])}</b><span>{e(w["phone_d"])}</span></div></div>
<ul class="inc-list">{items}</ul></div>
<p class="inc-note">{e(w["note"])}</p>
</div></section>
'''


def swiss_band(lang):
    w = LANGS[lang]["swiss"]
    return f'<section class="swiss-band"><div class="wrap">{SWISS_FLAG}<div><h2>{e(w["t"])}</h2><p>{e(w["d"])}</p></div></div></section>\n'


BROCHURE = "/documents/brochure-llc-facile-accompagnement.pdf"
def acc6_section(lang):
    """Avantages : les 6 mois d'accompagnement, Maroc / États-Unis, les questions (repris de la brochure PDF)."""
    a = LANGS[lang]["acc6"]
    note = f' <small>({e(a["dl_note"])})</small>' if a["dl_note"] else ""
    dl = f'<a class="btn btn-gold" href="{BROCHURE}" download>{e(a["dl"])}{note}</a>'
    bad = "".join(f"<li>{e(x)}</li>" for x in a["bad"])
    good = "".join(f"<li>{e(x)}</li>" for x in a["good"])
    rows = "".join(f'<div class="mx-row"><div class="mx-s">{e(s)}</div><div class="mx-ma"><span class="mx-l">{e(a["mx_h"][1])}</span>{e(m)}</div><div class="mx-us"><span class="mx-l">{e(a["mx_h"][2])}</span>{e(u)}</div></div>' for s, m, u in a["mx_rows"])
    qs = "".join(f'<article class="a6-q"><h3><span>0{n}</span>{e(t)}</h3><ul>{"".join(f"<li>{e(x)}</li>" for x in l)}</ul></article>' for n, (t, l) in enumerate(a["qs"], 1))
    steps = "".join(f'<article class="a6-step"><span>{n}</span><h3>{e(t)}</h3><p>{e(d)}</p></article>' for n, (t, d) in enumerate(a["steps"], 1))
    tl = "".join(f'<div><b>{e(t)}</b><span>{e(d)}</span></div>' for t, d in a["tl"])
    tico = ["star", "doc", "card", "phone"]
    team = "".join(f'<article class="a6-tm">{icon(tico[n] if tico[n] in ICONS else "doc")}<h3>{e(t)}</h3><p>{e(d)}</p></article>' for n, (t, d) in enumerate(a["team"]))
    return f'''<section class="a6-why"><div class="wrap a6-why-grid">
<div class="a6-why-txt"><span class="kicker">{e(a["k"])}</span><h2>{e(a["title"])}</h2><p class="lead">{e(a["lead"])}</p>
<div class="a6-vs"><div class="a6-bad"><h3>{e(a["bad_t"])}</h3><ul>{bad}</ul></div><div class="a6-good"><h3>{e(a["good_t"])}</h3><ul>{good}</ul></div></div>
<div class="a6-fine"><b>25 000 $</b><p><strong>{e(a["fine_t"])}</strong> {e(a["fine_d"])}</p></div>
</div>
<div class="a6-photo"><img src="/assets/img/llcfacile-equipe.webp?v=1" width="515" height="1528" loading="lazy" decoding="async" alt="{e(a["img_alt"])}"></div>
</div>
<div class="wrap"><div class="a6-goal"><strong>{e(a["goal_b"])}</strong> {e(a["goal_d"])}</div></div></section>
<section class="band white"><div class="wrap">
<div class="head"><span class="kicker">{e(a["mx_k"])}</span><h2>{e(a["mx_t"])}</h2><p class="lead">{e(a["mx_lead"])}</p></div>
<div class="mx"><div class="mx-row mx-h"><div>{e(a["mx_h"][0])}</div><div>{e(a["mx_h"][1])}</div><div>{e(a["mx_h"][2])}</div></div>{rows}</div>
<p class="note">{e(a["mx_note"])}</p>
</div></section>
<section class="band"><div class="wrap">
<div class="head"><span class="kicker">{e(a["q_k"])}</span><h2>{e(a["q_t"])}</h2><p class="lead">{e(a["q_lead"])}</p></div>
<div class="a6-qs">{qs}</div>
<div class="a6-goal" style="margin-top:28px"><strong>{e(a["q_goal_b"])}</strong> {e(a["q_goal_d"])}</div>
</div></section>
<section class="a6-follow"><div class="wrap a6-follow-head">
<div><span class="kicker">{e(a["s_k"])}</span><h2>{e(a["s_t"])}</h2><p class="lead">{e(a["s_lead"])}</p></div>
<img src="/assets/img/llcfacile-portrait.webp?v=1" width="700" height="666" loading="lazy" decoding="async" alt="{e(a["img_alt"])}">
</div></section>
<section class="band white" style="padding-top:40px"><div class="wrap">
<div class="a6-team"><div class="head"><span class="kicker">{e(a["team_k"])}</span><h2>{e(a["team_t"])}</h2><p class="lead">{e(a["team_lead"])}</p></div>
<div class="a6-tms">{team}</div></div>
<div class="a6-steps">{steps}</div>
<div class="a6-tl">{tl}</div>
<p class="note">{e(a["s_note"])}</p>
<div class="a6-dl">{SWISS_FLAG}<div><h3>{e(a["dl_t"])}</h3><p>{e(a["dl_d"])}</p></div>{dl}</div>
</div></section>'''


def p_benefits(lang):
    t = LANGS[lang]
    b = t["benefits"]
    a = t["acc6"]
    note = f' <small>({e(a["dl_note"])})</small>' if a["dl_note"] else ""
    body = page_head(b["k"], b["title"], b["lead"]) + swiss_band(lang) + f'''<section class="band"><div class="wrap">
<p style="margin:0 0 28px"><a class="btn btn-gold" href="{BROCHURE}" download>{e(a["dl"])}{note}</a></p>
{benefits_grid(lang)}
<div class="card soft" style="margin-top:28px"><h2 style="font-size:26px">{e(b["what_t"])}</h2><p style="font-size:16px">{e(b["what_d"])}</p></div>
<p class="note">{e(b["tax_note"])}</p>
</div></section>{acc6_section(lang)}{privacy_band(lang)}{cta_band(lang)}'''
    return body, ""


def p_how(lang):
    t = LANGS[lang]
    h = t["how"]
    docs = "".join(f"<li>{e(x)}</li>" for x in h["docs"])
    body = page_head(h["k"], h["title"], h["lead"]) + f'''<section class="band"><div class="wrap">
{steps_grid(lang, detail=True)}
<div class="grid grid-2" style="margin-top:28px">
<article class="card soft"><h2 style="font-size:24px">{e(h["docs_t"])}</h2><ul>{docs}</ul></article>
<article class="card soft"><h2 style="font-size:24px">{e(h["delay_t"])}</h2><p style="font-size:16px">{e(h["delay_d"])}</p></article>
</div>
</div></section>{privacy_band(lang)}{cta_band(lang)}'''
    return body, ""


CMP_PDF = "/documents/comparatif-sarl-maroc-llc-facile.pdf"
def cmp_section(lang):
    """Tarifs : comparatif SARL via un prestataire au Maroc / LLC Facile, + brochure PDF à télécharger (8 déc. 2026)."""
    c = LANGS[lang]["cmp"]
    h = c["h"]
    # Darija : montants (chiffres + espaces) affichés de gauche à droite, sinon « 3 700 – 15 000 » se mélange en RTL.
    amt = lambda x: f'<b>{re.sub(r"[≈\d][\d  ,–≈-]*\d|\d", lambda m: f"<bdi dir=\"ltr\">{m.group(0)}</bdi>", e(x)) if lang == "ar" else e(x)}</b>'
    rows = "".join(
        f'<div class="cmp-row"><div class="cmp-s">{e(s)}</div>'
        f'<div class="cmp-ma{" same" if same else ""}"><span class="cmp-l">{e(h[1])}</span>{amt(a)}<small>{e(ad)}</small></div>'
        f'<div class="cmp-us"><span class="cmp-l">{e(h[2])}</span>{amt(b)}<small>{e(bd)}</small></div></div>'
        for s, a, ad, b, bd, same in c["rows"])
    t = c["total"]
    note = f' <small>({e(c["dl_note"])})</small>' if c["dl_note"] else ""
    return f'''<section class="band white" id="comparatif"><div class="wrap">
<div class="head"><span class="kicker">{e(c["k"])}</span><h2>{e(c["title"])}</h2><p class="lead">{e(c["lead"])}</p></div>
<div class="cmp"><div class="cmp-row cmp-h"><div>{e(h[0])}</div><div>{e(h[1])}</div><div>{e(h[2])}</div></div>{rows}
<div class="cmp-row cmp-t"><div class="cmp-s">{e(t[0])}</div><div class="cmp-ma"><span class="cmp-l">{e(h[1])}</span>{amt(t[1])}</div><div class="cmp-us"><span class="cmp-l">{e(h[2])}</span>{amt(t[2])}</div></div></div>
<p class="note">{e(c["note"])}</p>
<p style="margin-top:14px"><a class="btn btn-line" href="{href("fr", "cmp")}"{' hreflang="fr"' if lang != "fr" else ""}>{e(c["page"])} {ARROW}</a></p>
<div class="a6-dl cmp-dl"><div><h3>{e(c["dl_t"])}</h3><p>{e(c["dl_d"])}</p></div><a class="btn btn-gold" href="{CMP_PDF}" download>{e(c["dl"])}{note}</a></div>
</div></section>'''


def p_cmp(lang):
    """Page « SARL au Maroc ou LLC » (12 déc. 2026, demandé par Angélica) : la brochure comparatif-sarl-maroc.html en page web (FR)."""
    t = LANGS["fr"]
    c = t["cmp_page"]
    h = c["h"]
    kpi = "".join(f'<div class="cp-kpi{" llc" if i else ""}"><span>{e(a)}</span><b>{e(b)}</b><small>{e(d)}</small></div>' for i, (a, b, d) in enumerate(c["kpi"]))
    rows = "".join(
        f'<div class="cmp-row"><div class="cmp-s">{e(s_)}</div>'
        f'<div class="cmp-ma{" same" if same else ""}"><span class="cmp-l">{e(h[1])}</span><b>{e(a)}</b><small>{e(ad)}</small></div>'
        f'<div class="cmp-us"><span class="cmp-l">{e(h[2])}</span><b>{e(b)}</b><small>{e(bd)}</small></div></div>'
        for s_, a, ad, b, bd, same in c["rows"])
    tt = c["total"]
    ca = c["ca"]
    vs = "".join(f'<div class="cp-vs{" b" if i else ""}"><h3>{e(a)}</h3><ul>{"".join(f"<li>{e(x)}</li>" for x in li)}</ul></div>' for i, (a, li) in enumerate(ca["vs"]))
    feats = f'<li class="new">{CHECK.format(c="#8A6514")}<span><b>{e(ca["new"][0])}</b> : {e(ca["new"][1])}</span></li>' + "".join(
        f'<li>{CHECK.format(c="#8A6514")}<span><b>{e(a)}</b> : {e(b)}</span></li>' for a, b in ca["feats"])
    why = "".join(f'<article class="card"><h3>{e(a)}</h3><p>{e(b)}</p></article>' for a, b in c["why"])
    how = "".join(f'<li><span>{n}</span><div><h3>{e(a)}</h3><p>{e(b)}</p></div></li>' for n, (a, b) in enumerate(c["how"], 1))
    body = f'''<section class="band dark cp-hero" data-cur-default="MAD"><div class="wrap">
<div class="head" style="margin-bottom:26px"><span class="kicker" style="color:var(--gold)">{e(c["k"])}</span><h1>{e(c["title"])}</h1><p class="lead">{e(c["lead"])}</p></div>
<div class="cp-kpis">{kpi}</div>
</div></section>
<section class="band white" id="comparatif"><div class="wrap">
<div class="head"><h2>{e(c["table_t"])}</h2></div>
<div class="cmp"><div class="cmp-row cmp-h"><div>{e(h[0])}</div><div>{e(h[1])}</div><div>{e(h[2])}</div></div>{rows}
<div class="cmp-row cmp-t"><div class="cmp-s">{e(tt[0])}</div><div class="cmp-ma"><span class="cmp-l">{e(h[1])}</span><b>{e(tt[1])}</b></div><div class="cmp-us"><span class="cmp-l">{e(h[2])}</span><b>{e(tt[2])}</b></div></div></div>
<p class="note">{e(c["src"])}</p>
</div></section>
<section class="band cp-ca" data-until="{COMPTA_UNTIL}"><div class="wrap">
<div class="cp-cah"><div class="head" style="margin:0"><span class="ca-tag">{e(ca["tag"])}</span><h2>{e(ca["title"])}</h2><p class="lead">{e(ca["lead"])}</p></div>
<div class="ca-img"><span class="ca-badge">1 an offert</span><img src="/assets/img/ma-compta-apercu.webp" width="1600" height="940" loading="lazy" decoding="async" alt="{e(t["compta_app"]["alt"])}"></div></div>
<h2 class="cp-h2">{e(ca["vs_t"])}</h2><div class="cp-vss">{vs}</div>
<h2 class="cp-h2">{e(ca["feats_t"])}</h2><ul class="cp-feats">{feats}</ul>
<div class="cp-gift"><span aria-hidden="true">🎁</span><div><b>{e(ca["gift_t"])}</b>{e(ca["gift"])}</div></div>
<p class="note">{e(ca["fine"])}</p>
</div></section>
<section class="band dark"><div class="wrap">
<div class="toolbar"><div class="head" style="margin:0"><h2>{e(c["plans_t"])}</h2></div>{cur_toggle(lang)}</div>
{plans(lang)}
<p class="note" style="color:#c9cfd9">{e(c["plans_note"])} {e(c["prices_fine"])}</p>
</div></section>
<section class="band white"><div class="wrap">
<div class="head"><h2>{e(c["why_t"])}</h2></div><div class="grid">{why}</div>
<div class="head" style="margin-top:44px"><h2>{e(c["how_t"])}</h2></div><ol class="of-steps">{how}</ol>
<div class="cp-fine"><b>{e(c["fine_t"])}</b> {e(c["fine_d"])}</div>
<div class="cp-honest"><b>{e(c["honest_t"])}</b> {e(c["honest"])}</div>
</div></section>
{cmp_nego(c)}
{swiss_band(lang)}
{cmp_docs(c)}
{cta_band(lang)}'''
    return body, ""


DOC_FILES = {"cmp": CMP_PDF, "loi": "/documents/llc-et-loi-marocaine.pdf", "acc": BROCHURE, "compta": COMPTA_PDF, **OFFER_PDF}
DOC_PAGES = {"cmp": 3, "loi": 3, "acc": 8, "compta": 2, "ultimate": 3, "ultimate_launch": 5, "premium": 5}  # à changer si un PDF change
PDF_ICON = '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#8A6514" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>'


def cmp_nego(c):
    """Page comparatif : « Pourquoi notre prix ne se négocie pas » (6 cartes + paiement en 2 fois, jamais en espèces)."""
    cards = "".join(f'<article class="card"><h3>{CHECK.format(c="#8A6514")} {e(a)}</h3><p>{e(b)}</p></article>' for a, b in c["nego"])
    return f'''<section class="band" id="prix-juste"><div class="wrap">
<div class="head"><span class="kicker">{e(c["nego_k"])}</span><h2>{e(c["nego_t"])}</h2><p class="lead">{e(c["nego_lead"])}</p></div>
<div class="grid">{cards}</div>
<div class="cp-flex"><h3>{e(c["flex_t"])}</h3><p>{e(c["flex"])}</p></div>
</div></section>'''


def cmp_docs(c):
    """Page comparatif : grille des PDF à télécharger (Télécharger / Ouvrir) ; Ma compta disparaît après COMPTA_UNTIL."""
    out = ""
    for d in c["docs"]:
        k, title, desc = d[:3]
        badge = f'<span class="cp-new">{e(d[3])}</span>' if len(d) > 3 else ""
        until = f' data-until="{COMPTA_UNTIL}"' if k == "compta" else ""
        url = DOC_FILES[k]
        out += (f'<article class="cp-doc"{until}>{PDF_ICON}<div class="cp-dt"><h3>{e(title)}{badge}</h3><p>{e(desc)}</p>'
                f'<small>PDF · {DOC_PAGES[k]} {e(c["pages"])}</small><div class="cp-db">'
                f'<a class="btn btn-gold" href="{url}" download>{e(c["get"])}</a>'
                f'<a class="btn btn-line" href="{url}" target="_blank" rel="noopener">{e(c["open"])}</a></div></div></article>')
    return f'''<section class="band white" id="documents"><div class="wrap">
<div class="head"><span class="kicker">{e(c["docs_k"])}</span><h2>{e(c["docs_t"])}</h2><p class="lead">{e(c["docs_lead"])}</p></div>
<div class="cp-docs">{out}</div>
</div></section>'''


def roles_section(lang):
    """Tarifs : maintenance / maintenance + comptabilité / Ma compta, qui fait quoi (12 déc. 2026, demandé par Angélica).
    Ne jamais y nommer de formulaires (déclaration fédérale, déclaration annuelle au Wyoming)."""
    r = LANGS[lang]["roles"]
    def price(k):
        if k == "renew":
            return f'<b>{money(*RENEW, lang, per=LANGS[lang]["pricing"]["per_year"])}</b>'
        if k == "compta":
            return f'<b>{money(*COMPTA["compta"], lang, per=LANGS[lang]["pricing"]["per_year"])}</b>'
        return f'<b>{e(r["app_price"])}</b><small>{e(r["app_note"])}</small>'
    cards = ""
    for i, c in enumerate(r["cards"]):
        li = "".join(f'<li>{CHECK.format(c="#8A6514")}<span>{e(x)}</span></li>' for x in c["do"])
        nt = f'<p class="rl-not"><b>{e(r["not_t"])}</b> {e(c["not"])}</p>' if c["not"] else ""
        cards += (f'<article class="rl-card rl-{c["price"]}"><span class="rl-tag">{e(c["tag"])}</span><h3>{e(c["name"])}</h3>'
                  f'<div class="rl-price">{price(c["price"])}</div><p class="rl-role">{e(c["role"])}</p><ul class="feat">{li}</ul>{nt}'
                  f'<p class="rl-when"><b>{e(r["when_t"])}</b> {e(c["when"])}</p></article>')
    sm = "".join(f'<div><b>{e(a)}</b> {e(b)}</div>' for a, b in r["sum"])
    return f'''<section class="band white" id="apres-creation"><div class="wrap">
<div class="head"><span class="kicker">{e(r["k"])}</span><h2>{e(r["title"])}</h2><p class="lead">{e(r["lead"])}</p></div>
<div class="rl-grid">{cards}</div>
<div class="rl-sum">{sm}</div>
<p class="note">{e(r["premium"])}</p>
</div></section>'''


def p_pricing(lang):
    t = LANGS[lang]
    p = t["pricing"]
    excl = "".join(f"<li>{e(x)}</li>" for x in p["excluded"])
    body = f'''<section class="band dark"><div class="wrap">
<div class="toolbar"><div class="head" style="margin:0"><span class="kicker">{e(p["k"])}</span><h1>{e(p["title"])}</h1><p class="lead">{e(p["lead"])}</p></div>{cur_toggle(lang)}</div>
{plans(lang)}
</div></section>
{promo_band(lang, compact=True)}{avis_band(lang)}{pay_band(lang, compact=True)}{uk_band(lang, compact=True)}{compta_band(lang, compact=True)}{gc_band(lang, compact=True)}{wo_band(lang)}{roles_section(lang)}{cmp_section(lang)}{privacy_band(lang)}
<section class="band" style="padding-top:36px;padding-bottom:0"><div class="wrap"><div class="card soft"><h2 style="font-size:24px">{e(p["excluded_t"])}</h2><ul>{excl}</ul></div></div></section>
{cta_band(lang).replace('<section class="band">', '<section class="band" style="padding-top:28px">', 1)}'''
    ld = {"@context": "https://schema.org", "@type": "Service", "name": p["title"], "serviceType": "Création de LLC au Wyoming",
          "provider": {"@type": "ProfessionalService", "name": "LLC Facile", "alternateName": ALT_NAMES, "url": SITE + "/"},
          "areaServed": AREAS, "offers": offers_ld(lang)}
    return body, f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>'


def p_faq(lang):
    t = LANGS[lang]
    f = t["faq"]
    body = page_head(f["k"], f["title"], f["lead"]) + f'''<section class="band"><div class="wrap" style="max-width:900px">{faq_list(lang, f["items"])}</div></section>{cta_band(lang)}'''
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in f["items"]]}
    return body, f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>'


def p_order(lang):
    t = LANGS[lang]
    o = t["order"]
    p = t["pricing"]

    def fld(name, label, typ="text", req=False, hint="", attrs="", full=False):
        r = ' <span class="req" aria-hidden="true">*</span>' if req else ""
        hh = f'<span class="hint" id="h-{name}">{e(hint)}</span>' if hint else ""
        desc = f' aria-describedby="h-{name}"' if hint else ""
        st = ' style="grid-column:1/-1"' if full else ""
        if typ == "textarea":
            inp = f'<textarea id="{name}" name="{name}"{" required" if req else ""}{desc} {attrs}></textarea>'
        else:
            inp = f'<input id="{name}" name="{name}" type="{typ}"{" required" if req else ""}{desc} {attrs}>'
        return f'<div class="f"{st}><label for="{name}">{e(label)}{r}</label>{inp}{hh}</div>'

    def sel(name, label, options, req=False):
        r = ' <span class="req" aria-hidden="true">*</span>' if req else ""
        ops = f'<option value="">{e(o["select"])}</option>' + "".join(f'<option value="{e(v)}">{e(l)}</option>' for v, l in options)
        return f'<div class="f"><label for="{name}">{e(label)}{r}</label><select id="{name}" name="{name}"{" required" if req else ""}>{ops}</select></div>'

    w_nm = LANGS[lang]["promo_nm"]
    choices = "".join(f'''<label class="choice nm-choice" data-until="{PROMO_UNTIL}"><input type="radio" name="formule" value="{k}" data-eur="{pr[0]}" data-mad="{pr[1]}" data-chf="{pr[2]}" data-itin='{{"EUR":{ITIN[0]},"MAD":{ITIN[1]},"CHF":{ITIN[2]}}}' required>
<span><b>{e(w_nm["names"][k])} <small class="nm-mini">{e(w_nm["tag"])}</small></b>{money(*pr, lang)} <del style="opacity:.6;font-size:.9em">{money(*PRICES[base], lang)}</del><em>{e(w_nm["descs"][k])}</em></span></label>''' for k, (pr, base) in PROMO_NM_ALL.items())
    for k in PRICES:
        eur, mad, chf = PRICES[k]
        choices += f'''<label class="choice"><input type="radio" name="formule" value="{k}" data-eur="{eur}" data-mad="{mad}" data-chf="{chf}" data-itin='{{"EUR":{ITIN[0]},"MAD":{ITIN[1]},"CHF":{ITIN[2]}}}'{" checked" if k == "ultimate" else ""} required>
<span><b>{e(p["plans"][k]["name"])}</b>{money(eur, mad, chf, lang)}{f' <del style="opacity:.6;font-size:.9em">{money(*PLAN_VALUE[k], lang)}</del>' if k in PLAN_VALUE else ""}<em>{e(p["plans"][k]["desc"])}</em></span></label>'''

    body = page_head(o["k"], o["title"], o["lead"]) + f'''<section class="band light"><div class="wrap" style="max-width:920px">
<form class="form" id="order" novalidate data-endpoint="{FUNCTION_URL}" data-lang="{lang}">
<input type="hidden" name="langue" value="{lang}">
<input type="hidden" name="devise" value="{"MAD" if lang == "ar" else "EUR"}">
<input type="hidden" name="associes" value="[]">
<div class="hp" aria-hidden="true"><label>Site <input type="text" name="site_url" tabindex="-1" autocomplete="off"></label></div>

<div style="margin:0 0 6px;padding:16px 18px;border:2px solid #E8A33D;border-radius:14px;background:#FFF8EA">{fld("code_apporteur", o["code_ap"], hint=o["code_ap_hint"], attrs='autocomplete="off" dir="ltr" maxlength="40" style="text-transform:uppercase"')}</div>

<fieldset><legend>{e(o["s_plan"])}</legend>
<div class="toolbar" style="margin:0;align-items:center"><span class="hint">{e(o["cur_hint"])}</span>{cur_toggle(lang, light=True)}</div>
<div class="choices">{choices}</div>
<p class="of-formlinks">{e(t["offer"]["form_more"])} {" · ".join(f'<a href="{href(lang, ok)}" target="_blank">{e(p["plans"][pk]["name"])}</a>' for ok, pk in OFFERS.items())}</p>
<label class="check"><input type="checkbox" name="option_itin" value="1"><span>{e(p["itin_t"])} {money(*ITIN, lang, plus=True)}<br><span class="hint">{e(o["itin_hint"])}</span></span></label>
</fieldset>

<fieldset><legend>{e(o["s_you"])}</legend>
<div class="fields">
{sel("civilite", o["civ"], o["civ_opts"])}
{fld("prenom", o["prenom"], req=True, attrs='autocomplete="given-name"')}
{fld("nom", o["nom"], req=True, attrs='autocomplete="family-name"', hint=o["nom_hint"])}
{fld("date_naissance", o["naissance"], "date", attrs='autocomplete="bday"')}
{fld("nationalite", o["nationalite"])}
{fld("pays_residence", o["pays"], req=True, attrs='autocomplete="country-name"')}
{fld("email", o["email"], "email", req=True, attrs='autocomplete="email"')}
{fld("telephone", o["tel"], "tel", req=True, attrs='autocomplete="tel" dir="ltr"', hint=o["tel_hint"])}
{fld("adresse", o["adresse"], req=True, attrs='autocomplete="street-address"', full=True)}
{fld("code_postal", o["cp"], attrs='autocomplete="postal-code"')}
{fld("ville", o["ville"], req=True, attrs='autocomplete="address-level2"')}
</div></fieldset>

<fieldset><legend>{e(o["s_co"])}</legend>
<p class="hint">{e(o["names_hint"])}</p>
{privacy_band(lang, compact=True)}
<div class="fields">
{fld("nom_societe_1", o["name1"], req=True, attrs='dir="ltr"')}
{fld("nom_societe_2", o["name2"], attrs='dir="ltr"')}
{fld("nom_societe_3", o["name3"], attrs='dir="ltr"')}
{sel("suffixe", o["suffix"], [("LLC", "LLC"), ("L.L.C.", "L.L.C."), ("Limited Liability Company", "Limited Liability Company")], req=True)}
{sel("activite", o["activity"], o["activities"], req=True)}
{fld("site_web", o["website"], "url", attrs='placeholder="https://" dir="ltr"')}
{fld("description_activite", o["desc"], "textarea", full=True, hint=o["desc_hint"])}
</div>
<div class="f"><span class="lbl">{e(o["owners"])}</span>
<div class="choices">
<label class="choice"><input type="radio" name="type_associes" value="seul" checked><span><b>{e(o["alone"])}</b><em>{e(o["alone_d"])}</em></span></label>
<label class="choice"><input type="radio" name="type_associes" value="plusieurs"><span><b>{e(o["several"])}</b><em>{e(o["several_d"])}</em></span></label>
</div></div>
<div class="partners" id="partners" hidden>
<p class="hint">{e(o["partners_hint"])}</p>
<div id="partner-rows"></div>
<button type="button" class="btn btn-line" id="add-partner" style="align-self:flex-start">+ {e(o["add_partner"])}</button>
<template id="partner-tpl"><div class="partner"><input type="text" aria-label="{e(o["partner_name"])}" placeholder="{e(o["partner_name"])}" data-k="nom"><input type="number" min="1" max="100" aria-label="%" placeholder="%" data-k="part"><button type="button" class="icon-btn" aria-label="{e(o["remove"])}">×</button></div></template>
</div>
</fieldset>

<fieldset><legend>{e(o["s_doc"])}</legend>
<div class="f"><label for="piece_identite">{e(o["passport"])} <span class="req" aria-hidden="true">*</span></label>
<input id="piece_identite" name="piece_identite" type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" required aria-describedby="h-piece">
<span class="hint" id="h-piece">{e(o["passport_hint"])}</span></div>
{fld("message", o["message"], "textarea")}
</fieldset>

<fieldset><legend>{e(o["s_ok"])}</legend>
<label class="check"><input type="checkbox" name="accepte_cgv" value="1" required><span>{o["cgv_html"]}</span></label>
<label class="check"><input type="checkbox" name="demarrage_immediat" value="1"><span>{e(o["start_now"])}</span></label>
<p class="hint">{e(o["privacy"])}</p>
</fieldset>

<fieldset class="paymode" id="paymode" hidden><legend>{e(o["pm_t"])}</legend>
<label class="check pm"><input type="radio" name="paiement_mode" value="unique" checked><span><b>{e(o["pm_1"])}</b> <span id="pm-1-d" dir="ltr"></span></span></label>
<label class="check pm"><input type="radio" name="paiement_mode" value="deux_fois"><span><b>{e(o["pm_2"])}</b> <span id="pm-2-d"></span></span></label>
<script type="application/json" id="split-data">{json.dumps({k: {"a": dict(zip(("EUR", "MAD", "CHF"), v[0])), "b": dict(zip(("EUR", "MAD", "CHF"), v[1])), **({"o": dict(zip(("EUR", "MAD", "CHF"), REMISE_ONCE[k]))} if k in REMISE_ONCE else {})} for k, v in SPLIT.items()})}</script>
</fieldset>
<div class="alert err" id="form-err" role="alert" hidden></div>
<div class="total"><div><span class="hint" style="color:#B8C2D1" id="total-label" data-full="{e(o["total"])}" data-today="{e(o["pm_today"])}">{e(o["total"])}</span><br><strong id="total" dir="ltr">—</strong></div>
<button class="btn btn-gold" type="submit" id="submit">{e(o["submit"])} {ARROW}</button></div>
{paybadge(lang, "paybadge pb-order")}
</form>

<div class="done" id="done" hidden tabindex="-1">
<h2 style="font-size:30px">{e(o["done_t"])}</h2>
<p>{e(o["done_ref"])} <strong id="done-ref" dir="ltr"></strong></p>
<p id="done-pay-text">{e(o["done_pay"])}</p>
<p class="hint" id="done-itin-text" hidden>{e(o["itin_pay_hint"])}</p>
<div class="row"><a class="btn btn-gold" id="done-pay" href="#" hidden>{e(o["pay_btn"])} {ARROW}</a>
<a class="btn btn-line" id="done-pay-itin" href="#" hidden>{e(o["pay_itin"])} {ARROW}</a>
<a class="btn btn-navy" id="done-wa" href="#" target="_blank" rel="noopener">{CHAT} {e(o["done_wa"])}</a></div>
{paybadge(lang, "paybadge pb-order")}
<p class="hint" id="done-nopay" hidden>{e(o["done_nopay"])}</p>
</div>
<script type="application/json" id="i18n">{json.dumps(o["js"], ensure_ascii=False)}</script>
</div></section>'''
    return body, '<meta name="robots" content="index, follow">'



WA_ICON = '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>'
BOT_ICON = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>'


def chat_widget(lang):
    c = LANGS[lang]["chat"]
    i18n = {k: c[k] for k in ("hello", "placeholder", "listening", "thinking", "fallback", "voice_on", "voice_off", "speech")}
    i18n["wa_ma"] = WA_MA; i18n["wa_fr"] = WA_FR; i18n["endpoint"] = CONTACT_URL; i18n["lang"] = lang
    chips = "".join(f'<button type="button" class="chip-q">{e(x)}</button>' for x in c["chips"])
    return f'''<div class="fab">
<div class="wa-menu" id="wa-menu" hidden>
<a href="{wa_link(WA_MA, LANGS[lang]["wa_text"])}" target="_blank" rel="noopener">{e(c["wa_ma"])}<small>+212 6 63 28 51 19</small></a>
<a href="{wa_link(WA_FR, LANGS[lang]["wa_text"])}" target="_blank" rel="noopener">{e(c["wa_fr"])}<small>+33 7 80 80 31 30</small></a>
</div>
<button type="button" class="fab-btn fab-wa" aria-controls="wa-menu" aria-expanded="false" aria-label="{e(c["wa"])}">{WA_ICON}</button>
<button type="button" class="fab-btn fab-bot" aria-controls="chat" aria-expanded="false" aria-label="{e(c["open"])}">{BOT_ICON}</button>
</div>
<section class="chat" id="chat" hidden role="dialog" aria-label="{e(c["name"])} – {e(c["role"])}">
<header class="chat-h"><span class="avatar" aria-hidden="true">{e(c["name"][0])}</span><div><strong>{e(c["name"])}</strong><small>{e(c["role"])}</small></div>
<button type="button" class="chat-ic" id="chat-voice" aria-pressed="true" aria-label="{e(c["voice_off"])}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path class="wave" d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg></button>
<button type="button" class="chat-ic" id="chat-close" aria-label="{e(c["close"])}">×</button></header>
<div class="chat-log" id="chat-log" aria-live="polite"></div>
<div class="chat-chips" id="chat-chips">{chips}</div>
<form class="chat-form" id="chat-form">
<button type="button" class="chat-ic mic" id="chat-mic" aria-label="{e(c["mic"])}" hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
<input type="text" id="chat-input" autocomplete="off" maxlength="600" aria-label="{e(c["placeholder"])}" placeholder="{e(c["placeholder"])}">
<button type="submit" class="chat-send" aria-label="{e(c["send"])}">{ARROW}</button>
</form>
<p class="chat-note">{e(c["note"])}</p>
</section>
<script type="application/json" id="chat-i18n">{json.dumps(i18n, ensure_ascii=False)}</script>'''


def p_contact(lang):
    t = LANGS[lang]
    c = t["contact"]
    ops = "".join(f'<option value="{v}">{e(l)}</option>' for v, l in c["sujets"])
    body = page_head(c["k"], c["title"], c["lead"]) + f'''<section class="band"><div class="wrap">
<div class="grid">
<article class="card"><span class="ico" style="color:#1FAF5A">{WA_ICON}</span><h2 style="font-size:22px">{e(c["wa_ma_t"])}</h2><p>{e(c["wa_d"])}</p><p class="price" style="font-weight:700;color:#0E1B2C">+212 6 63 28 51 19</p><a class="btn btn-navy" href="{wa_link(WA_MA, t["wa_text"])}" target="_blank" rel="noopener">{e(c["wa_btn"])}</a></article>
<article class="card"><span class="ico" style="color:#1FAF5A">{WA_ICON}</span><h2 style="font-size:22px">{e(c["wa_fr_t"])}</h2><p>{e(c["wa_d"])}</p><p class="price" style="font-weight:700;color:#0E1B2C">+33 7 80 80 31 30</p><a class="btn btn-navy" href="{wa_link(WA_FR, t["wa_text"])}" target="_blank" rel="noopener">{e(c["wa_btn"])}</a></article>
<article class="card">{icon("mail")}<h2 style="font-size:22px">{e(c["mail_t"])}</h2><p>{e(c["mail_d"])}</p><p style="font-weight:700;color:#0E1B2C">contact@llcfacile.com</p><a class="btn btn-line" href="mailto:contact@llcfacile.com">{e(c["mail_btn"])}</a></article>
<article class="card" style="border:2px solid #E8A33D"><span class="ico">{BOT_ICON}</span><h2 style="font-size:22px">{e(c["bot_t"])}</h2><p>{e(c["bot_d"])}</p><button type="button" class="btn btn-gold open-chat" style="margin-top:auto">{e(c["bot_btn"])}</button></article>
</div>
<div class="light" style="max-width:820px;margin:48px auto 0">
<form class="form" id="contact-form" novalidate data-endpoint="{CONTACT_URL}" data-lang="{lang}">
<fieldset><legend>{e(c["form_t"])}</legend><p class="hint">{e(c["form_lead"])}</p>
<div class="hp" aria-hidden="true"><label>Site <input type="text" name="site_url" tabindex="-1" autocomplete="off"></label></div>
<div class="fields">
<div class="f"><label for="c-nom">{e(c["nom"])} <span class="req" aria-hidden="true">*</span></label><input id="c-nom" name="nom" type="text" required autocomplete="name"></div>
<div class="f"><label for="c-email">{e(c["email"])} <span class="req" aria-hidden="true">*</span></label><input id="c-email" name="email" type="email" required autocomplete="email"></div>
<div class="f"><label for="c-tel">{e(c["tel"])}</label><input id="c-tel" name="telephone" type="tel" autocomplete="tel" dir="ltr"></div>
<div class="f"><label for="c-sujet">{e(c["sujet"])}</label><select id="c-sujet" name="sujet">{ops}</select></div>
<div class="f" style="grid-column:1/-1"><label for="c-msg">{e(c["message"])} <span class="req" aria-hidden="true">*</span></label><textarea id="c-msg" name="message" required></textarea></div>
</div>
<div class="alert err" id="contact-err" role="alert" hidden>{e(c["err"])}</div>
<button class="btn btn-gold" type="submit" style="align-self:flex-start">{e(c["send"])} {ARROW}</button>
</fieldset>
</form>
<div class="done" id="contact-ok" hidden tabindex="-1"><h2 style="font-size:26px">{e(c["ok"])}</h2></div>
<p class="note" style="text-align:center;margin:24px auto 0">{e(c["company"])}</p>
</div>
</div></section>'''
    return body, ""


def p_partners(lang):
    """Page « Devenir apporteur d'affaires » (français uniquement)."""
    wa = wa_link(WA_MA, "Bonjour, je veux devenir apporteur d'affaires LLC Facile.")
    pdf_btn = f'<a class="btn btn-line" href="{PARTNER_PDF}" target="_blank" rel="noopener" download>Télécharger le dossier complet (PDF) {ARROW}</a>'
    join_btn = f'<a class="btn btn-gold" href="/devenir-apporteur">Je veux devenir apporteur d\'affaires {ARROW}</a>'
    wa_btn = f'<a class="btn btn-wa" href="{wa}" target="_blank" rel="noopener">{CHAT}<span class="wa">Je veux postuler<small>WhatsApp +212 6 63 28 51 19</small></span></a>'
    role = [
        ("Appeler les contacts", "Vous téléphonez aux contacts de la liste que nous vous donnons : agences web, freelances, boutiques en ligne, petites entreprises."),
        ("Présenter l'offre", "Avec le script fourni, vous expliquez simplement qu'une LLC, c'est une SARL américaine, et ce qu'elle apporte : Stripe, PayPal, compte bancaire américain."),
        ("Inscrire le client pendant l'appel", "Depuis votre espace apporteur, vous ouvrez son dossier en deux minutes : il reçoit aussitôt son lien de paiement sur WhatsApp et par e-mail."),
        ("Suivre vos appels", "Vous notez le résultat de chaque appel : à rappeler, intéressé, client, pas intéressé."),
    ]
    role_html = "".join(f'<li class="card"><span class="num">0{n}</span><h3>{e(t)}</h3><p>{e(d)}</p></li>' for n, (t, d) in enumerate(role, 1))
    give = [
        ("doc", "Les listes de contacts", "C'est nous qui trouvons les clients à appeler. Chaque apporteur reçoit sa propre liste, renouvelée régulièrement."),
        ("star", "Des contacts chauds", "Les personnes qui laissent leur numéro après nos publicités et nos réseaux sociaux."),
        ("shield", "Script et formation", "Un script d'appel, les réponses aux questions fréquentes et une formation offerte au démarrage."),
        ("card", "Votre espace apporteur", "Un code et un espace personnel : vous y inscrivez vos clients et suivez leurs dossiers et vos commissions en direct."),
    ]
    give_html = "".join(f'<article class="card">{icon(i)}<h3>{e(t)}</h3><p>{e(d)}</p></article>' for i, t, d in give)
    com = [("Ultimate", "5 390 DH", "≈ 1 700 DH"), ("Ultimate Launch", "7 590 DH", "≈ 2 600 DH"), ("Premium", "10 850 DH", "≈ 3 800 DH")]
    nm_com = f'''<p class="hint" data-until="{PROMO_UNTIL}" style="margin-top:14px;background:#FFF8EA;border:2px solid #D4A63A;border-radius:14px;padding:14px 16px;color:#0E1B2C;font-size:15px">🎄 <b>Offre spéciale fin d'année</b> : jusqu'au 31 décembre 2026, la formule <b>Ultimate Nouveau-Mexique</b> est à {f"{PROMO_NM[1]:,}".replace(",", " ")} DH ({PROMO_NM[0]} €) pour le client, et vous touchez <b>≈ 1 350 DH</b> par contrat payé.</p>'''
    com_html = "".join(f'''<article class="plan{" hi" if n == "Ultimate" else ""}">
<div class="top-l"><h3 style="font-size:22px">{e(n)}</h3></div>
<p class="d">Prix payé par le client : {e(pr)}</p>
<div class="amount"><span class="price">{e(c)}</span><span class="d">pour vous, par contrat</span></div>
</article>''' for n, pr, c in com)
    prof = ["Vous parlez bien français (la darija est un plus).",
            "Vous êtes à l'aise au téléphone, patient(e) et sérieux(se).",
            "Vous avez un téléphone, internet et un peu de temps chaque semaine.",
            "Vous travaillez en indépendant, idéalement avec le statut d'auto-entrepreneur."]
    prof_html = "".join(f"<li>{e(x)}</li>" for x in prof)
    rules = ["Ne jamais promettre « 0 % d'impôt » ni donner de conseil fiscal ou juridique.",
             "Ne jamais promettre un compte bancaire, Stripe ou un ITIN « garanti ».",
             "Rester poli(e) et ne pas insister auprès de quelqu'un qui dit non.",
             "Utiliser les listes de contacts uniquement pour LLC Facile (protection des données)."]
    rules_html = "".join(f"<li>{e(x)}</li>" for x in rules)
    body = f'''<section class="band dark" style="padding-bottom:56px"><div class="wrap"><div class="head" style="margin-bottom:0">
<span class="kicker">Partenariat · Travail depuis chez vous</span>
<h1>Devenez apporteur d'affaires LLC Facile</h1>
<p class="lead">Nous recherchons des personnes motivées qui téléphonent à des prospects depuis chez elles, en indépendant. C'est nous qui vous donnons la liste des clients à appeler. Pour chaque contrat signé, vous recevez la moitié du bénéfice.</p>
<div class="row" style="margin-top:12px">{join_btn}{pdf_btn}</div>
<p style="color:#B8C2D1;font-size:14px;margin-top:6px">Inscription gratuite · Formation offerte · Sans engagement de durée · Déjà apporteur ? <a href="/espace-apporteur" style="color:#E8A33D">Mon espace apporteur</a></p>
</div></div></section>
{sarl_band("fr", v=PARTNER_SARL)}
{compta_band("fr", v=PARTNER_COMPTA)}
<section class="band"><div class="wrap">
<div class="head"><span class="kicker">Votre rôle</span><h2>Téléphoner, présenter, transmettre</h2>
<p class="lead">Vous n'avez pas à chercher les clients : votre mission est de les appeler et de nous envoyer les personnes intéressées. Tout le reste, c'est nous.</p></div>
<ol class="grid" style="list-style:none;margin:0;padding:0">{role_html}</ol>
</div></section>
<section class="band white"><div class="wrap">
<div class="head"><span class="kicker">Ce que nous fournissons</span><h2>On vous donne tout pour réussir</h2>
<p class="lead">Les contacts, le script, la formation et le suivi des clients après la vente : vous vous concentrez uniquement sur vos appels.</p></div>
<div class="grid">{give_html}</div>
</div></section>
<section class="band"><div class="wrap">
<div class="head"><span class="kicker">Combien vous gagnez</span><h2>La moitié du bénéfice de chaque contrat</h2>
<p class="lead">Votre commission est la moitié de ce qui reste du prix payé par le client, après les frais directs du dossier (État du Wyoming, agent enregistré, numéro américain, frais de paiement). Exemple : 5 contrats dans le mois, c'est environ 7 500 DH pour vous.</p></div>
<div class="grid" style="align-items:stretch">{com_html}</div>{nm_com}
<p class="note">Montants estimés et arrondis (1 € = 11 DH), fixés précisément dans votre contrat d'apporteur. Les gains dépendent du nombre de contrats signés ; ils ne sont pas garantis. La commission est validée après le délai de rétractation de 14 jours du client, puis versée tous les 15 jours (virement ou Cash Plus), avec un relevé détaillé.</p>
</div></section>
<section class="band white"><div class="wrap">
<div class="grid grid-2">
<article class="card soft"><h2 style="font-size:24px">Le profil recherché</h2><ul>{prof_html}</ul></article>
<article class="card soft"><h2 style="font-size:24px">Les règles à respecter</h2><ul>{rules_html}</ul></article>
</div>
</div></section>
<section class="band"><div class="wrap">
<div class="ctaband">
<div style="flex:1 1 420px"><h2>Prêt à nous rejoindre ?</h2><p>Remplissez le formulaire : nous préparons votre contrat et, dès la signature, vous recevez votre accès privé à l'espace apporteur. Aucun frais d'inscription, aucun achat obligatoire.</p></div>
<div class="row">
{join_btn}
<a class="btn btn-navy" href="{PARTNER_PDF}" target="_blank" rel="noopener" download>Télécharger le dossier (PDF) {ARROW}</a>
{wa_btn}
</div>
</div>
</div></section>'''
    return body, ""


# ---------------------------------------------------------------- espace apporteur (FR, privé)
def p_partner_space(lang):
    o = LANGS["fr"]["order"]
    acts = "".join(f'<option value="{e(v)}">{e(l)}</option>' for v, l in o["activities"])
    plans = ""
    for k, nm in ((k, PLAN_NAMES[k]) for k in PRICES):
        eur, mad, _ = PRICES[k]
        mads = f"{mad:,}".replace(",", " ")
        plans += f'<label class="choice"><input type="radio" name="formule" value="{k}"{" checked" if k == "ultimate" else ""} required><span><b>{nm}</b><em>{eur} € · {mads} DH</em></span></label>'
    lost = wa_link(WA_MA, "Bonjour, je suis apporteur LLC Facile et j'ai perdu mon mot de passe.")
    body = f'''<section class="band dark" style="padding:40px 0 36px"><div class="wrap">
<span class="kicker">Espace privé</span>
<h1 style="margin:6px 0 0" id="ap-hello">Espace apporteur d'affaires</h1>
<p class="lead" id="ap-sub" style="margin-top:8px">Inscrivez vos clients, suivez leurs dossiers et vos commissions.</p>
</div></section>
<section class="band light" style="padding-top:32px"><div class="wrap ap-wrap" id="ap" data-endpoint="{APPORTEUR_URL}">

<form class="form ap-login" id="ap-login" novalidate>
<h2 style="font-size:24px;margin:0">Connexion</h2>
<div class="f"><label for="l-code">Votre code apporteur</label><input id="l-code" name="code" type="text" autocomplete="username" dir="ltr" style="text-transform:uppercase" placeholder="EX. NADIA-7K3P" required></div>
<div class="f"><label for="l-mdp">Mot de passe</label><input id="l-mdp" name="mdp" type="password" autocomplete="current-password" dir="ltr" required></div>
<div class="alert err" id="l-err" role="alert" hidden></div>
<button class="btn btn-gold" type="submit">Se connecter {ARROW}</button>
<p class="hint">Code ou mot de passe perdu ? <a href="{lost}" target="_blank" rel="noopener">Écrivez-nous sur WhatsApp</a>. Pas encore apporteur ? <a href="/devenir-apporteur">Envoyer ma candidature</a>.</p>
</form>

<div id="ap-app" hidden>
<div class="ap-tiles" id="ap-tiles"></div>
<div class="ap-tabs" role="tablist" aria-label="Espace apporteur">
<button type="button" role="tab" data-tab="inscrire" aria-selected="true">+ Inscrire un client</button>
<button type="button" role="tab" data-tab="clients" aria-selected="false">Mes clients</button>
<button type="button" role="tab" data-tab="commissions" aria-selected="false">Mes commissions</button>
<button type="button" role="tab" data-tab="documents" aria-selected="false">Mes documents</button>
<button type="button" role="tab" data-tab="lien" aria-selected="false">Mon lien</button>
<button type="button" class="ap-out" id="ap-logout">Se déconnecter</button>
</div>

<div class="ap-panel" data-panel="inscrire">
<form class="form" id="ap-form" novalidate>
<p class="hint" style="margin:0">À remplir pendant l'appel. Le client reçoit ensuite un lien personnel (par e-mail, et par WhatsApp si vous l'envoyez) pour vérifier son dossier, ajouter son passeport, accepter les conditions et payer.</p>
<fieldset><legend>1. Formule</legend>
<div class="choices">{plans}</div>
<p class="hint" style="margin:0">Un client qui a besoin d'un ITIN (rare : seulement pour Shopify Payments) ? Notez-le dans « Note pour l'équipe » : LLC Facile s'en occupe directement avec lui.</p>
</fieldset>
<fieldset><legend>2. Le client</legend>
<div class="f"><span class="lbl">Langue du client (e-mail et page de paiement)</span>
<div class="seg"><label><input type="radio" name="langue" value="fr" checked><span>Français</span></label><label><input type="radio" name="langue" value="ar"><span>Darija</span></label><label><input type="radio" name="langue" value="en"><span>English</span></label></div></div>
<div class="fields">
<div class="f"><label for="a-civ">Civilité</label><select id="a-civ" name="civilite"><option value="">—</option><option>Mme</option><option>M.</option></select></div>
<div class="f"><label for="a-prenom">Prénom <span class="req">*</span></label><input id="a-prenom" name="prenom" type="text" required></div>
<div class="f"><label for="a-nom">Nom <span class="req">*</span></label><input id="a-nom" name="nom" type="text" required><span class="hint">Comme sur le passeport.</span></div>
<div class="f"><label for="a-tel">Téléphone WhatsApp <span class="req">*</span></label><input id="a-tel" name="telephone" type="tel" dir="ltr" placeholder="+212 6…" required><span class="hint">Avec l'indicatif du pays.</span></div>
<div class="f"><label for="a-email">E-mail <span class="req">*</span></label><input id="a-email" name="email" type="email" dir="ltr" required></div>
<div class="f"><label for="a-pays">Pays de résidence <span class="req">*</span></label><input id="a-pays" name="pays_residence" type="text" value="Maroc" required></div>
<div class="f"><label for="a-ville">Ville <span class="req">*</span></label><input id="a-ville" name="ville" type="text" required></div>
<div class="f" style="grid-column:1/-1"><label for="a-adr">Adresse (facultatif)</label><input id="a-adr" name="adresse" type="text"><span class="hint">Le client pourra la compléter lui-même.</span></div>
</div></fieldset>
<fieldset><legend>3. La société</legend>
<div class="fields">
<div class="f"><label for="a-s1">Nom souhaité <span class="req">*</span></label><input id="a-s1" name="nom_societe_1" type="text" dir="ltr" required></div>
<div class="f"><label for="a-s2">2e choix</label><input id="a-s2" name="nom_societe_2" type="text" dir="ltr"></div>
<div class="f"><label for="a-act">Activité <span class="req">*</span></label><select id="a-act" name="activite" required><option value="">Choisir…</option>{acts}</select></div>
<div class="f" style="grid-column:1/-1"><label for="a-desc">Ce que fait le client (facultatif)</label><textarea id="a-desc" name="description_activite"></textarea></div>
<div class="f" style="grid-column:1/-1"><label for="a-note">Note pour l'équipe (facultatif)</label><textarea id="a-note" name="note" placeholder="Ex. : rappeler après 18 h, veut démarrer vite…"></textarea></div>
</div></fieldset>
<label class="check"><input type="checkbox" name="accord" required><span>Le client est d'accord pour être inscrit et pour recevoir son lien de paiement par e-mail et WhatsApp. Je ne lui ai fait aucune promesse d'impôt, de compte bancaire, de Stripe ou d'ITIN garanti.</span></label>
<div class="alert err" id="a-err" role="alert" hidden></div>
<button class="btn btn-gold" type="submit" id="a-submit">Créer le dossier et envoyer le lien de paiement au client {ARROW}</button>
<p class="hint" style="margin:10px 0 0">Le client reçoit tout de suite un lien personnel par e-mail (et vous pourrez aussi l'envoyer sur WhatsApp) : il vérifie ses informations, ajoute son passeport, accepte les conditions et paie par carte (en une fois, ou en 2 fois pour Launch et Premium). Le client vous est attribué automatiquement et votre commission est créée dès son paiement.</p>
</form>
<div class="done" id="a-done" hidden tabindex="-1"></div>
</div>

<div class="ap-panel" data-panel="clients" hidden><div id="ap-clients" class="ap-list"></div></div>
<div class="ap-panel" data-panel="commissions" hidden><div id="ap-com"></div></div>
<div class="ap-panel" data-panel="documents" hidden><div id="ap-docs" class="ap-list"></div></div>
<div class="ap-panel" data-panel="lien" hidden><div id="ap-lien"></div></div>
</div>
</div></section>'''
    return body, '<meta name="robots" content="noindex, nofollow">\n<script src="/assets/apporteur.js?v=19" defer></script>'


# ---------------------------------------------------------------- page client « finaliser » (3 langues, privée)
FIN = {
    "fr": {"k": "Votre dossier", "title": "Finalisez votre dossier", "lead": "Vérifiez vos informations, complétez votre adresse, ajoutez votre passeport puis payez en ligne de façon sécurisée.",
           "loading": "Chargement de votre dossier…", "bad": "Ce lien n'est pas valide ou a expiré. Écrivez-nous sur WhatsApp, nous vous renvoyons votre lien.",
           "recap": "Récapitulatif", "ref": "Dossier", "plan": "Formule", "amount": "Montant", "company": "Société souhaitée", "advisor": "Votre conseiller", "client": "Client",
           "s_addr": "1. Votre adresse", "s_doc": "2. Votre passeport", "s_ok": "3. Validation",
           "doc_ok": "Votre passeport est déjà dans le dossier. Vous pouvez en envoyer un nouveau si besoin.",
           "doc_later": "Pas sous la main ? Vous pourrez l'envoyer plus tard sur WhatsApp : nous démarrons le dépôt dès qu'il est reçu.",
           "submit": "Confirmer et passer au paiement", "pay_t": "Dernière étape : le paiement", "pay_d": "Paiement par carte, sécurisé par Stripe. Le montant est débité en euros.",
           "paid": "Merci, votre paiement est bien reçu ✅ Vous avez reçu la confirmation par e-mail. Nous vous tenons informé sur WhatsApp à chaque étape.",
           "cancel": "Ce dossier a été annulé. Écrivez-nous sur WhatsApp si c'est une erreur.",
           "err_req": "Merci de remplir les champs obligatoires.", "err_cgv": "Merci d'accepter les conditions générales de vente.",
           "err_file": "Fichier refusé : JPG, PNG ou PDF, 10 Mo maximum.", "err_net": "L'envoi n'a pas abouti. Réessayez ou écrivez-nous sur WhatsApp.", "sending": "Envoi en cours…", "redirect": "Redirection vers le paiement sécurisé…"},
    "ar": {"k": "الملف ديالك", "title": "كمّل الملف ديالك", "lead": "راجع المعلومات ديالك، كمّل العنوان، زيد الباسبور ومن بعد خلص أونلاين بأمان.",
           "loading": "كنحمّلو الملف ديالك…", "bad": "هاد الرابط ما صالحش ولا سالا. كتب لينا فالواتساب ونصيفطو ليك رابط جديد.",
           "recap": "ملخص", "ref": "الملف", "plan": "العرض", "amount": "المبلغ", "company": "سمية الشركة", "advisor": "المستشار ديالك", "client": "الزبون",
           "s_addr": "1. العنوان ديالك", "s_doc": "2. الباسبور", "s_ok": "3. التأكيد",
           "doc_ok": "الباسبور ديالك ديجا كاين فالملف. تقدر تصيفط واحد جديد إلا بغيتي.",
           "doc_later": "ماشي معاك دابا؟ تقدر تصيفطو من بعد فالواتساب: كنبداو التسجيل غير يوصل.",
           "submit": "نأكد ونمشي للخلاص", "pay_t": "آخر مرحلة: الخلاص", "pay_d": "الخلاص بالكارط، مأمّن بـ Stripe. المبلغ كيتخصم بالأورو.",
           "paid": "شكرا، توصلنا بالخلاص ديالك ✅ وصلك التأكيد فالإيميل. غادي نعلموك فالواتساب فكل مرحلة.",
           "cancel": "هاد الملف تلغى. كتب لينا فالواتساب إلا كان شي غلط.",
           "err_req": "عافاك عمّر الخانات الضرورية.", "err_cgv": "عافاك قبل الشروط العامة للبيع.",
           "err_file": "الملف ما تقبلش: JPG، PNG ولا PDF، حتى 10 ميغا.", "err_net": "ما تصيفطش. عاود ولا كتب لينا فالواتساب.", "sending": "كيتصيفط…", "redirect": "كنحولوك لصفحة الخلاص المؤمّنة…"},
    "en": {"k": "Your file", "title": "Complete your file", "lead": "Check your details, complete your address, add your passport, then pay securely online.",
           "loading": "Loading your file…", "bad": "This link is not valid or has expired. Write to us on WhatsApp and we will send you a new link.",
           "recap": "Summary", "ref": "File", "plan": "Package", "amount": "Amount", "company": "Company name requested", "advisor": "Your advisor", "client": "Client",
           "s_addr": "1. Your address", "s_doc": "2. Your passport", "s_ok": "3. Confirmation",
           "doc_ok": "Your passport is already in your file. You can upload a new one if needed.",
           "doc_later": "Not at hand? You can send it later on WhatsApp: we start the filing as soon as we receive it.",
           "submit": "Confirm and go to payment", "pay_t": "Last step: payment", "pay_d": "Card payment secured by Stripe. The amount is charged in euros.",
           "paid": "Thank you, your payment has been received ✅ You received the confirmation by e-mail. We will keep you updated on WhatsApp at each step.",
           "cancel": "This file has been cancelled. Write to us on WhatsApp if this is a mistake.",
           "err_req": "Please fill in the required fields.", "err_cgv": "Please accept the terms of sale.",
           "err_file": "File refused: JPG, PNG or PDF, 10 MB max.", "err_net": "Sending failed. Try again or write to us on WhatsApp.", "sending": "Sending…", "redirect": "Redirecting to secure payment…"},
}


def p_finalize(lang):
    o = LANGS[lang]["order"]
    f = FIN[lang]
    wa = wa_link(WA_MA, {"fr": "Bonjour, j'ai une question sur mon dossier LLC Facile.", "ar": "السلام، عندي سؤال على الملف ديالي فـ LLC Facile.", "en": "Hello, I have a question about my LLC Facile file."}[lang])
    i18n = json.dumps({**f, "plans": PLAN_NAMES}, ensure_ascii=False)
    body = page_head(f["k"], f["title"], f["lead"]) + f'''<section class="band light"><div class="wrap" style="max-width:860px" id="fin" data-endpoint="{APPORTEUR_URL}">
<p id="fin-loading">{e(f["loading"])}</p>
<div class="alert err" id="fin-bad" hidden>{e(f["bad"])} <a href="{e(wa)}" target="_blank" rel="noopener">WhatsApp</a></div>
<div id="fin-main" hidden>
<div class="card" style="margin-bottom:24px"><h2 style="font-size:22px;margin:0 0 12px">{e(f["recap"])}</h2><dl class="recap" id="fin-recap"></dl></div>
<div class="done" id="fin-state" hidden></div>
<form class="form" id="fin-form" novalidate>
<fieldset><legend>{e(f["s_addr"])}</legend><div class="fields">
<div class="f" style="grid-column:1/-1"><label for="adresse">{e(o["adresse"])} <span class="req">*</span></label><input id="adresse" name="adresse" type="text" autocomplete="street-address" required></div>
<div class="f"><label for="code_postal">{e(o["cp"])}</label><input id="code_postal" name="code_postal" type="text" autocomplete="postal-code"></div>
<div class="f"><label for="ville">{e(o["ville"])} <span class="req">*</span></label><input id="ville" name="ville" type="text" autocomplete="address-level2" required></div>
<div class="f"><label for="date_naissance">{e(o["naissance"])}</label><input id="date_naissance" name="date_naissance" type="date"></div>
<div class="f"><label for="nationalite">{e(o["nationalite"])}</label><input id="nationalite" name="nationalite" type="text"></div>
</div></fieldset>
<fieldset><legend>{e(f["s_doc"])}</legend>
<p class="hint" id="fin-doc-ok" hidden>{e(f["doc_ok"])}</p>
<div class="f"><label for="piece_identite">{e(o["passport"])}</label>
<input id="piece_identite" name="piece_identite" type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" aria-describedby="h-piece">
<span class="hint" id="h-piece">{e(o["passport_hint"])} {e(f["doc_later"])}</span></div>
</fieldset>
<fieldset><legend>{e(f["s_ok"])}</legend>
<label class="check"><input type="checkbox" name="accepte_cgv" value="1" required><span>{o["cgv_html"]}</span></label>
<label class="check"><input type="checkbox" name="demarrage_immediat" value="1"><span>{e(o["start_now"])}</span></label>
<p class="hint">{e(o["privacy"])}</p>
</fieldset>
<div class="alert err" id="fin-err" role="alert" hidden></div>
<button class="btn btn-gold" type="submit" id="fin-submit">{e(f["submit"])} {ARROW}</button>
</form>
<div class="done" id="fin-pay" hidden tabindex="-1">
<h2 style="font-size:26px">{e(f["pay_t"])}</h2><p>{e(f["pay_d"])}</p>
<p class="hint" id="fin-itin-hint" hidden>{e(o["itin_pay_hint"])}</p>
<p class="hint" id="fin-2x-hint" hidden>{e(o["pay_2x_hint"])}</p>
<div class="row"><a class="btn btn-gold" id="fin-pay-btn" href="#" hidden>{e(o["pay_btn"])} {ARROW}</a>
<a class="btn btn-line" id="fin-pay-2x" href="#" hidden>{e(o["pay_2x"])} {ARROW}</a>
<a class="btn btn-line" id="fin-pay-itin" href="#" hidden>{e(o["pay_itin"])} {ARROW}</a>
<a class="btn btn-navy" href="{e(wa)}" target="_blank" rel="noopener">{CHAT} {e(o["done_wa"])}</a></div>
{paybadge(lang, "paybadge pb-order")}
</div>
</div>
<script type="application/json" id="fin-i18n">{i18n}</script>
</div></section>'''
    return body, '<meta name="robots" content="noindex, nofollow">\n<script src="/assets/finaliser.js?v=4" defer></script>'


# Page « paiements » : services à régler hors formulaire (maintenance des années suivantes, ITIN, comptabilité).
# Non indexée, absente du menu : on envoie le lien au client.
SV = {
    "fr": {"k": "Paiements", "title": "Régler un service LLC Facile", "lead": "Vous êtes déjà client ? Réglez ici votre maintenance annuelle ou un service complémentaire. Pour une nouvelle LLC, passez par la page Commander.",
           "pay": "Payer", "ask": "Demander sur WhatsApp", "itin_d": "Demande de numéro fiscal individuel (ITIN) auprès de l'IRS, si vous ne l'avez pas pris avec votre formule.",
           "after": "Après le paiement, envoyez-nous votre numéro de dossier (LLC-…) ou le nom de votre LLC sur WhatsApp, pour que nous rattachions le paiement à votre dossier.",
           "new": "Pas encore de LLC ?", "new_btn": "Commander ma LLC", "secure": "Paiement sécurisé par Stripe, en euros.",
           "wa_renew": "Bonjour, je souhaite régler la maintenance annuelle de ma LLC.", "wa_ask": "Bonjour, je suis intéressé(e) par ce service LLC Facile :"},
    "ar": {"k": "الخلاص", "title": "خلص شي خدمة ديال LLC Facile", "lead": "نتا ديجا كليان عندنا؟ خلص هنا الصيانة السنوية ولا شي خدمة زايدة. باش تحل LLC جديدة، دوز من صفحة الطلب.",
           "pay": "خلص", "ask": "سول فالواتساب", "itin_d": "طلب الرقم الضريبي الشخصي (ITIN) عند IRS، إلا ما خديتيهش مع العرض ديالك.",
           "after": "من بعد الخلاص، صيفط لينا رقم الملف ديالك (LLC-…) ولا سمية LLC ديالك فالواتساب، باش نربطو الخلاص بالملف ديالك.",
           "new": "مازال ما عندكش LLC؟", "new_btn": "طلب LLC ديالي", "secure": "خلاص مؤمّن بـ Stripe، باليورو.",
           "wa_renew": "السلام، بغيت نخلص الصيانة السنوية ديال LLC ديالي.", "wa_ask": "السلام، مهتم بهاد الخدمة ديال LLC Facile:"},
    "en": {"k": "Payments", "title": "Pay for an LLC Facile service", "lead": "Already a client? Pay your annual maintenance or an extra service here. For a new LLC, use the Order page.",
           "pay": "Pay", "ask": "Ask on WhatsApp", "itin_d": "Individual Taxpayer Identification Number (ITIN) application with the IRS, if you did not take it with your package.",
           "after": "After paying, send us your file number (LLC-…) or your LLC's name on WhatsApp so we can link the payment to your file.",
           "new": "No LLC yet?", "new_btn": "Order my LLC", "secure": "Secure payment by Stripe, in euros.",
           "wa_renew": "Hello, I would like to pay the annual maintenance of my LLC.", "wa_ask": "Hello, I am interested in this LLC Facile service:"},
}


def p_services(lang):
    t = LANGS[lang]
    p = t["pricing"]
    v = SV[lang]
    wa_num = WA_MA if lang == "ar" else WA_FR

    def card(title, price, desc, btn):
        return (f'<div class="extra gold"><div style="flex:1 1 420px;display:flex;flex-direction:column;gap:6px">'
                f'<strong style="font-size:18px">{title} {price}</strong><span>{e(desc)}</span></div>{btn}</div>\n')

    def pay(link):
        return f'<a class="btn btn-gold" href="{e(link)}" target="_blank" rel="noopener">{e(v["pay"])} {ARROW}</a>'

    def ask(txt):
        return f'<a class="btn btn-line" href="{e(wa_link(wa_num, txt))}" target="_blank" rel="noopener">{CHAT} {e(v["ask"])}</a>'

    cards = card(e(p["renew_t"]), money(*RENEW, lang, per=p["per_year"]), p["renew_d"], pay(LINK_RENEW))
    cards += card(e(p["itin_t"].rstrip(" ,:،")) + ("" if lang == "ar" else " :"), money(*ITIN, lang), v["itin_d"], pay(LINK_ITIN))
    c = p["compta"]
    for it in c["items"]:
        cards += card(e(it["name"]), e(it.get("from", "")) + money(*COMPTA[it["k"]], lang, per=it["per"]), it["d"],
                      ask(v["wa_ask"] + " " + it["name"].rstrip(" :")))
    body = (f'<section class="band dark"><div class="wrap">\n'
            f'<div class="toolbar"><div class="head" style="margin:0"><span class="kicker">{e(v["k"])}</span><h1>{e(v["title"])}</h1>'
            f'<p class="lead">{e(v["lead"])}</p></div>{cur_toggle(lang)}</div>\n{cards}'
            f'<p class="hint" style="margin-top:22px">{e(v["secure"])} {e(v["after"])}</p>\n'
            f'<p class="hint">{e(c["note"])}</p>\n'
            f'<div class="row" style="margin-top:20px"><a class="btn btn-wa" href="{e(wa_link(wa_num, v["wa_renew"]))}" target="_blank" rel="noopener">{CHAT} WhatsApp</a>\n'
            f'<a class="btn btn-line" href="{href(lang, "order")}">{e(v["new"])} {e(v["new_btn"])} {ARROW}</a></div>\n'
            f'</div></section>')
    return body, '<meta name="robots" content="noindex, nofollow">'


# ---------------------------------------------------------------- candidature apporteur (FR)
CANDIDATURE_URL = "https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-candidature"


def p_apply(lang):
    """Formulaire « Devenir apporteur d'affaires » : toutes les infos pour établir le contrat (français uniquement)."""
    def fld(name, label, req=False, typ="text", ac="", hint="", full=False):
        r = ' <span class="req">*</span>' if req else ""
        st = ' style="grid-column:1/-1"' if full else ""
        hh = f'<span class="hint">{e(hint)}</span>' if hint else ""
        a = f' autocomplete="{ac}"' if ac else ""
        return f'<div class="f"{st}><label for="c-{name}">{e(label)}{r}</label><input id="c-{name}" name="{name}" type="{typ}"{a}{" required" if req else ""}>{hh}</div>'

    def sel(name, label, options, req=False):
        r = ' <span class="req">*</span>' if req else ""
        ops = '<option value="">Choisir…</option>' + "".join(f'<option>{e(o)}</option>' for o in options)
        return f'<div class="f"><label for="c-{name}">{e(label)}{r}</label><select id="c-{name}" name="{name}"{" required" if req else ""}>{ops}</select></div>'

    steps = [("Vous remplissez ce formulaire", "Vos informations et une photo de votre pièce d'identité : c'est tout ce qu'il faut pour votre contrat."),
             ("Nous préparons votre contrat", "Votre contrat d'apporteur d'affaires indépendant, à votre nom, avec votre date de démarrage."),
             ("Vous signez", "Vous le relisez tranquillement et vous nous le renvoyez signé."),
             ("Vous recevez votre accès privé", "Votre code et votre mot de passe pour votre espace apporteur : vos contacts, vos clients et vos commissions.")]
    steps_html = "".join(f'<li class="card"><span class="num">0{n}</span><h3>{e(t)}</h3><p>{e(d)}</p></li>' for n, (t, d) in enumerate(steps, 1))
    wa = wa_link(WA_MA, "Bonjour, j'ai une question sur la candidature d'apporteur d'affaires LLC Facile.")
    body = f'''<section class="band dark" style="padding-bottom:48px"><div class="wrap"><div class="head" style="margin-bottom:0">
<span class="kicker">Rejoindre l'équipe · Partenaire indépendant</span>
<h1>Je deviens apporteur d'affaires</h1>
<p class="lead">Remplissez ce formulaire : nous préparons votre contrat, et dès la signature vous recevez votre accès privé à l'espace apporteur. Gratuit et sans engagement de durée.</p>
</div></div></section>
{sarl_band("fr", v=PARTNER_SARL)}
<section class="band"><div class="wrap">
<ol class="grid" style="list-style:none;margin:0 0 32px;padding:0">{steps_html}</ol>
<div style="max-width:860px;margin:0 auto">
<form class="form" id="cand" novalidate data-endpoint="{CANDIDATURE_URL}">
<div class="hp" aria-hidden="true"><label>Site <input type="text" name="site_url" tabindex="-1" autocomplete="off"></label></div>
<fieldset><legend>Votre identité</legend><div class="fields">
{sel("civilite", "Civilité", ["Mme", "M."])}
{fld("prenom", "Prénom", True, ac="given-name")}
{fld("nom", "Nom", True, ac="family-name")}
{fld("date_naissance", "Date de naissance", True, "date", "bday")}
{fld("lieu_naissance", "Lieu de naissance (ville, pays)")}
{fld("nationalite", "Nationalité")}
</div></fieldset>
<fieldset><legend>Votre pièce d'identité</legend><div class="fields">
{sel("type_piece", "Type de pièce", ["CIN (carte nationale marocaine)", "Passeport", "Carte de séjour", "Carte d'identité (Europe)"], True)}
{fld("numero_piece", "Numéro de la pièce", True)}
<div class="f"><label for="c-piece_recto">Photo de la pièce, recto (ou page photo du passeport) <span class="req">*</span></label><input id="c-piece_recto" name="piece_recto" type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" required><span class="hint">JPG, PNG ou PDF, 10 Mo maximum. Photo nette, les quatre coins visibles.</span></div>
<div class="f"><label for="c-piece_verso">Photo de la pièce, verso</label><input id="c-piece_verso" name="piece_verso" type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"><span class="hint">Pour une CIN ou une carte de séjour.</span></div>
</div></fieldset>
<fieldset><legend>Vos coordonnées</legend><div class="fields">
{fld("adresse", "Adresse", True, ac="street-address", full=True)}
{fld("code_postal", "Code postal", ac="postal-code")}
{fld("ville", "Ville", True, ac="address-level2")}
{sel("pays", "Pays de résidence", ["Maroc", "France", "Belgique", "Suisse", "Tunisie", "Autre"], True)}
{fld("telephone", "Téléphone WhatsApp", True, "tel", "tel", "Avec l'indicatif, par exemple +212 6…")}
{fld("email", "E-mail", True, "email", "email", "Vous y recevrez les alertes quand vos clients paient.")}
</div></fieldset>
<fieldset><legend>Statut et paiement de vos commissions</legend><div class="fields">
{sel("statut_juridique", "Votre statut", ["Particulier (pas encore de statut)", "Auto-entrepreneur (Maroc)", "Micro-entrepreneur (France)", "Société", "Autre"])}
{fld("if_ice", "IF / ICE / SIRET (si vous en avez)")}
{sel("mode_paiement", "Recevoir mes commissions par", ["Cash Plus", "Virement bancaire"])}
{fld("rib", "RIB ou numéro Cash Plus (facultatif)", hint="Vous pourrez le donner plus tard.")}
</div></fieldset>
<fieldset><legend>Votre profil</legend><div class="fields">
{sel("disponibilite", "Votre disponibilité", ["Quelques heures par semaine", "Mi-temps", "Temps plein"])}
<div class="f" style="grid-column:1/-1"><label for="c-experience">Votre expérience (vente, centre d'appel, téléphone…)</label><textarea id="c-experience" name="experience" rows="3"></textarea></div>
<div class="f" style="grid-column:1/-1"><label for="c-message">Un message pour nous (facultatif)</label><textarea id="c-message" name="message" rows="3"></textarea></div>
</div></fieldset>
<fieldset><legend>Validation</legend>
<label class="check"><input type="checkbox" name="accepte_conditions" value="1" required><span>J'accepte que ces informations servent à établir mon contrat d'apporteur d'affaires indépendant. Elles restent confidentielles (loi 09-08 et RGPD) et ma pièce d'identité n'est visible que par l'équipe LLC Facile. <span class="req">*</span></span></label>
<p class="hint">Apporteur d'affaires = partenaire indépendant, pas un emploi salarié. Aucun frais d'inscription.</p>
</fieldset>
<div class="alert err" id="cand-err" role="alert" hidden></div>
<button class="btn btn-gold" type="submit" id="cand-submit">Envoyer ma candidature {ARROW}</button>
</form>
<div class="done" id="cand-done" hidden tabindex="-1">
<h2 style="font-size:28px">Merci, votre candidature est bien envoyée !</h2>
<p>Nous la vérifions et revenons vers vous très vite sur WhatsApp avec votre contrat personnalisé. Dès la signature, vous recevez votre code et votre mot de passe pour votre espace privé apporteur.</p>
<p class="hint">Un e-mail de confirmation vient de vous être envoyé (pensez à regarder dans les spams).</p>
<div class="row"><a class="btn btn-wa" href="{e(wa)}" target="_blank" rel="noopener">{CHAT} Nous écrire sur WhatsApp</a><a class="btn btn-line" href="/">Retour à l'accueil</a></div>
</div>
</div>
</div></section>'''
    return body, '<script src="/assets/candidature.js?v=1" defer></script>'


# Page « paiement confirmé » : page de retour après un paiement Stripe (à régler dans chaque Payment Link :
# « Après le paiement » -> « Rediriger vers votre site » -> https://llcfacile.com/paiement-confirme).
# Le numéro de dossier vient de sessionStorage (llcf_ref, posé avant la redirection vers Stripe) ou de ?ref=.
PAID = {
    "fr": {"k": "Paiement confirmé", "title": "Merci, votre paiement est bien reçu !", "ref": "Votre numéro de dossier :",
           "lead": "Votre dossier est ouvert et nous commençons la création de votre LLC aux États-Unis. Vous allez recevoir un e-mail de confirmation avec votre guide client et votre lien personnel pour suivre votre dossier étape par étape (pensez à regarder dans les spams).",
           "next_t": "La suite", "next": ["Sous 24 à 48 h ouvrées : nous vérifions votre dossier et le nom de votre société.",
                                          "Ensuite : dépôt au Wyoming, operating agreement et demande d'EIN.",
                                          "Nous vous tenons informé sur WhatsApp à chaque étape."],
           "wa": "Bonjour, je viens de payer ma LLC. Mon numéro de dossier :", "home": "Retour à l'accueil", "wa_btn": "Nous écrire sur WhatsApp"},
    "ar": {"k": "تأكيد الخلاص", "title": "شكرا، توصلنا بالخلاص ديالك!", "ref": "رقم الملف ديالك:",
           "lead": "الملف ديالك تحل وبدينا الخدمة على LLC ديالك فأمريكا. غادي يوصلك إيمايل ديال التأكيد مع دليل الزبون والرابط الشخصي باش تتبع الملف ديالك مرحلة بمرحلة (شوف حتى فالسبام).",
           "next_t": "شنو اللي جاي", "next": ["من 24 حتى 48 ساعة ديال الخدمة: كنراجعو الملف وسمية الشركة.",
                                               "من بعد: التسجيل فوايومينغ، operating agreement وطلب EIN.",
                                               "غادي نعلموك فالواتساب فكل مرحلة."],
           "wa": "السلام، يالاه خلصت LLC ديالي. رقم الملف ديالي:", "home": "الرجوع للصفحة الرئيسية", "wa_btn": "كتب لينا فالواتساب"},
    "en": {"k": "Payment confirmed", "title": "Thank you, your payment has been received!", "ref": "Your file number:",
           "lead": "Your file is open and we are starting work on your US LLC. You will receive a confirmation e-mail with your client guide and your personal link to track your file step by step (check your spam folder too).",
           "next_t": "What happens next", "next": ["Within 24 to 48 business hours: we check your file and your company name.",
                                                    "Then: filing in Wyoming, operating agreement and EIN application.",
                                                    "We keep you updated on WhatsApp at each step."],
           "wa": "Hello, I have just paid for my LLC. My file number:", "home": "Back to home", "wa_btn": "Message us on WhatsApp"},
}


def p_paid(lang):
    v = PAID[lang]
    wa_num = WA_MA if lang == "ar" else WA_FR
    nxt = "".join(f"<li>{e(x)}</li>" for x in v["next"])
    body = f'''<section class="band dark"><div class="wrap" style="max-width:820px;text-align:center">
<div style="width:84px;height:84px;margin:0 auto 18px;border-radius:50%;background:#E8A33D;color:#0B1A33;display:flex;align-items:center;justify-content:center;font-size:46px;font-weight:800" aria-hidden="true">✓</div>
<span class="kicker">{e(v["k"])}</span>
<h1>{e(v["title"])}</h1>
<p class="lead" id="paid-ref" hidden>{e(v["ref"])} <strong dir="ltr" style="color:#E8A33D"></strong></p>
<p class="lead">{e(v["lead"])}</p>
</div></section>
<section class="band"><div class="wrap" style="max-width:820px">
<article class="card soft"><h2 style="font-size:24px">{e(v["next_t"])}</h2><ul>{nxt}</ul></article>
<div class="row" style="margin-top:22px;justify-content:center">
<a class="btn btn-wa" id="paid-wa" href="{e(wa_link(wa_num, v["wa"]))}" data-base="{e(v["wa"])}" data-num="{e(wa_num)}" target="_blank" rel="noopener">{CHAT} {e(v["wa_btn"])}</a>
<a class="btn btn-line" href="{href(lang, "home")}">{e(v["home"])}</a></div>
</div></section>
<script>(function(){{var r=new URLSearchParams(location.search).get('ref');try{{r=r||sessionStorage.getItem('llcf_ref')}}catch(_){{}}
if(!r||!/^LLC-\\d{{6}}-[A-Z0-9]{{6}}$/.test(r))return;var p=document.getElementById('paid-ref');p.querySelector('strong').textContent=r;p.hidden=false;
var w=document.getElementById('paid-wa');w.href='https://wa.me/'+w.dataset.num.replace(/[^0-9]/g,'')+'?text='+encodeURIComponent(w.dataset.base+' '+r);}})();</script>'''
    return body, '<meta name="robots" content="noindex, nofollow">'


# Page « suivi de dossier » : lien personnel du client (?r=<référence>&t=<jeton_client>), envoyé dans l'e-mail
# de bienvenue et copiable depuis l'admin. Logique : assets/suivi.js, données : fonction llcfacile-suivi.
# Étapes visibles par le client = mêmes clés que STEPS dans admin/admin.js (cochées par Angélica dans l'admin).
# f : formules concernées (b basic, u ultimate, l ultimate_launch, p premium) ; itin : seulement avec l'option.
TRACK_STEPS = [
    ("verif", "bulp", 0), ("nom", "bulp", 0), ("depot", "bulp", 0), ("statuts", "bulp", 0), ("oa", "bulp", 0),
    ("ein_envoi", "bulp", 0), ("ein_recu", "bulp", 0), ("tel", "bulp", 0),
    ("banque", "ulp", 0), ("stripe", "ulp", 0), ("paypal", "ulp", 0),
    ("shopify", "lp", 0), ("shop_pay", "lp", 0), ("lancement", "lp", 0),
    ("itin_dossier", "bulp", 1), ("itin_envoi", "bulp", 1), ("itin_recu", "bulp", 1),
    ("compta", "p", 0), ("f5472", "p", 0), ("rapport1", "p", 0),
    ("livraison", "bulp", 0),
]
TRACK = {
    "fr": {"k": "Suivi de votre dossier", "title": "Où en est votre LLC ?", "loading": "Chargement de votre dossier…",
           "bad": "Ce lien de suivi n'est pas valide. Vérifiez qu'il est complet (copiez-le depuis votre e-mail de bienvenue) ou écrivez-nous sur WhatsApp.",
           "hello": "Bonjour", "ref": "Dossier", "company": "Société", "plan": "Formule", "created": "Date de création", "ein": "EIN",
           "pending_name": "(nom en cours de validation)", "progress": "Avancement", "of": "sur", "steps_t": "Les étapes de votre dossier",
           "now": "En cours", "done": "Fait", "todo": "À venir",
           "pay_t": "Paiement", "paid": "Formule payée", "unpaid": "En attente de votre paiement",
           "dep": "Acompte payé", "bal": "Solde", "bal_paid": "Solde payé – formule entièrement réglée",
           "bal_due": "à régler avant la livraison de votre boutique (nous vous enverrons le lien)", "bal_btn": "Payer le solde",
           "itin_paid": "Option ITIN payée", "itin_due": "Option ITIN : en attente du paiement",
           "docs_t": "Vos documents", "docs_none": "Vos documents (statuts, operating agreement, lettre EIN…) apparaîtront ici dès qu'ils sont prêts.",
           "dl": "Télécharger", "docs_note": "Lien de téléchargement valable 1 heure : rechargez la page si besoin.",
           "cancel": "Ce dossier est annulé. Pour toute question, écrivez-nous sur WhatsApp.",
           "finished": "Votre dossier est terminé : tous vos documents vous ont été remis. Merci pour votre confiance !",
           "updated": "Mis à jour à chaque étape par notre équipe.", "wa_btn": "Une question ? WhatsApp",
           "wa": "Bonjour, j'ai une question sur mon dossier", "private": "Ce lien est personnel : ne le partagez pas.",
           "steps": {"verif": "Dossier et paiement vérifiés", "nom": "Nom de la société validé", "depot": "Dépôt de la LLC au Wyoming",
                     "statuts": "Société enregistrée (Articles of Organization)", "oa": "Operating agreement signé",
                     "ein_envoi": "Demande d'EIN envoyée à l'IRS", "ein_recu": "EIN reçu", "tel": "Numéro américain activé",
                     "banque": "Compte bancaire pro US", "stripe": "Stripe activé", "paypal": "PayPal Business ouvert",
                     "shopify": "Boutique en ligne créée", "shop_pay": "Paiements branchés sur la boutique", "lancement": "Boutique lancée",
                     "itin_dossier": "Dossier ITIN (W-7) préparé", "itin_envoi": "Dossier ITIN envoyé à l'IRS", "itin_recu": "ITIN reçu",
                     "compta": "Comptabilité de la 1re année", "f5472": "Déclaration fédérale de la 1re année déposée",
                     "rapport1": "1er rapport annuel du Wyoming + agent de la 2e année", "livraison": "Dossier complet remis"}},
    "ar": {"k": "تتبع الملف ديالك", "title": "فين وصلات LLC ديالك؟", "loading": "كنحملو الملف ديالك…",
           "bad": "هاد الرابط ديال التتبع ماشي صحيح. تأكد بلي كامل (نسخو من الإيمايل ديال الترحيب) ولا كتب لينا فالواتساب.",
           "hello": "السلام", "ref": "الملف", "company": "الشركة", "plan": "العرض", "created": "تاريخ التأسيس", "ein": "EIN",
           "pending_name": "(السمية كنتأكدو منها)", "progress": "التقدم", "of": "من", "steps_t": "المراحل ديال الملف ديالك",
           "now": "دابا", "done": "تدار", "todo": "جاية",
           "pay_t": "الخلاص", "paid": "العرض مخلص", "unpaid": "كنتسناو الخلاص ديالك",
           "dep": "التسبيق مخلص", "bal": "الباقي", "bal_paid": "الباقي مخلص – العرض مخلص كامل",
           "bal_due": "كيتخلص قبل ما نسلمو ليك المتجر (غادي نصيفطو ليك الرابط)", "bal_btn": "خلص الباقي",
           "itin_paid": "اختيار ITIN مخلص", "itin_due": "اختيار ITIN: كنتسناو الخلاص",
           "docs_t": "الوثائق ديالك", "docs_none": "الوثائق ديالك (الستاتو، operating agreement، رسالة EIN…) غادي يبانو هنا غير يوجدو.",
           "dl": "تحميل", "docs_note": "رابط التحميل صالح ساعة وحدة: عاود حمل الصفحة إلا احتاجيتي.",
           "cancel": "هاد الملف تلغى. لأي سؤال، كتب لينا فالواتساب.",
           "finished": "الملف ديالك سالا: سلمنا ليك كاع الوثائق. شكرا على الثقة!",
           "updated": "الفريق ديالنا كيحدثو فكل مرحلة.", "wa_btn": "عندك سؤال؟ واتساب",
           "wa": "السلام، عندي سؤال على الملف ديالي", "private": "هاد الرابط شخصي: ما تعطيهش لحتى واحد.",
           "steps": {"verif": "الملف والخلاص تراجعو", "nom": "سمية الشركة تأكدات", "depot": "تسجيل LLC فوايومينغ",
                     "statuts": "الشركة تسجلات (Articles of Organization)", "oa": "Operating agreement توقع",
                     "ein_envoi": "طلب EIN تصيفط لـIRS", "ein_recu": "EIN وصل", "tel": "الرقم الأمريكي تفعل",
                     "banque": "الحساب البنكي المهني فأمريكا", "stripe": "Stripe تفعل", "paypal": "PayPal Business تحل",
                     "shopify": "المتجر الإلكتروني توجد", "shop_pay": "الخلاص تربط بالمتجر", "lancement": "المتجر خدام",
                     "itin_dossier": "ملف ITIN (W-7) واجد", "itin_envoi": "ملف ITIN تصيفط لـIRS", "itin_recu": "ITIN وصل",
                     "compta": "المحاسبة ديال العام الأول", "f5472": "التصريح الفيدرالي ديال العام الأول تصيفط",
                     "rapport1": "أول تقرير سنوي فوايومينغ + الوكيل ديال العام الثاني", "livraison": "الملف كامل تسلم"}},
    "en": {"k": "Your file tracking", "title": "Where is your LLC at?", "loading": "Loading your file…",
           "bad": "This tracking link is not valid. Make sure it is complete (copy it from your welcome e-mail) or message us on WhatsApp.",
           "hello": "Hello", "ref": "File", "company": "Company", "plan": "Package", "created": "Formation date", "ein": "EIN",
           "pending_name": "(name being checked)", "progress": "Progress", "of": "of", "steps_t": "Your file, step by step",
           "now": "In progress", "done": "Done", "todo": "Upcoming",
           "pay_t": "Payment", "paid": "Package paid", "unpaid": "Waiting for your payment",
           "dep": "Deposit paid", "bal": "Balance", "bal_paid": "Balance paid – package fully paid",
           "bal_due": "due before your store is delivered (we will send you the link)", "bal_btn": "Pay the balance",
           "itin_paid": "ITIN option paid", "itin_due": "ITIN option: waiting for payment",
           "docs_t": "Your documents", "docs_none": "Your documents (articles, operating agreement, EIN letter…) will appear here as soon as they are ready.",
           "dl": "Download", "docs_note": "Download links are valid for 1 hour: reload the page if needed.",
           "cancel": "This file has been cancelled. For any question, message us on WhatsApp.",
           "finished": "Your file is complete: all your documents have been delivered. Thank you for your trust!",
           "updated": "Updated by our team at every step.", "wa_btn": "A question? WhatsApp",
           "wa": "Hello, I have a question about my file", "private": "This link is personal: please do not share it.",
           "steps": {"verif": "File and payment checked", "nom": "Company name approved", "depot": "LLC filed in Wyoming",
                     "statuts": "Company registered (Articles of Organization)", "oa": "Operating agreement signed",
                     "ein_envoi": "EIN application sent to the IRS", "ein_recu": "EIN received", "tel": "US phone number activated",
                     "banque": "US business bank account", "stripe": "Stripe activated", "paypal": "PayPal Business opened",
                     "shopify": "Online store created", "shop_pay": "Payments connected to the store", "lancement": "Store launched",
                     "itin_dossier": "ITIN file (W-7) prepared", "itin_envoi": "ITIN file sent to the IRS", "itin_recu": "ITIN received",
                     "compta": "First-year bookkeeping", "f5472": "First-year federal filing done",
                     "rapport1": "First Wyoming annual report + agent for year 2", "livraison": "Complete file delivered"}},
}


def p_track(lang):
    v = TRACK[lang]
    wa_num = WA_MA if lang == "ar" else WA_FR
    i18n = dict(v, plans={k: n for k, n in PLAN_NAMES.items()}, list=TRACK_STEPS, wa_num=wa_num)
    i18n_json = json.dumps(i18n, ensure_ascii=False).replace("</", "<\\/")
    body = f'''<section class="band dark" style="padding-bottom:40px"><div class="wrap" style="max-width:860px;text-align:center">
<span class="kicker">{e(v["k"])}</span>
<h1>{e(v["title"])}</h1>
<p class="lead" id="tr-hello" hidden></p>
</div></section>
<section class="band light" style="padding-top:32px"><div class="wrap tr" id="tr" data-endpoint="{SUIVI_URL}" style="max-width:860px">
<p class="hint" id="tr-loading">{e(v["loading"])}</p>
<div class="alert err" id="tr-bad" role="alert" hidden>{e(v["bad"])}</div>
<div id="tr-main" hidden>
<div class="alert" id="tr-banner" hidden></div>
<div class="tr-head card">
<dl class="tr-info" id="tr-info"></dl>
<div class="tr-prog"><div class="tr-prog-l"><span>{e(v["progress"])}</span><strong id="tr-pct"></strong></div>
<div class="tr-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" id="tr-bar"><span></span></div></div>
</div>
<div class="tr-grid">
<article class="card"><h2>{e(v["steps_t"])}</h2><ol class="tr-steps" id="tr-steps"></ol><p class="hint">{e(v["updated"])}</p></article>
<div class="tr-side">
<article class="card"><h2>{e(v["pay_t"])}</h2><ul class="tr-pay" id="tr-pay"></ul></article>
<article class="card"><h2>{e(v["docs_t"])}</h2><div id="tr-docs"></div></article>
</div></div>
</div>
<div class="row" style="margin-top:24px;justify-content:center">
<a class="btn btn-wa" id="tr-wa" href="{e(wa_link(wa_num, v["wa"]))}" target="_blank" rel="noopener">{CHAT} {e(v["wa_btn"])}</a></div>
<p class="hint" style="text-align:center;margin-top:14px">{e(v["private"])}</p>
<script type="application/json" id="tr-i18n">{i18n_json}</script>
</div></section>'''
    return body, '<meta name="robots" content="noindex, nofollow">\n<script src="/assets/suivi.js?v=1" defer></script>'


# ---------------------------------------------------------------- visibilité Google + IA
# Noms sous lesquels les gens cherchent la marque (fautes et variantes comprises)
ALT_NAMES = ["LLC facile", "LLCFacile", "llcfacile.com", "LLC Facile.com", "LLC facilement", "LLC-Facile"]
AREAS = [{"@type": "Country", "name": n} for n in ("Maroc", "France", "Belgique", "Suisse", "Tunisie", "Canada")]


def offers_ld(lang):
    """Offres détaillées (contenu de chaque formule) pour Google et les assistants IA."""
    pl = LANGS[lang]["pricing"]["plans"]
    return [{"@type": "Offer", "name": pl[k]["name"], "description": pl[k]["desc"] + " " + " ; ".join(pl[k]["features"]),
             "price": PRICES[k][0], "priceCurrency": "EUR", "url": SITE + href(lang, "order") + "?formule=" + k,
             "availability": "https://schema.org/InStock"} for k in PRICES]


def country_links(lang):
    if lang != "fr":
        return ""
    t = LANGS["fr"]
    links = " · ".join(f'<a href="{href("fr", k)}">{e(t["countries"][k]["title"])}</a>' for k in COUNTRIES)
    return f'<p class="countries">{e(t["countries_others"])} {links}</p>\n'


def make_country(key):
    def p_country(lang):
        t = LANGS["fr"]
        c = t["countries"][key]
        cur = {"eur": 0, "mad": 1, "chf": 2}[c["cur"]]
        price_line = " · ".join(f'{t["pricing"]["plans"][k]["name"]} {PRICES[k][cur]:,}'.replace(",", " ") + (" €" if cur == 0 else " DH" if cur == 1 else " CHF") for k in PRICES)
        why = "".join(f'<article class="card"><h3>{e(a)}</h3><p>{e(b)}</p></article>' for a, b in c["why"])
        local = "".join(f'<article class="card"><h3>{e(a)}</h3><p>{e(b)}</p></article>' for a, b in c["local"])
        others = " · ".join(f'<a href="{href("fr", k)}">{e(t["countries"][k]["title"])}</a>' for k in COUNTRIES if k != key)
        body = page_head(t["countries_k"] + " · " + c["name"], c["title"], c["lead"]) + f'''<section class="band"><div class="wrap">
<div class="card soft"><span class="kicker">{e(t["countries_short"])}</span><h2 style="font-size:26px">{e(c["faq"][0][0])}</h2><p style="font-size:17px">{e(c["faq"][0][1])}</p><p style="font-size:17px"><strong>{e(price_line)}</strong></p>
<div class="row"><a class="btn btn-gold" href="{href(lang, "order")}">{e(t["nav"]["order"])} {ARROW}</a><a class="btn btn-line" href="{href(lang, "pricing")}">{e(t["home"]["see_prices"])}</a></div></div>
<div class="head" style="margin-top:48px"><span class="kicker">{e(t["countries_local_k"])}</span><h2>{e(c["local_t"])}</h2></div>
<div class="grid local-grid">{local}</div>
<p class="note">{e(c["tax"])}</p>
<div class="head" style="margin-top:48px"><h2>{e(t["countries_why"])}</h2></div>
<div class="grid">{why}</div>
</div></section>
{privacy_band(lang)}
<section class="band dark"><div class="wrap">
<div class="toolbar"><div class="head" style="margin:0"><h2>{e(t["countries_prices"])}</h2></div>{cur_toggle(lang)}</div>
{plans(lang)}
</div></section>
<section class="band"><div class="wrap" style="max-width:900px"><div class="head"><h2>{e(t["countries_faq"])}</h2></div>{faq_list(lang, c["faq"])}
<p class="note"><b>{e(t["countries_other"])} :</b> {others}</p></div></section>
{cta_band(lang)}'''
        faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in c["faq"]]}
        svc = {"@context": "https://schema.org", "@type": "Service", "name": c["title"], "serviceType": "Création de LLC au Wyoming",
               "provider": {"@type": "ProfessionalService", "name": "LLC Facile", "url": SITE + "/"},
               "areaServed": {"@type": "Country", "name": c["name"]}, "description": c["lead"], "offers": offers_ld("fr")}
        return body, "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>\n' for x in (faq, svc))
    return p_country


SEC_ICO = {"company": "bank", "shop": "globe", "compta": "doc", "acc6": "star"}


def make_offer(pk):
    """Page « détail de l'offre » : tout ce que contient la formule, avant le paiement, avec la présentation PDF."""
    def p_offer(lang):
        t = LANGS[lang]
        o = t["offer"]
        d = o["plans"][pk]
        pl = t["pricing"]["plans"][pk]
        renew = f'{RENEW[1]:,} MAD'.replace(",", " ") if lang == "ar" else f"{RENEW[0]} €"
        renew += {"fr": " / an", "ar": " فالعام", "en": " / year"}[lang]
        eur, mad, chf = PRICES[pk]
        note = f' <small>({e(o["dl_note"])})</small>' if o["dl_note"] else ""
        dl = f'<a class="btn btn-line" href="{OFFER_PDF[pk]}" download>{e(o["dl"])}{note}</a>'
        order = f'<a class="btn btn-gold" href="{href(lang, "order")}?formule={pk}">{e(o["order"])} {ARROW}</a>'
        who = "".join(f'<li>{CHECK.format(c="#8A6514")}<span>{e(x)}</span></li>' for x in d["who"])
        blocks = ""
        for b in d["blocks"]:
            bt, bl, items = o["blocks"][b]
            li = "".join(f'<li>{CHECK.format(c="#8A6514")}<span>{e(x)}</span></li>' for x in items)
            blocks += f'<article class="card of-blk">{icon(SEC_ICO[b])}<h3>{e(bt)}</h3><p>{e(bl)}</p><ul class="feat">{li}</ul></article>'
        shop = ""
        if "shop" in d["blocks"]:
            dr, sh = o["drop"], o["shopify"]
            st = "".join(f'<li class="card"><span class="num">0{n}</span><h3>{e(a)}</h3><p>{e(b)}</p></li>' for n, (a, b) in enumerate(dr["steps"], 1))
            ex = "".join(f'<div class="of-exr"><span>{e(a)}</span><b>{e(b)}</b></div>' for a, b in dr["ex"])
            wd = "".join(f'<article class="card"><h3>{e(a)}</h3><p>{e(b)}</p></article>' for a, b in dr["world"])
            si = "".join(f'<article class="of-si"><h3>{e(a)}</h3><p>{e(b)}</p></article>' for a, b in sh["items"])
            shop = f'''<section class="band"><div class="wrap">
<div class="head"><span class="kicker">{e(dr["k"])}</span><h2>{e(dr["t"])}</h2><p class="lead">{e(dr["lead"])}</p></div>
<ol class="grid" style="list-style:none;margin:0;padding:0">{st}</ol>
<div class="of-ex"><div class="of-exi"><img src="/assets/img/llcfacile-equipe.webp?v=1" width="515" height="1528" loading="lazy" decoding="async" alt="{e(o["img_alt"])}"></div>
<div class="card of-exc"><span class="kicker">{e(dr["ex_t"])}</span><h3>{e(dr["ex_h"])}</h3><div class="of-exl">{ex}</div><p class="note" style="margin-top:4px">{e(dr["ex_note"])}</p></div></div>
<div class="grid" style="margin-top:20px">{wd}</div>
</div></section>
<section class="band dark"><div class="wrap">
<div class="head"><span class="kicker" style="color:var(--gold)">{e(sh["k"])}</span><h2>{e(sh["t"])}</h2><p class="lead" style="color:var(--soft)">{e(sh["lead"])}</p></div>
<div class="of-sis">{si}</div>
<p class="note" style="color:var(--soft)">{e(sh["note"])}</p>
</div></section>'''
        demo = ""
        if "shop" in d["blocks"]:
            sd = t["shop_demo"]
            pts = "".join(f'<div class="sd-pt"><b>✓ {e(a)}</b><span>{e(b)}</span></div>' for a, b in sd["pts"])
            sst = "".join(f'<div class="sd-st"><i>{n}</i><b>{e(a)}</b><span>{e(b)}</span></div>' for n, (a, b) in enumerate(sd["steps"], 1))
            demo = f'''<section class="band dark sd"><div class="wrap">
<div class="head"><span class="kicker" style="color:var(--gold)">{e(sd["k"])}</span><h2>{e(sd["t"])}</h2><p class="lead" style="color:var(--soft)">{e(sd["lead"])}</p></div>
<div class="sd-pts">{pts}</div>
<img class="sd-img" src="/assets/img/boutique-apercu.webp?v=1" width="1453" height="900" loading="lazy" decoding="async" alt="{e(sd["alt"])}">
<p class="sd-badge">★ {e(sd["badge"])}</p>
<div class="sd-sts">{sst}</div>
<p class="note" style="color:var(--soft);margin-top:14px">{e(sd["note"])}</p>
</div></section>'''
        steps = "".join(f'<li><span>{n}</span><div><h3>{e(a)}</h3><p>{e(b)}</p></div></li>' for n, (a, b) in enumerate(d["steps"], 1))
        know = "".join(f'<li>{e(x.replace("{renew}", renew))}</li>' for x in d["know"])
        body = f'''<section class="band dark of-hero"><div class="wrap">
<p class="of-back"><a href="{href(lang, "pricing")}">{e(o["back"])}</a></p>
<div class="of-top"><div class="head" style="margin:0"><span class="kicker" style="color:var(--gold)">{e(o["k"])}</span><h1>{e(d["title"])}</h1><p class="lead">{e(d["lead"])}</p>
<div class="row" style="margin-top:12px">{order}{dl}</div></div>
<div class="of-price"><div class="of-pn">{e(pl["name"])}</div><div class="amount">{money(eur, mad, chf, lang)}<span class="d">{e(t["pricing"]["normal"] if pk in REMISE_ONCE else t["pricing"]["once"])}</span></div>{was(pk, lang)}{split(pk, lang)}{cur_toggle(lang)}</div></div>
</div></section>
{pay_band(lang, compact=True) if pk in REMISE_ONCE else ""}{compta_band(lang, compact=True)}
<section class="band white of-whob"><div class="wrap of-who">
<div><div class="head" style="margin-bottom:20px"><h2>{e(o["who_t"])}</h2></div><ul class="feat of-whol">{who}</ul></div>
<img src="/assets/img/llcfacile-portrait.webp?v=1" width="700" height="666" loading="lazy" decoding="async" alt="{e(o["img_alt"])}">
</div></section>
<section class="band of-b"><div class="wrap">
<div class="head"><span class="kicker">{e(pl["name"])}</span><h2>{e(o["incl_t"])}</h2></div>
<div class="grid of-blks">{blocks}</div>
</div></section>
{demo}
{shop}
<section class="band white"><div class="wrap">
<div class="head"><h2>{e(o["steps_t"])}</h2></div>
<ol class="of-steps">{steps}</ol>
</div></section>
<section class="band of-b"><div class="wrap">
<div class="grid grid-2" style="align-items:start">
<article class="card soft"><h2 style="font-size:24px">{e(o["know_t"])}</h2><ul>{know}</ul></article>
<div><h2 style="font-size:24px;margin-bottom:16px">{e(o["faq_t"])}</h2>{faq_list(lang, d["faq"])}</div>
</div>
<div class="a6-dl of-dl">{icon("doc")}<div><h3>{e(o["dl_t"])}</h3><p>{e(o["dl_d"])}</p></div><div class="row">{dl.replace("btn-line", "btn-gold")}{order.replace("btn-gold", "btn-navy")}</div></div>
<p class="note"><a href="{href(lang, "pricing")}">{e(o["back"])}</a></p>
</div></section>
{cta_band(lang)}'''
        ld = {"@context": "https://schema.org", "@type": "Product", "name": "LLC Facile – " + pl["name"], "description": d["lead"],
              "brand": {"@type": "Brand", "name": "LLC Facile"},
              "offers": {"@type": "Offer", "price": eur, "priceCurrency": "EUR", "availability": "https://schema.org/InStock", "url": SITE + href(lang, "order") + "?formule=" + pk}}
        faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in d["faq"]]}
        return body, "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>\n' for x in (ld, faq))
    return p_offer


def uk_tax(lang, key="tax", anchor="impots"):
    """Page Royaume-Uni : « Les impôts, simplement » (2 niveaux, exemple, salaire / dividendes, rapatriement, risque, étrangers résidents)."""
    x = LANGS[lang]["uk"][key]
    nv = LANGS[lang]["uk"]["tax_nav"]
    tabs = "".join(f'<a class="ukt-tab{" on" if a == anchor else ""}" href="#{a}">{e(n)}</a>' for a, n in (("impots", nv[0]), ("impots-france", nv[1])))
    num = (lambda v: re.sub(r"[≈\d][\d  ,.%–≈-]*[\d%]|\d", lambda m: f'<bdi dir="ltr">{m.group(0)}</bdi>', e(v))) if lang == "ar" else e
    lv = "".join(f'<article class="card ukt-lv"><span class="ukt-n">{e(n)}</span><h3>{e(a)}</h3><p class="ukt-big">{num(b)}</p><p>{e(c)}</p></article>' for n, a, b, c in x["levels"])
    ex = "".join(f'<article class="card ukt-ex"><h3>{e(t)}</h3>' + "".join(f'<div class="ukt-r{" ukt-tot" if i == len(rows) - 1 else ""}"><span>{e(a)}</span><b>{num(b)}</b></div>' for i, (a, b) in enumerate(rows)) + '</article>' for t, rows in x["ex"])
    h = x.get("cmp_h", ("", "", ""))
    rows = "".join(f'<div class="cmp-row"><div class="cmp-s">{num(a)}</div><div class="cmp-ma"><span class="cmp-l">{e(h[1])}</span><b style="color:#0E1B2C;font-weight:600">{num(b)}</b></div><div class="cmp-us"><span class="cmp-l">{e(h[2])}</span><b style="color:#0E1B2C;font-weight:600">{num(c)}</b></div></div>' for a, b, c in x.get("cmp", []))
    cards = "".join(f'<article class="card"><h3>{e(a)}</h3><p>{e(b)}</p></article>' for a, b in x["cards"])
    table = (f'<div class="head" style="margin-top:44px"><h2 style="font-size:26px">{e(x["cmp_t"])}</h2></div><div class="cmp"><div class="cmp-row cmp-h"><div>{e(h[0])}</div><div>{e(h[1])}</div><div>{e(h[2])}</div></div>{rows}</div>' if rows else "")
    mix = f'<div class="card soft ukt-mix"><h3>{e(x["mix_t"])}</h3><p>{e(x["mix"])}</p></div>' if "mix" in x else ""
    exn = f'<p class="ukt-exn">{e(x["ex_note"])}</p>' if "ex_note" in x else ""
    return f'''<section class="band{" white" if anchor != "impots" else ""}" id="{anchor}"><div class="wrap">
<nav class="ukt-tabs">{tabs}</nav>
<div class="head"><span class="kicker">{e(x["k"])}</span><h2>{e(x["t"])}</h2><p class="lead">{e(x["lead"])}</p></div>
<div class="grid ukt-lvs">{lv}</div>
<div class="head" style="margin-top:44px"><h2 style="font-size:26px">{e(x["ex_t"])}</h2></div>
<div class="grid grid-2">{ex}</div>{exn}
{table}
{mix}
<div class="ukt-cards" style="margin-top:20px">{cards}</div>
<p class="note">{e(x["note"])}</p>
</div></section>'''


def p_uk(lang):
    """Offre « Société au Royaume-Uni » (Ltd) : page de présentation, commande sur WhatsApp (pas encore de lien Stripe)."""
    t = LANGS[lang]
    u = t["uk"]
    eur, mad, chf = UK_PRICE
    order = f'<a class="btn btn-gold" href="{wa_link(WA_MA, u["wa_text"])}" target="_blank" rel="noopener">{CHAT} {e(u["order"])}</a>'
    order_fr = f'<a class="btn btn-navy" href="{wa_link(WA_FR, u["wa_text"])}" target="_blank" rel="noopener">{CHAT}<span class="wa">{e(t["cta"]["wa_fr"])}<small>+33 7 80 80 31 30</small></span></a>'
    who = "".join(f'<li>{CHECK.format(c="#8A6514")}<span>{e(x)}</span></li>' for x in u["who"])
    dl = f'<a class="btn btn-gold" href="{UK_PDF}" download>{e(u["pdf"][0])} <small>({e(u["pdf"][1])})</small></a>'
    incl = "".join(f'<article class="card"><h3>{CHECK.format(c="#8A6514")} {e(a)}</h3><p>{e(b)}</p></article>' for a, b in u["incl"])
    steps = "".join(f'<li><span>{n}</span><div><h3>{e(a)}</h3><p>{e(b)}</p></div></li>' for n, (a, b) in enumerate(u["steps"], 1))
    know = "".join(f'<li>{e(x)}</li>' for x in u["know"])
    h = u["cmp_h"]
    rows = "".join(f'<div class="cmp-row"><div class="cmp-s">{e(s)}</div><div class="cmp-ma"><span class="cmp-l">{e(h[1])}</span><b style="color:#0E1B2C;font-weight:600">{e(a)}</b></div><div class="cmp-us"><span class="cmp-l">{e(h[2])}</span><b style="color:#0E1B2C;font-weight:600">{e(b)}</b></div></div>' for s, a, b in u["cmp"])
    body = f'''<section class="band dark of-hero"><div class="wrap">
<p class="of-back"><a href="{href(lang, "pricing")}">{e(u["back"])}</a></p>
<div class="of-top"><div class="head" style="margin:0"><span class="kicker" style="color:var(--gold)">{e(u["k"])}</span><h1>{e(u["title"])}</h1><p class="lead">{e(u["lead"])}</p>
<div class="row" style="margin-top:12px">{order}{dl.replace("btn-gold", "btn-line")}</div></div>
<div class="of-price"><div class="of-pn">{e(u["name"])}</div><div class="amount">{money(eur, mad, chf, lang)}<span class="d">{e(u["all_in"])}</span></div>{cur_toggle(lang)}</div></div>
</div></section>
{compta_band(lang, compact=True)}
<section class="band white"><div class="wrap">
<div class="head" style="margin-bottom:20px"><h2>{e(u["who_t"])}</h2></div><ul class="feat of-whol">{who}</ul>
</div></section>
<section class="band of-b"><div class="wrap">
<div class="head"><span class="kicker">{e(u["name"])}</span><h2>{e(u["incl_t"])}</h2></div>
<div class="grid">{incl}</div>
</div></section>
<section class="band white"><div class="wrap">
<div class="head"><h2>{e(u["steps_t"])}</h2></div>
<ol class="of-steps">{steps}</ol>
</div></section>
{uk_tax(lang)}
{uk_tax(lang, "tax_fr", "impots-france")}
<section class="band white"><div class="wrap">
<div class="head"><h2>{e(u["cmp_t"])}</h2></div>
<div class="cmp"><div class="cmp-row cmp-h"><div>{e(h[0])}</div><div>{e(h[1])}</div><div>{e(h[2])}</div></div>{rows}</div>
<p class="note"><a href="{href(lang, "pricing")}">{e(u["cmp_link"])}</a></p>
</div></section>
<section class="band of-b"><div class="wrap">
<div class="grid grid-2" style="align-items:start">
<article class="card soft"><h2 style="font-size:24px">{e(u["know_t"])}</h2><ul>{know}</ul></article>
<div><h2 style="font-size:24px;margin-bottom:16px">{e(u["faq_t"])}</h2>{faq_list(lang, u["faq"])}</div>
</div>
<div class="row" style="margin-top:28px">{order}{order_fr}{dl}</div>
</div></section>'''
    ld = {"@context": "https://schema.org", "@type": "Product", "name": "LLC Facile – " + u["name"], "description": u["lead"],
          "brand": {"@type": "Brand", "name": "LLC Facile"},
          "offers": {"@type": "Offer", "price": eur, "priceCurrency": "EUR", "availability": "https://schema.org/InStock", "url": SITE + href(lang, "uk")}}
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in u["faq"]]}
    return body, "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>\n' for x in (ld, faq))


def p_gc(lang):
    """Page « Gestion Conciergerie » : toutes les fonctions, démo sans compte, brochure, commande sur WhatsApp."""
    w, g, x30 = LANGS[lang]["gc"], GC[lang], SITE30[lang]
    b = g["pb"]
    demo = f'<a class="btn btn-gold" href="{gc_demo(lang)}">{e(w["demo"])} {ARROW}</a>'
    wa = f'<a class="btn btn-gold" href="{wa_link(WA_MA, w["wa"])}" target="_blank" rel="noopener">{CHAT} {e(w["order"])}</a>'
    wa_fr = f'<a class="btn btn-line" href="{wa_link(WA_FR, w["wa"])}" target="_blank" rel="noopener">{CHAT}<span class="wa">{e(LANGS[lang]["cta"]["wa_fr"])}<small>+33 7 80 80 31 30</small></span></a>'
    dl = f'<a class="btn btn-line" href="{GC_PDF[lang]}" download>{e(w["pdf"])}</a>'
    feats = lambda f: '<div class="gc-fs">' + "".join(f"<div><h3>{e(a)}</h3><p>{e(d)}</p></div>" for a, d in f) + "</div>"
    steps = "".join(f'<li>{gc_img(lang, i, a)}<h3><span>{k}.</span> {e(a)}</h3><p>{e(d)}</p></li>' for k, (i, (a, d)) in enumerate(zip(["signaler", "jour", "souci-photo", "reparateur"], b["et"]), 1))
    secs = "".join(f'''<section class="band{" white" if k % 2 else ""}"><div class="wrap gc-sec"><div class="gc-duo">{gc_img(lang, p["im"][0].strip("@"), p["h"])}{gc_img("ar" if p["im"][1][0] == "@" else lang, p["im"][1].strip("@"), p["h"])}</div><div><h2>{e(p["h"])}</h2><p class="lead">{e(p["p"])}</p>{feats(p["f"])}</div></div></section>''' for k, p in enumerate(g["pages"]))
    body = f'''<section class="band dark of-hero"><div class="wrap gc-hero"><div class="head" style="margin:0"><span class="kicker" style="color:var(--gold)">{e(w["name"])}</span><h1>{e(g["h1"])}</h1><p class="lead">{e(x30["lead"])}</p><p class="g30-b"><a href="#offre">{e(O30[lang]["big"])}</a></p>
<ul class="feat gc-pts">{"".join(f'<li>{CHECK.format(c="#D4A63A")}<span>{e(x)}</span></li>' for x in g["couv"])}</ul><div class="row">{demo}{dl}</div><p class="gc-n">{e(w["demo_n"])}</p></div>
<div class="gc-duo">{gc_img(lang, "jour", w["alt"], False)}{gc_img(lang, "photos", w["alt2"], False)}</div></div></section>
<section class="band gc-pb" id="problemes"><div class="wrap"><div class="head"><h2>{e(b["h"])}</h2><p class="lead">{e(b["p"])}</p></div><ol class="gc-steps">{steps}</ol>
<h3 class="gc-t">{e(b["t"])}</h3><div class="gc-chips">{"".join(f"<span>{e(x)}</span>" for x in b["l"])}</div>{feats(b["f"])}</div></section>
<section class="band white" id="agences-immobilieres"><div class="wrap"><div class="head"><h2>{e(x30["a"]["h"])}</h2><p class="lead">{e(x30["a"]["p"])}</p></div>{feats(x30["a"]["c"])}</div></section>
{secs}
<section class="band dark" id="offre"><div class="wrap"><div class="head"><h2>{e(O30[lang]["t"])}</h2><p class="lead">{e(O30[lang]["p"])}</p>{cur_toggle(lang)}</div>
{gc_prix30(lang)}<p class="g30-n">{e(O30[lang]["n"])}</p>
<h3 class="g30-t">{e(x30["inclus"])}</h3><ul class="feat gc-incl">{"".join(f'<li>{CHECK.format(c="#D4A63A")}<span>{e(x)}</span></li>' for x in g["inclus"])}</ul><div class="row" style="margin-top:22px">{wa}{wa_fr}{dl}{demo.replace("btn-gold", "btn-line")}</div></div></section>
{wo_band(lang)}<section class="band white"><div class="wrap"><div class="grid grid-2" style="align-items:start"><div><h2 style="font-size:26px;margin-bottom:16px">{e(w["faq_t"])}</h2>{faq_list(lang, w["faq"])}</div><article class="card soft"><h2 style="font-size:24px">{e(g["savoir_t"])}</h2><ul>{"".join(f"<li>{e(x)}</li>" for x in g["savoir"])}</ul></article></div></div></section>'''
    ld = [{"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Gestion Conciergerie", "applicationCategory": "BusinessApplication", "operatingSystem": "Web, Android, iOS", "inLanguage": ["fr", "ar-MA", "en"], "description": g["lead"], "url": SITE + href(lang, "gc"), "provider": {"@type": "Organization", "name": "LLC Facile", "url": SITE}},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in w["faq"]]}]
    return body, "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>\n' for x in ld)


def p_nm(lang):
    """Offres Nouveau-Mexique (12 déc. 2026, demandé par Sandra) : les 3 formules en détail, comme celles du Wyoming."""
    t = LANGS[lang]
    n = t["nm_page"]
    w = t["promo_nm"]
    cards = ""
    for k, (pr, base) in PROMO_NM_ALL.items():
        hi = k == "launch_nm"
        feats = "".join(f'<li>{CHECK.format(c="#D4A63A" if not hi else "#8A6514")}<span>{e(f)}</span></li>' for f in n["features"][k])
        badge = f'<span class="badge">{e(t["pricing"]["popular"])}</span>' if hi else ""
        old = PRICES[base]
        save = tuple(a - b for a, b in zip(old, pr))
        cards += f'''<article class="plan{" hi" if hi else ""}">
<div class="top-l"><h3 style="font-size:22px">{e(w["names"][k])}</h3>{badge}</div>
<p class="d">{e(t["pricing"]["plans"][base]["desc"])}</p>
<div class="amount">{money(*pr, lang)}<span class="d">{e(n["once"]) if k not in SPLIT else ""}</span></div>
<div class="was"><del>{money(*old, lang)}</del><span class="save">{e(n["save"])} {money(*save, lang)}</span></div>
{split(k, lang)}
<p class="ca-gift" data-until="{COMPTA_UNTIL}">🎁 {e(t["compta_app"]["gift"])}</p>
<ul class="feat">{feats}</ul>
<a class="more" href="{href(lang, OFFER_OF[base])}">{e(n["details"])} {ARROW}</a>
<a class="btn" href="{href(lang, "order")}?formule={k}">{e(n["choose"])} {e(w["names"][k])}</a>
</article>'''
    h = n["diff_h"]
    rows = "".join(f'<div class="cmp-row"><div class="cmp-s">{e(a)}</div><div class="cmp-ma"><span class="cmp-l">{e(h[1])}</span><b style="color:#0E1B2C;font-weight:600">{e(b)}</b></div><div class="cmp-us"><span class="cmp-l">{e(h[2])}</span><b style="color:#0E1B2C;font-weight:600">{e(c)}</b></div></div>' for a, b, c in n["diff"])
    body = f'''<section class="band dark of-hero" data-until="{PROMO_UNTIL}"><div class="wrap">
<div class="head" style="margin:0"><span class="kicker" style="color:var(--gold)">{e(n["k"])}</span><h1>{e(n["title"])}</h1><p class="lead">{e(n["lead"])}</p>
<div class="row" style="margin-top:12px;align-items:center"><a class="btn btn-gold" href="#formules">{e(n["cta"])} {ARROW}</a>{cur_toggle(lang)}</div>
<p class="hint" style="color:#C9D2DE;margin-top:12px">{e(n["until"])}</p></div>
</div></section>
<section class="band" id="formules"><div class="wrap">
<div class="head"><h2>{e(n["plans_t"])}</h2><p class="lead">{e(n["plans_lead"])}</p></div>
<div class="grid" style="align-items:stretch">{cards}</div>
{paybadge(lang, "paybadge pb-plans")}
</div></section>
{compta_band(lang)}
<section class="band white"><div class="wrap">
<div class="head"><h2>{e(n["diff_t"])}</h2><p class="lead">{e(n["diff_lead"])}</p></div>
<div class="cmp"><div class="cmp-row cmp-h"><div>{e(h[0])}</div><div>{e(h[1])}</div><div>{e(h[2])}</div></div>{rows}</div>
<p class="note">{e(n["diff_note"])}</p>
</div></section>
<section class="band of-b"><div class="wrap" style="max-width:860px">
<h2 style="font-size:26px;margin-bottom:16px">{e(n["faq_t"])}</h2>{faq_list(lang, n["faq"])}
<div class="row" style="margin-top:24px"><a class="btn btn-gold" href="{href(lang, "order")}?formule=launch_nm">{e(w["cta"])} {ARROW}</a><a class="btn btn-line" href="{href(lang, "pricing")}">{e(t["nav"]["plans"])}</a></div>
</div></section>'''
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in n["faq"]]}
    return body, f'<script type="application/ld+json">{json.dumps(faq, ensure_ascii=False)}</script>\n'


def llms_txt():
    """Fichier /llms.txt : résumé du site pour les assistants IA (ChatGPT, Claude, Perplexity…)."""
    t = LANGS["fr"]
    pl = t["pricing"]["plans"]
    lines = ["# LLC Facile", "",
             "> LLC Facile (llcfacile.com) crée des LLC au Wyoming (États-Unis) 100 % en ligne et en français, pour les entrepreneurs du Maroc, de Tunisie, de France, de Belgique, de Suisse et d'Afrique francophone : société, EIN, compte bancaire professionnel US, Stripe et PayPal, avec un interlocuteur sur WhatsApp.", "",
             "- Une LLC, c'est comme une SARL : ça s'appelle juste LLC aux États-Unis.",
             "- LLC anonyme vis-à-vis du public : le nom du propriétaire n'apparaît pas dans le registre public du Wyoming (l'IRS, la banque et Stripe connaissent son identité).",
             "- Domiciliation au Wyoming incluse 12 mois dans toutes les formules.",
             "- Stripe n'accepte pas les sociétés marocaines : une LLC américaine permet d'encaisser par carte.",
             "- Pas de visa ni de voyage. Prix fixes, frais d'État inclus, paiement unique.",
             "- LLC Facile est une marque de Sovereignlife immo SARL (Casablanca). Pas de conseil fiscal : les obligations dépendent du pays de résidence.", "",
             "## Formules"]
    for k in PRICES:
        eur, mad, chf = PRICES[k]
        lines.append(f"- {pl[k]['name']} : {eur} € (≈ {mad} DH, ≈ {chf} CHF) — " + " ; ".join(pl[k]["features"]))
    lines.append(f"- Option ITIN : +{ITIN[0]} €. Maintenance annuelle les années suivantes : {RENEW[0]} €.")
    lines += ["", "## Pages", f"- [Accueil]({SITE}/)", f"- [Tarifs]({SITE}/tarifs)", ] + [f"- [Formule {pl[k]['name']} en détail]({SITE}{href('fr', OFFER_OF[k])})" for k in PRICES] + [f"- [Comment ça marche]({SITE}/comment-ca-marche)",
              f"- [Avantages]({SITE}/avantages)", f"- [FAQ]({SITE}/faq)", f"- [Commander]({SITE}/commander)", f"- [Contact]({SITE}/contact)"]
    lines += [f"- [{t['countries'][k]['title']}]({SITE}{href('fr', k)})" for k in COUNTRIES]
    lines.append(f"- [SARL au Maroc ou LLC : le comparatif des prix]({SITE}{href('fr', 'cmp')})")
    lines.append(f"- [Gestion Conciergerie, l'application pour conciergeries et locations de courte durée (ménages, équipe, planning, contrats), démo sans compte]({SITE}{href('fr', 'gc')})")
    lines += [f"- [English version]({SITE}/en/)", f"- [Version darija]({SITE}/ar/)", "",
              "## Contact", "- WhatsApp Maroc : +212 6 63 28 51 19", "- WhatsApp France / Europe : +33 7 80 80 31 30", "- E-mail : contact@llcfacile.com", ""]
    return "\n".join(lines)


def p_notfound(lang):
    t = LANGS["fr"]
    w = t["notfound"]
    links = "".join(f'<a class="btn {"btn-gold" if i == 0 else "btn-line"}" href="{href("fr", k)}">{e(n)}</a>' for i, (k, n) in enumerate(w["links"]))
    body = page_head(w["k"], w["t"], w["d"]) + f'''<section class="band"><div class="wrap"><div class="row">{links}</div>
{country_links("fr")}</div></section>
{cta_band("fr")}'''
    return body, '<meta name="robots" content="noindex">'


PAGES = {"notfound": p_notfound, "home": p_home, "benefits": p_benefits, "how": p_how, "pricing": p_pricing, "faq": p_faq, "order": p_order, "contact": p_contact, "partner_space": p_partner_space, "finalize": p_finalize, "services": p_services, "apply": p_apply, "paid": p_paid, "track": p_track}
PAGES.update({k: make_country(k) for k in COUNTRIES})
PAGES.update({k: make_offer(v) for k, v in OFFERS.items()})
PAGES["uk"] = p_uk
PAGES["gc"] = p_gc
PAGES["cmp"] = p_cmp
PAGES["nm"] = p_nm


# Managers de l'équipe (14 déc. 2026, demandé par Sandra : « une page exprès pour mettre en avant les managers, avec leurs contacts »).
# Pour ajouter un manager : une ligne dans MANAGERS + sa photo carrée dans assets/img/ (webp, 560 px).
DIRECTION = [
    ("Sandra", "Responsable de LLC Facile", "/assets/img/equipe-sandra.webp", [("Maroc", "212663285119", "+212 6 63 28 51 19"), ("France", "33780803130", "+33 7 80 80 31 30")],
     "Entrepreneure suisse installée au Maroc, elle dirige LLC Facile et veille à ce que chaque dossier soit suivi avec sérieux, de votre premier message jusqu'à votre société créée.", ""),
    ("Sarah", "Communication", "/assets/img/equipe-sarah.webp", [],
     "Elle s'occupe de la communication de LLC Facile : nos visuels, nos vidéos et nos réseaux sociaux.", ""),
]
MANAGERS = [
    ("Ludovic", "Manager · Marrakech", "/assets/img/equipe-ludovic.webp", [("France", "33604185009", "+33 6 04 18 50 09"), ("Maroc", "212638457988", "+212 6 38 45 79 88")],
     "Il vous aide à choisir la bonne formule, répond à toutes vos questions et suit votre dossier jusqu'à la création de votre LLC. Il s'occupe des clients en France, en Belgique et au Maroc.", "français et anglais"),
    ("Mehdi", "Manager · Agadir", "/assets/img/equipe-mehdi.webp", [("", "212719050831", "+212 7 19 05 08 31")],
     "Basé à Agadir, il vous conseille et vous explique chaque étape, du choix de la formule jusqu'à l'ouverture de vos comptes bancaires. Il vous aide à lancer votre LLC et votre activité en toute confiance. Il s'occupe des clients au Maroc.", "français et darija"),
    ("Johan", "Manager · Marrakech", "/assets/img/equipe-johan.webp", [("", "212664991352", "+212 6 64 99 13 52")],
     "Basé à Marrakech, il prend le temps de comprendre votre projet, vous aide à choisir la bonne formule et vous explique chaque étape jusqu'à la création de votre LLC.", ""),  # langues : à demander à Sandra
]


def p_team(lang):
    """Page « Notre équipe » (FR) : les managers avec photo, rôle et WhatsApp."""
    wa_ic = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.4 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>'
    mk = lambda gens: "".join(
        f'<article class="tm-card"><div class="tm-ph"><img src="{img}" alt="{e(n)}, {e(r)} LLC Facile" width="280" height="280" loading="lazy"></div>'
        f'<h2>{e(n)}</h2><span class="tm-role">{e(r)}</span><p class="tm-lang">{"Parle " + e(lg) if lg else ""}</p><p>{e(d)}</p><div class="tm-nums">'
        + "".join(f'<a class="tm-wa" href="{wa_link(num, f"Bonjour {n}, je viens du site LLC Facile et j\'aimerais des informations pour créer ma LLC.")}" target="_blank" rel="noopener">{wa_ic}<span><small>{"WhatsApp " + e(pays) if pays else "Écrire sur WhatsApp"}</small>{e(tel)}</span></a>' for pays, num, tel in nums)
        + '</div></article>'
        for n, r, img, nums, d, lg in gens)
    cards, chefs = mk(MANAGERS), mk(DIRECTION)
    team = [("Direction", "LLC Facile est fondée et dirigée par des entrepreneurs suisses : expérience, qualité de travail et droiture."),
            ("Service juridique", "Notre juriste répond à vos questions sur votre société, vos documents et vos obligations."),
            ("Comptabilité", "Notre comptable vous accompagne pour votre comptabilité et vos déclarations annuelles."),
            ("Vos managers", "Un interlocuteur qui connaît votre dossier, en français, du premier message jusqu'à vos comptes bancaires.")]
    tcards = "".join(f'<div class="tm-s"><h3>{e(a)}</h3><p>{e(b)}</p></div>' for a, b in team)
    head = """<style>
.tm-hero{text-align:center}.tm-hero .head{margin-left:auto;margin-right:auto;text-align:center;max-width:760px}.tm-hero .lead{margin-left:auto;margin-right:auto}
.tm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:28px;max-width:1120px;margin:0 auto}
.tm-dir{max-width:740px}.tm-t{text-align:center;margin:56px 0 28px}
.tm-card{display:grid;grid-row:span 6;grid-template-rows:subgrid;row-gap:0;align-content:start;background:#fff;border-radius:22px;padding:34px 26px 28px;text-align:center;box-shadow:0 14px 40px rgba(11,26,51,.10);border-top:4px solid var(--gold,#D4A63A)}
.tm-ph{width:190px;height:190px;margin:0 auto;border-radius:50%;padding:6px;background:linear-gradient(135deg,#E9C46A,#B8862A)}
.tm-ph img{width:100%;height:100%;object-fit:cover;border-radius:50%;border:5px solid #fff;display:block}
.tm-card h2{font-size:30px;margin:20px 0 6px}
.tm-role{display:inline-block;background:#0B1A33;color:#E9C46A;font-weight:700;font-size:14px;padding:6px 16px;border-radius:30px}
.tm-card p{color:#4A5568;margin:16px 0 22px;line-height:1.6}
.tm-card p.tm-lang{margin:12px 0 0;color:#8A6514;font-weight:700;font-size:15px}
.tm-wa{display:flex;align-items:center;justify-content:center;gap:12px;background:#25D366;color:#fff;text-decoration:none;border-radius:14px;padding:14px 18px;font-weight:800;font-size:20px}
.tm-wa+.tm-wa{margin-top:10px}
.tm-card .tm-role{justify-self:center;align-self:start}.tm-nums{align-self:start}
.tm-wa:hover{background:#1EBE5A;color:#fff}.tm-wa small{display:block;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.9}
.tm-wa span{text-align:left;line-height:1.2}
.tm-team{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:18px}
.tm-s{background:#fff;border:1px solid #EADFC0;border-radius:16px;padding:20px}.tm-s h3{font-size:18px;margin-bottom:6px}.tm-s p{color:#4A5568;font-size:15px;line-height:1.55}
</style>"""
    body = f'''<section class="band dark tm-hero"><div class="wrap">
<div class="head" style="margin-bottom:0"><span class="kicker" style="color:var(--gold)">Notre équipe</span><h1>L'équipe LLC Facile</h1>
<p class="lead">Chez LLC Facile, ce n'est pas un robot qui vous répond : c'est une vraie personne, qui connaît votre dossier et vous suit de A à Z, du premier message jusqu'à l'ouverture de vos comptes, et même après. Pour nous, bien s'occuper de vous, c'est essentiel. Écrivez directement à votre manager sur WhatsApp.</p></div>
</div></section>
<section class="band"><div class="wrap"><div class="tm-grid tm-dir">{chefs}</div><h2 class="tm-t">Vos managers</h2><div class="tm-grid">{cards}</div></div></section>
<section class="band" style="padding-top:0"><div class="wrap"><div class="head"><h2>Une équipe complète derrière vous</h2></div><div class="tm-team">{tcards}</div>
<p style="text-align:center;margin-top:30px"><a class="btn btn-gold" href="{href(lang, "order")}">Créer ma LLC {ARROW}</a></p></div></section>'''
    return body, head


PAGES["team"] = p_team


def out_path(lang, key):
    p = (PREFIX[lang] + SLUGS[lang][key]).strip("/")
    if p == "":
        return os.path.join(ROOT, "index.html")
    if key == "home":
        return os.path.join(ROOT, p, "index.html")
    return os.path.join(ROOT, p + ".html")


def main():
    urls = []
    for lang in LANGS:
        for key, fn in PAGES.items():
            if (key in FR_ONLY and lang != "fr") or key not in SLUGS[lang]:
                continue
            body, head = fn(lang)
            title, desc = LANGS[lang]["seo"][key]
            path = out_path(lang, key)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(layout(lang, key, title, desc, body, head))
            urls.append((SITE + href(lang, key), key))
    import datetime
    today = datetime.date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for lang in LANGS:
        for key in PAGES:
            if key in NOINDEX:
                continue
            if key in FR_ONLY:
                if lang == "fr":
                    sm.append(f'  <url><loc>{SITE}{href(lang, key)}</loc><lastmod>{today}</lastmod></url>')
                continue
            alts = "".join(f'<xhtml:link rel="alternate" hreflang="{HREFLANG[l]}" href="{SITE}{href(l, key)}"/>' for l in LANGS)
            sm.append(f'  <url><loc>{SITE}{href(lang, key)}</loc><lastmod>{today}</lastmod>{alts}</url>')
    for p in ("cgv", "mentions-legales", "confidentialite"):
        sm.append(f"  <url><loc>{SITE}/{p}</loc></url>")
    sm.append("</urlset>")
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(sm) + "\n")
    with open(os.path.join(ROOT, "llms.txt"), "w", encoding="utf-8") as fh:
        fh.write(llms_txt())
    print("ok", len(urls), "pages")


if __name__ == "__main__":
    main()
