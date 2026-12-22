"""python3 tools/modele-site/build.py -> modele-conciergerie/ (fr, ar, en). Contenu : donnees.py + textes.py. Style et comportement : modele-conciergerie/site.css, site.js (monter V après un changement)."""
import json, os, sys
from html import escape as e
from urllib.parse import quote
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI)
from donnees import *
from textes import T, FAQ, CHAT, CHATUI
V = 1
SORTIE = os.path.abspath(ICI + "/../..") + BASE
L = ["fr", "ar", "en"]
SEP = [", ", "، ", ", "]
SAFRAN = next(h for h in LOGEMENTS if h["slug"] == "villa-safran")  # photo du haut
def tr(o, i):
    if isinstance(o, tuple) and len(o) == 3 and all(isinstance(x, str) for x in o): return o[i]
    if isinstance(o, dict): return {k: tr(v, i) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [tr(v, i) for v in o]
    return o
def base(i): return BASE + ("" if i == 0 else "/" + L[i])
P_PROP = "proprietaires"
def url(i, p=""): return base(i) + ("/" + p if p else "/" if i == 0 else "/")
def num(n, i): return f"{n:,}".replace(",", "," if i == 2 else "\u00a0")
def prix(n, i): return f'<span class="prix" data-mad="{n}">{num(n, i)}\u00a0{"درهم" if i == 1 else "DH"}</span>'
def nb(cle, n, i): return T[cle + "1"][i] if n == 1 else T[cle][i].format(n)
def img(h, k, i, cls="", eager=False, sizes="(max-width:700px) 100vw, 50vw"):
    b = f"{BASE}/img/{h['slug']}-{k}"
    return f'<img src="{b}-1400.webp" srcset="{b}-640.webp 640w, {b}-1400.webp 1280w" sizes="{sizes}" alt="{e(PIECES[h["ph"][k-1]][i])}, {e(h["n"][i])}" class="{cls}" {"fetchpriority=high" if eager else "loading=lazy"} decoding="async">'
ICONE = '<svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true"><path d="M12 1h20a7 7 0 0 1 7 7v8a7 7 0 0 1-7 7H12a11 11 0 0 1 0-22Z" fill="#0E5A5E"/><circle cx="11.5" cy="12" r="4" fill="#fff"/><path d="M21 12h11M28 12v4M32 12v3" stroke="#F3B33D" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>'
WA = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.300-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.200-.5.100-1.500-.7-2.500-1.300-3.400-3-.3-.4.3-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.400-.600-.400h-.5c-.2 0-.5.1-.7.300-.8.8-1 1.700-1 2.500 0 1.500 1.100 2.900 1.200 3.100.200.2 2.100 3.300 5.200 4.600 1.900.8 2.700.9 3.600.7.6-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.1-.3-.2-.500-.3Z"/></svg>'
BULLE = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H11l-5 4v-4H4Z"/></svg>'
wa_vente = lambda i: f"https://wa.me/{WA_VENTE}?text={quote(T['demo_wa'][i])}"
def carte(h, i, grande=False):
    q = QUARTIERS[h["q"]]["n"][i]
    return f'''<a class="carte{" grande" if grande else ""}" href="{url(i, "logements/" + h["slug"])}" data-slug="{h["slug"]}"><div class="vue">{img(h, 1, i, sizes="(max-width:700px) 100vw, 60vw" if grande else "(max-width:700px) 100vw, 33vw")}<span class="cle" style="--c:{h["c"]}"><b class="tot">{prix(h["prix"], i)}</b> <small class="unite">{e(T["nuit"][i])}</small></span></div>
<h3>{e(h["n"][i])}</h3><p class="acc">{e(h["a"][i])}</p><p class="faits">{e(SEP[i].join([q, nb("ch", h["ch"], i), nb("pers", h["pers"], i)]))}</p></a>'''
def page(i, chemin, titre, desc, corps, slug="", ld=None, haut=""):
    l = L[i]; t = lambda k: e(T[k][i])
    lang = "".join(f'<a href="{url(j, chemin)}" lang="{L[j]}"{" aria-current=true" if j == i else ""}>{["Français", "الدارجة", "English"][j]}</a>' for j in range(3))
    alt = "".join(f'<link rel="alternate" hreflang="{["fr", "ar-MA", "en"][j]}" href="{SITE}{url(j, chemin)}">' for j in range(3))
    nav = f'<a href="{url(i)}#logements">{t("nav_log")}</a><a href="{url(i)}#quartiers">{t("nav_q")}</a><a href="{url(i, P_PROP)}">{t("nav_prop")}</a><a href="{url(i)}#contact">{t("nav_contact")}</a>'
    demo = f'<div class="demo"><span>{t("demo")}</span><a href="{wa_vente(i)}" target="_blank" rel="noopener">{t("demo_cta")}</a></div>' if DEMO else ""
    doc = f'''<!doctype html><html lang="{l}" dir="{"rtl" if i == 1 else "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>{e(titre)}</title><meta name="description" content="{e(desc)}">{'<meta name="robots" content="noindex">' if DEMO else ""}<link rel="canonical" href="{SITE}{url(i, chemin)}">{alt}
<meta property="og:title" content="{e(titre)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{SITE}{BASE}/img/partage.jpg"><meta property="og:type" content="website"><meta name="theme-color" content="#0E5A5E">
<link rel="icon" href="{BASE}/icone.svg"><link rel="preload" href="{BASE}/polices/{"rp-arabic" if i == 1 else "rk-latin"}.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{BASE}/site.css?v={V}">{f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>' if ld else ""}</head>
<body data-slug="{slug}">{demo}<header><a class="marque" href="{url(i)}">{ICONE}<span>{MARQUE}</span></a><nav id="nav">{nav}<div class="langues">{lang}</div></nav><button class="dev" type="button" aria-label="DH / €"><span data-d="MAD">DH</span><span data-d="EUR">€</span></button><button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="{t("menu")}"><i></i><i></i></button></header>
{haut}<main>{corps}</main>
<footer><div><a class="marque" href="{url(i)}">{ICONE}<span>{MARQUE}</span></a><p>{t("pied")}</p></div><div class="fl">{nav}</div><div class="fl">{"".join(f'<a href="{url(i, "quartiers/" + q["slug"][i])}">{e(q["t"][i])}</a>' for q in QUARTIERS.values())}</div><p class="credit"><a href="{wa_vente(i)}" target="_blank" rel="noopener">{t("pied2")}</a></p></footer>
<div class="flot"><button type="button" class="b-wa" data-ouvre="wa" aria-label="{t("w_t")}">{WA}</button><button type="button" class="b-chat" data-ouvre="chat">{BULLE}<span>{t("y_btn")}</span></button></div>
<script src="{BASE}/textes-{l}.js?v={V}"></script><script src="{BASE}/site.js?v={V}"></script></body></html>'''
    f = SORTIE + url(i, chemin)[len(BASE):]; f = f + "index.html" if f.endswith("/") else f + ".html"
    os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "w").write(doc)
