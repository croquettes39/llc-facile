"""python3 tools/modele-voyages/build.py -> modele-excursions/ et modele-voyage/ (fr, ar, en).
Contenu : excursions.py, voyages.py, commun.py. Style : site.css + excursions.css / voyages.css. Comportement : site.js. Monter V après un changement."""
import json, re, os, sys, shutil, importlib
from html import escape as e
from urllib.parse import quote
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI)
V = 2; L = ["fr", "ar", "en"]; RACINE = os.path.abspath(ICI + "/../..")
def tr(o, i):
    if isinstance(o, tuple) and len(o) == 3 and all(isinstance(x, str) for x in o): return o[i]
    if isinstance(o, dict): return {k: tr(v, i) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [tr(v, i) for v in o]
    return o
WA = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.300-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.200-.5.100-1.500-.7-2.500-1.300-3.400-3-.3-.4.3-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.400-.600-.400h-.5c-.2 0-.5.1-.7.300-.8.8-1 1.700-1 2.500 0 1.500 1.100 2.900 1.200 3.100.200.2 2.100 3.300 5.200 4.600 1.900.8 2.700.9 3.600.7.6-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.1-.3-.2-.500-.3Z"/></svg>'
BULLE = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H11l-5 4v-4H4Z"/></svg>'
SIGLE = {"ex": '<svg viewBox="0 0 40 28" width="40" height="28" aria-hidden="true"><path d="M1 27 14 5l7 11 4-6 14 17Z" fill="#2B35B8"/><circle cx="29" cy="6" r="5" fill="#FFC21F"/></svg>',
 "vo": '<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><g fill="#12513B">' + "".join(f'<ellipse cx="16" cy="8" rx="4.300" ry="7.500" transform="rotate({r} 16 16)"/>' for r in range(0, 360, 72)) + '</g><circle cx="16" cy="16" r="3.600" fill="#E0246F"/></svg>'}
SEP = [", ", "، ", ", "]
def site(M):
    ex = M.MODE == "ex"; T = M.T; BASE = M.BASE; S = RACINE + BASE; DOS = "excursions" if ex else "voyages"; os.makedirs(S, exist_ok=True)
    base = lambda i: BASE + ("" if i == 0 else "/" + L[i]); url = lambda i, p="": base(i) + "/" + p
    num = lambda n, i: f"{n:,}".replace(",", "," if i == 2 else "\u00a0")
    prix = lambda n, i: f'<bdi class="prix" data-mad="{n}">{num(n, i)}\u00a0{"درهم" if i == 1 else "DH"}</bdi>'
    img = lambda n, alt, i, cls="", eager=False, sizes="(max-width:700px) 100vw, 50vw": f'<img src="{BASE}/img/{n}-1400.webp" srcset="{BASE}/img/{n}-640.webp 640w, {BASE}/img/{n}-1400.webp 1400w" sizes="{sizes}" alt="{e(alt[i])}" class="{cls}" {"fetchpriority=high" if eager else "loading=lazy"} decoding="async">'
    vente = lambda i: f"https://wa.me/{M.WA_VENTE}?text={quote(T['demo_wa'][i])}"
    def carte(o, i):
        t = lambda k: e(T[k][i]); im = img(*o["ph"][0], i, sizes="(max-width:700px) 100vw, 40vw") if o["ph"] else f'<span class="sansph" aria-hidden="true">{e(o["p"][i])}</span>'
        flt = o["v"] if ex else " ".join(["court"] * (o["nuits"] <= 5) + ["sans"] * (o["slug"] == "tunis"))
        inf = SEP[i].join([M.VILLES[o["v"]][i], o["dur"][i]]) if ex else SEP[i].join([o["p"][i], T["nuits"][i].format(o["nuits"])])
        return f'''<a class="carte{"" if o["ph"] else " sans"}" href="{url(i, DOS + "/" + o["slug"])}" data-slug="{o["slug"]}" data-f="{flt}"><div class="vue">{im}</div><div class="ctxt"><h3>{e(o["n"][i])}</h3><p class="acc">{e(o["a"][i])}</p><p class="faits">{e(inf)}</p><p class="cprix"><span>{"" if ex else t("des") + " "}<b>{prix(o["prix"], i)}</b></span><span class="proch"></span></p></div></a>'''
    def page(i, chemin, titre, desc, corps, slug="", ld=None):
        t = lambda k: e(T[k][i]); l = L[i]
        lang = "".join(f'<a href="{url(j, chemin)}" lang="{L[j]}"{" aria-current=true" if j == i else ""}>{["Français", "الدارجة", "English"][j]}</a>' for j in range(3))
        alt = "".join(f'<link rel="alternate" hreflang="{["fr", "ar-MA", "en"][j]}" href="{M.SITE}{url(j, chemin)}">' for j in range(3))
        l2 = url(i) + "#prive" if ex else url(i, "voyages/omra")
        ordre = [("nav1", url(i) + "#offres"), ("nav2", l2), ("nav3", url(i, M.P2)), ("nav4", url(i) + "#contact")]
        nav = "".join(f'<a href="{h}">{t(k)}</a>' for k, h in ordre)
        demo = f'<div class="demo"><span>{t("demo")}</span><a href="{vente(i)}" target="_blank" rel="noopener">{t("demo_cta")}</a></div>' if M.DEMO else ""
        marque = f'<a class="marque" href="{url(i)}">{SIGLE[M.MODE]}<span>{M.MARQUE}</span></a>'
        doc = f'''<!doctype html><html lang="{l}" dir="{"rtl" if i == 1 else "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>{e(titre)}</title><meta name="description" content="{e(desc)}">{'<meta name="robots" content="noindex">' if M.DEMO else ""}<link rel="canonical" href="{M.SITE}{url(i, chemin)}">{alt}
<meta property="og:title" content="{e(titre)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{M.SITE}{BASE}/img/partage.jpg"><meta property="og:type" content="website"><meta name="theme-color" content="{M.COUL}">
<link rel="icon" href="{BASE}/icone.svg"><link rel="preload" href="{BASE}/polices/t-{"arabic" if i == 1 else "latin"}.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{BASE}/site.css?v={V}">{f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>' if ld else ""}</head>
<body data-slug="{slug}">{demo}<header>{marque}<nav id="nav">{nav}<div class="langues">{lang}</div></nav><button class="dev" type="button" aria-label="DH / €"><span data-d="MAD">DH</span><span data-d="EUR">€</span></button><button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="{t("menu")}"><i></i><i></i></button></header>
<main>{corps}</main>
<footer><div>{marque}<p>{t("pied")}</p><p>{t("licence")}</p></div><div class="fl">{nav}</div><div class="fl">{"".join(f'<a href="{url(i, DOS + "/" + o["slug"])}">{e(o["n"][i])}</a>' for o in M.O[:5])}</div><p class="credit"><a href="{vente(i)}" target="_blank" rel="noopener">{t("pied2")}</a></p></footer>
<div class="flot"><button type="button" class="b-wa" data-ouvre="wa" aria-label="{t("w_t")}">{WA}</button><button type="button" class="b-chat" data-ouvre="chat">{BULLE}<span>{t("y_btn")}</span></button></div>
<script src="{BASE}/textes-{l}.js?v={V}"></script><script src="{BASE}/site.js?v={V}"></script></body></html>'''
        f = S + url(i, chemin)[len(BASE):]; f = f + "index.html" if f.endswith("/") else f + ".html"
        os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "w").write(doc)
    for i, l in enumerate(L):
        t = lambda k: e(T[k][i])
        off = []
        for o in M.O:
            r = {k: o[k] for k in ("slug", "prix", "enf", "places", "kw")}; r.update(n=o["n"][i], a=o["a"][i], ph=[[p, a[i]] for p, a in o["ph"]])
            r.update(dict(h=o["h"], v=M.VILLES[o["v"]][i], vk=o["v"], prive=o["prive"], dur=o["dur"][i]) if ex else dict(nuits=o["nuits"], single=o["single"], pas=o["pas"], visa=o["visa"][i])); off.append(r)
        d = dict(mode=M.MODE, lang=l, base=base(i), racine=BASE, dossier=DOS, eur=M.EUR, demo=M.DEMO, vente=vente(i), app=M.DEMO_APP, p2=url(i, M.P2), t=tr(T, i), ui=tr(M.UI, i), chat=[dict(k=c["k"], m=c["m"], r=c["r"][i], wa=c.get("wa", 0), lien=c.get("lien", 0), o=c.get("o", ""), f=c.get("f", 0), x=c.get("x", 0)) for c in M.CHAT], extras=[dict(k=k, p=p, u=u, n=n[i], d=x[i]) for k, p, u, n, x in M.EXTRAS], offres=off)
        open(f"{S}/textes-{l}.js", "w").write("window.SITE=" + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";")
        faq = f'<section class="bloc faq"><h2>{t("fq_t")}</h2><div>{"".join(f"<details><summary>{e(q[i])}</summary><p>{e(r[i])}</p></details>" for q, r in M.FAQ)}</div></section>'
        contact = f'<section class="contact" id="contact"><div><h2>{t("c_t")}</h2><p>{t("c_p")}</p></div><div class="bts"><button class="bt" type="button" data-ouvre="chat">{t("c_b")}</button><button class="bt vert" type="button" data-ouvre="wa">{WA}{t("w_t")}</button></div></section>'
        im = lambda o, k=0, **kw: img(*next(x for x in M.O if x["slug"] == o)["ph"][k], i, **kw)
        filtres = "".join(f'<button type="button" data-f="{k}" aria-pressed="{"true" if k == "tous" else "false"}">{n}</button>' for k, n in ([("tous", t("f_tous"))] + ([(k, e(v[i])) for k, v in M.VILLES.items()] if ex else [("sans", t("f_sans")), ("court", t("f_court"))])))
        liste = f'<section class="bloc" id="offres"><div class="tete"><h2>{t("l_t")}</h2><div class="filtres">{filtres}</div></div><div class="grille" id="liste">{"".join(carte(o, i) for o in M.O if o["slug"] != "omra")}</div></section>'
        part = lambda im_: f'<section class="part"><div><h2>{t("po_t")}</h2><p>{t("po_p")}</p><a class="bt" href="{url(i, M.P2)}">{t("po_b")}</a></div>{im_}</section>'
        if ex:
            corps = f'''<section class="hero"><div class="mot"><h1>{t("h1")}</h1><p>{t("hp")}</p></div><div class="duo">{im("gorges", eager=True, sizes="(max-width:1000px) 60vw, 25vw")}{im("surf", 1, eager=True, sizes="(max-width:1000px) 40vw, 22vw")}</div>
<div class="tableau" id="tableau"><div class="t-haut"><p><b>{t("tab_t")}</b> <span class="journ"></span></p><div class="jours3">{"".join(f'<button type="button" aria-pressed="false">{t(k)}</button>' for k in ("tab_a", "tab_d", "tab_ad"))}</div></div><div class="lignes"></div></div></section>{liste}
<section class="prive" id="prive">{im("dunes", sizes="100vw")}<div><h2>{t("g_t")}</h2><p>{t("g_p")}</p><ul>{"".join(f'<li><a href="{url(i, DOS + "/" + o["slug"])}?prive=1"><span>{e(o["n"][i])}</span><b>{prix(o["prive"], i)}</b></a></li>' for o in M.O)}</ul><small>{e(T["g_l"][i].format("").strip())}</small></div></section>
<section class="bloc direct"><h2>{t("d_t")}</h2><dl>{"".join(f"<div><dt>{e(a[i])}</dt><dd>{e(b[i])}</dd></div>" for a, b in T["d"])}</dl></section>{part(im("cuisine", 2))}{faq}{contact}'''
        else:
            om = next(o for o in M.O if o["slug"] == "omra")
            sd = f'<select name="d" aria-label="{t("nav1")}">' + "".join(f'<option value="{o["slug"]}">{e(o["n"][i])}</option>' for o in M.O if o["slug"] != "omra") + "</select>"
            sp = f'<select name="p" aria-label="{t("pers").format("")}">' + "".join(f'<option value="{n}">{e(T["pers1"][i] if n == 1 and i != 2 else ["une personne", "", "one"][i] if n == 1 else T["pers"][i].format(n) if i != 2 else str(n))}</option>' for n in range(2, 7)) + "</select>"
            phrase = e(T["phrase"][i]).replace("{d}", sd).replace("{m}", '<select name="m" aria-label="' + ["Mois", "الشهر", "Month"][i] + '"></select>').replace("{p}", sp)
            phrase = re.sub(r"(<select.*?</select>)([,،.]?)", r'<span class="trou">\1\2</span>', phrase, flags=re.S)
            corps = f'''<section class="hero"><h1>{t("h1")}</h1><form id="phrase">{phrase}</form><p>{t("hp")}</p><div id="propos" aria-live="polite"></div></section>{liste}
<section class="omra"><div><h2>{t("om_t")}</h2><p>{e(om["d"][i])}</p><p class="oprix">{t("des")} <b>{prix(om["prix"], i)}</b> {t("parpers")}</p><a class="bt" href="{url(i, "voyages/omra")}">{t("om_b")}</a>{im("omra")}</div><ol>{"".join(f"<li><b>{e(a[i])}</b><span>{e(b[i])}</span></li>" for a, b in om["prog"])}</ol></section>
<section class="bloc etapes"><h2>{t("s_t")}</h2><ol>{"".join(f"<li><h3>{e(a[i])}</h3><p>{e(b[i])}</p></li>" for a, b in T["s"])}</ol></section>{part(img(*M.AVION, i))}{faq}{contact}'''
        page(i, "", T["seo_h"][i], T["seo_d"][i], corps, ld={"@context": "https://schema.org", "@type": "TravelAgency", "name": M.MARQUE, "url": M.SITE + url(i), "description": T["seo_d"][i]})
        for o in M.O:
            n = len(o["ph"]); gal = f'<div class="galerie g{n}">' + "".join(f'<button type="button" data-photo="{k}" aria-label="{e(a[i])}">{img(p, a, i, eager=k == 0, sizes="(max-width:700px) 100vw, 60vw")}</button>' for k, (p, a) in enumerate(o["ph"])) + "</div>" if n else ""
            inf = [(t("heure"), f'<bdi>{o["h"]}</bdi>, {e(M.VILLES[o["v"]][i])}' if i != 1 else f'<bdi>{o["h"]}</bdi>، {e(M.VILLES[o["v"]][i])}'), (t("duree"), e(o["dur"][i])), (t("groupe"), e(T["max"][i].format(o["places"])))] if ex else []
            prog = "".join(f'<li><b>{f"<bdi>{a}</bdi>" if ex else e(a[i])}</b><span>{e(b[i])}</span></li>' for a, b in o["prog"])
            visa = "" if ex else f'<h2>{t("visa")}</h2><p class="visa">{e(o["visa"][i])}<small>{t("visa_n")}</small></p>'
            autres = [x for x in M.O if x is not o and x["ph"]]; autres.sort(key=lambda x: (x["v"] != o["v"]) if ex else abs(x["prix"] - o["prix"]))
            chapeau = f'<h1>{e(o["n"][i])}</h1><p class="chapo">{e(o["a"][i])}</p>'
            corps = f'''{gal}<div class="fiche"><article>{chapeau}{"<dl class='infos'>" + "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in inf) + "</dl>" if ex else f"<p class='faits'>{e(SEP[i].join([o['p'][i], T['nuits'][i].format(o['nuits'])]))}</p>"}<p class="texte">{e(o["d"][i])}</p>
<h2>{t("prog")}</h2><ol class="prog">{prog}</ol><div class="incl"><div><h2>{t("inc")}</h2><ul class="oui">{"".join(f"<li>{e(x[i])}</li>" for x in o["inc"])}</ul></div><div><h2>{t("non")}</h2><ul class="pas-c">{"".join(f"<li>{e(x[i])}</li>" for x in o["non"])}</ul></div></div>{visa}</article><aside id="resa"></aside></div>
<section class="bloc"><h2>{t("autres")}</h2><div class="grille trois">{"".join(carte(x, i) for x in autres[:3 if ex else 2])}</div></section>{contact}
<div class="barre"><span>{prix(o["prix"], i)} <small>{t("parpers")}</small></span><a class="bt" href="#resa">{t("reserver")}</a></div>'''
            ld = {"@context": "https://schema.org", "@type": "TouristTrip", "name": o["n"][i], "description": o["d"][i], "offers": {"@type": "Offer", "price": o["prix"], "priceCurrency": "MAD"}, "provider": {"@type": "TravelAgency", "name": M.MARQUE}}
            page(i, DOS + "/" + o["slug"], f'{o["n"][i]} | {M.MARQUE}', o["d"][i], corps, slug=o["slug"], ld=ld)
        if ex:
            corps = f'''<section class="p2"><div><h1>{t("p2_h")}</h1><p class="chapo">{t("p2_p")}</p></div>{im("surf", 2, eager=True)}</section>
<section class="calc"><h2>{t("p2_c")}</h2><div class="reglages"><label>{t("p2_1")} <output id="o1"></output><input type="range" id="i1" min="5" max="200" step="5" value="40"></label><label>{t("p2_2")} <output id="o2"></output><input type="range" id="i2" min="150" max="800" step="10" value="380"></label></div><div class="resultat"><p>{t("p2_v")}</p><b id="v"></b><dl><div><dt>{t("p2_r")}</dt><dd id="ca"></dd></div><div><dt>{t("p2_t")}</dt><dd id="part"></dd></div></dl><small>{t("p2_n")}</small></div></section>
<section class="bloc direct"><dl>{"".join(f"<div><dt>{e(a[i])}</dt><dd>{e(b[i])}</dd></div>" for a, b in T["p2_s"])}</dl></section>
<section class="bloc form"><h2>{t("p2_f")}</h2><form id="f2" novalidate><label class="ch">{t("nom")}<input required autocomplete="name"></label><label class="ch">{t("tel")}<input required type="tel" autocomplete="tel"></label><label class="ch">{t("p2_x")}<input required></label><button class="bt">{t("p2_e")}</button><p class="ok" role="status" hidden>{t("ok_env")}</p></form></section>'''
        else:
            corps = f'''<section class="p2"><div><h1>{t("p2_h")}</h1><p class="chapo">{t("p2_p")}</p></div><form id="fb" novalidate><label class="ch">{t("p2_de")}<select name="de">{"".join(f"<option>{e(v[i])}</option>" for v in T["villes"])}</select></label><label class="ch">{t("p2_a")}<input name="a" required autocomplete="off"></label><label class="ch">{t("p2_al")}<input name="al" type="date" required></label><label class="ch">{t("p2_re")}<input name="re" type="date"></label><label class="ch">{t("p2_n")}<select name="n">{"".join(f"<option>{n}</option>" for n in range(1, 10))}</select></label><label class="option"><input name="b" type="checkbox"><span>{t("p2_b")}</span></label><button class="bt">{t("p2_e")}</button></form></section>{liste}{faq}{contact}'''
        page(i, M.P2, f'{T["nav3"][i]} | {M.MARQUE}', T["p2_p"][i], corps)
    open(S + "/icone.svg", "w").write(SIGLE[M.MODE].replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '))
    shutil.copy(ICI + "/site.js", S); open(S + "/site.css", "w").write(open(ICI + f"/{'excursions' if ex else 'voyages'}.css").read() + open(ICI + "/site.css").read())
if __name__ == "__main__":
    for n in ("excursions", "voyages"): site(importlib.import_module(n))
    print("ok")