def recherche(i):
    t = lambda k: e(T[k][i])
    return f'''<form class="recherche" id="recherche"><button type="button" class="champ" id="ch-dates"><small>{t("dates")}</small><b>{t("dates_v")}</b></button><label class="champ"><small>{t("voyageurs")}</small><select id="ch-pers">{"".join(f'<option value="{n}"{" selected" if n == 2 else ""}>{e(nb("pers", n, i))}</option>' for n in range(1, 11))}</select></label><button class="bt" type="submit">{t("chercher")}</button></form>'''
def faq(i): return f'<section class="bloc faq"><h2>{e(T["fq_t"][i])}</h2><div>{"".join(f"<details><summary>{e(q[i])}</summary><p>{e(r[i])}</p></details>" for q, r in FAQ)}</div></section>'
def contact(i): return f'<section class="contact" id="contact"><div><h2>{e(T["c_t"][i])}</h2><p>{e(T["c_p"][i])}</p></div><div class="bts"><button class="bt" type="button" data-ouvre="chat">{e(T["c_b"][i])}</button><button class="bt vert" type="button" data-ouvre="wa">{WA}{e(T["w_t"][i])}</button></div></section>'
def proprio(i): return f'<section class="prop"><div><h2>{e(T["po_t"][i])}</h2><p>{e(T["po_p"][i])}</p><a class="bt" href="{url(i, P_PROP)}">{e(T["po_b"][i])}</a></div>{img(SAFRAN, 4, i)}</section>'
def quartiers(i): return f'<section class="bloc" id="quartiers"><h2>{e(T["q_t"][i])}</h2><div class="quartiers">' + "".join(f'<a href="{url(i, "quartiers/" + q["slug"][i])}">{img(next(h for h in LOGEMENTS if h["slug"] == s), n, i)}<h3>{e(q["n"][i])}</h3><p>{e(q["d"][i])}</p></a>' for q, s, n in zip(QUARTIERS.values(), ("duplex-menthe", "appartement-jardin"), (3, 1))) + "</div></section>"
def logement_ld(h, i): return {"@context": "https://schema.org", "@type": "VacationRental", "name": h["n"][i], "description": h["d"][i], "image": [f"{SITE}{BASE}/img/{h['slug']}-{k}-1400.webp" for k in range(1, len(h["ph"]) + 1)], "address": {"@type": "PostalAddress", "addressLocality": VILLE[i], "addressRegion": QUARTIERS[h["q"]]["n"][i], "addressCountry": "MA"}, "numberOfRooms": h["ch"], "occupancy": {"@type": "QuantitativeValue", "maxValue": h["pers"]}, "priceRange": f"{h['prix']} MAD"}
def tout():
    for i, l in enumerate(L):
        t = lambda k: e(T[k][i])
        d = dict(lang=l, base=base(i), racine=BASE, eur=EUR, demo=DEMO, marque=MARQUE, vente=wa_vente(i), prop=url(i, P_PROP), t=tr(T, i), ui=tr(CHATUI, i), chat=[dict(m=c["m"], r=c["r"][i], wa=c.get("wa", 0), lien=c.get("lien", "")) for c in CHAT],
                 extras=[dict(k=k, p=p, u=u, n=n[i], d=x[i]) for k, p, u, n, x in EXTRAS], quartiers={k: q["n"][i] for k, q in QUARTIERS.items()},
                 logements=[dict(slug=h["slug"], c=h["c"], q=h["q"], prix=h["prix"], menage=h["menage"], pers=h["pers"], ch=h["ch"], min=h["min"], eq=h["eq"], n=h["n"][i], noms=list(h["n"]), a=h["a"][i], ph=[PIECES[p][i] for p in h["ph"]]) for h in LOGEMENTS])
        os.makedirs(SORTIE, exist_ok=True); open(f"{SORTIE}/textes-{l}.js", "w").write("window.ATLAS=" + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";")
        filtres = "".join(f'<button type="button" data-f="{f}" aria-pressed="{"true" if f == "tous" else "false"}">{t("f_" + f)}</button>' for f in ("tous", "piscine", "jardin", "gueliz"))
        corps = f'''<section class="bloc large" id="logements"><div class="tete"><h2>{t("l_t")}</h2><div class="filtres">{filtres}</div></div><p class="compte" aria-live="polite"></p><div class="grille">{"".join(carte(h, i, n in (0, 3)) for n, h in enumerate(LOGEMENTS))}</div><p class="vide" hidden>{t("l_vide")}</p></section>
<section class="direct"><h2>{t("d_t")}</h2><dl>{"".join(f"<div><dt>{e(a[i])}</dt><dd>{e(b[i])}</dd></div>" for a, b in T["d"])}</dl></section>
<section class="bloc etapes"><h2>{t("s_t")}</h2><ol>{"".join(f"<li><h3>{e(a[i])}</h3><p>{e(b[i])}</p></li>" for a, b in T["s"])}</ol></section>{quartiers(i)}{proprio(i)}{faq(i)}{contact(i)}'''
        haut = f'<section class="hero">{img(SAFRAN, 1, i, eager=True, sizes="100vw")}<div class="mot"><h1>{t("h1")}</h1><p>{t("hp")}</p></div>{recherche(i)}</section>'
        ld = {"@context": "https://schema.org", "@type": "LodgingBusiness", "name": MARQUE, "url": SITE + url(i), "description": T["seo_hd"][i], "address": {"@type": "PostalAddress", "addressLocality": VILLE[i], "addressCountry": "MA"}}
        page(i, "", T["seo_h"][i], T["seo_hd"][i], corps, ld=ld, haut=haut)
        for h in LOGEMENTS:
            n = len(h["ph"]); q = QUARTIERS[h["q"]]
            gal = "".join(f'<button type="button" data-photo="{k}" aria-label="{e(PIECES[h["ph"][k-1]][i])}">{img(h, k, i, eager=k == 1)}</button>' for k in range(1, 6))
            autres = [x for x in LOGEMENTS if x is not h]; autres.sort(key=lambda x: (x["q"] != h["q"], abs(x["pers"] - h["pers"])))
            corps = f'''<div class="galerie">{gal}<button type="button" class="toutes" data-photo="1">{e(T["p_photos"][i].format(n))}</button></div>
<div class="fiche"><article><div class="titre"><span class="cle" style="--c:{h["c"]}">{e(q["n"][i])}</span><h1>{e(h["n"][i])}</h1></div><p class="chapo">{e(h["a"][i])}</p><p class="faits">{e(SEP[i].join([nb("pers", h["pers"], i), nb("ch", h["ch"], i), nb("sdb", h["sdb"], i), str(h["m2"]) + " m²"]))}</p><p class="texte">{e(h["d"][i])}</p>
<h2>{t("p_equip")}</h2><ul class="equip">{"".join(f"<li>{e(EQUIP[x][i])}</li>" for x in h["eq"])}</ul><h2>{t("p_reg")}</h2><ul class="regles">{"".join(f"<li>{e(x[i])}</li>" for x in T["reg"])}</ul></article><aside id="resa" data-slug="{h["slug"]}"></aside></div>
<section class="bloc large"><h2>{t("p_autres")}</h2><div class="grille trois">{"".join(carte(x, i) for x in autres[:3])}</div></section>{contact(i)}
<div class="barre"><span>{prix(h["prix"], i)} <small>{t("nuit")}</small></span><a class="bt" href="#resa">{t("r_t")}</a></div>'''
            page(i, "logements/" + h["slug"], f'{h["n"][i]}, {q["n"][i]}, {VILLE[i]} | {MARQUE}', f'{h["a"][i]}. {nb("pers", h["pers"], i)}, {nb("ch", h["ch"], i)}. {T["r_sans"][i]}.', corps, slug=h["slug"], ld=logement_ld(h, i))
        for k, q in QUARTIERS.items():
            hs = [h for h in LOGEMENTS if h["q"] == k]
            corps = f'<section class="bloc large quartier"><h1>{e(q["t"][i])}</h1><p class="chapo">{e(q["d"][i])}</p><h2>{e(q["p"][0][i])}</h2><p class="texte">{e(q["p"][1][i])}</p><h2>{t("l_t")}</h2><div class="grille trois">{"".join(carte(h, i) for h in hs)}</div></section>{proprio(i)}{contact(i)}'
            page(i, "quartiers/" + q["slug"][i], f'{q["t"][i]}, {VILLE[i]} | {MARQUE}', q["d"][i], corps)
        corps = f'''<section class="ph"><div><h1>{t("pr_h")}</h1><p class="chapo">{t("pr_p")}</p></div>{img(LOGEMENTS[1], 1, i, eager=True)}</section>
<section class="calc" id="calcul"><h2>{t("pr_c")}</h2><div class="reglages"><label>{t("pr_prix")} <output id="o-prix"></output><input type="range" id="i-prix" min="300" max="4000" step="50" value="800"></label><label>{t("pr_nuits")} <output id="o-nuits"></output><input type="range" id="i-nuits" min="3" max="30" value="18"></label></div>
<div class="resultat"><p>{t("pr_vous")}</p><b id="r-vous"></b><p id="r-an"></p><dl><div><dt>{t("pr_rec")}</dt><dd id="r-rec"></dd></div><div><dt>{t("pr_com")}</dt><dd id="r-com"></dd></div></dl><small>{t("pr_note")}</small></div></section>
<section class="bloc services"><dl>{"".join(f"<div><dt>{e(a[i])}</dt><dd>{e(b[i])}</dd></div>" for a, b in T["pr_s"])}</dl></section>
<section class="bloc form"><h2>{t("pr_f")}</h2><form id="f-prop" novalidate><label>{t("nom")}<input required autocomplete="name"></label><label>{t("tel")}<input required type="tel" autocomplete="tel"></label><label>{t("pr_v")}<input required></label><button class="bt">{t("pr_e")}</button><p class="ok" role="status" hidden>{t("pr_ok")}</p></form></section>'''
        page(i, P_PROP, T["seo_p"][i], T["pr_p"][i], corps)
    open(SORTIE + "/icone.svg", "w").write(ICONE.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace('width="40" height="24"', ""))
if __name__ == "__main__": tout(); print("ok", sum(len(f) for _, _, f in os.walk(SORTIE)), "fichiers")
