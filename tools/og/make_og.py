#!/usr/bin/env python3
"""Images d'aperçu des liens (WhatsApp, Facebook…) : une image 1200×630 par page et par langue -> og/<lang>-<page>.jpg.
Lancer : python3 tools/og/make_og.py puis python3 tools/build.py (layout() prend og/<lang>-<page>.jpg s'il existe, sinon hero.jpg)."""
import html, os, re
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "og")
HERE = os.path.dirname(os.path.abspath(__file__))
e = html.escape
IMG = {"shop": "assets/img/boutique-apercu.webp", "sarah": "assets/img/llcfacile-portrait.webp", "compta": "assets/img/ma-compta-apercu.webp"}

# page -> (visuel, {langue: (petit titre, titre, sous-titre, pastille)})
P = {
 "home": ("sarah", {
   "fr": ("LLC américaine · en français", "Créez votre LLC américaine facilement", "Anonyme, domiciliation 12 mois, numéro US, comptes bancaires pro, Stripe et PayPal", "Dès 499 €"),
   "ar": ("LLC أمريكية · بالدارجة", "دير LLC ديالك فأمريكا بسهولة", "مجهولة، دوميسيلياسيون 12 شهر، رقم أمريكي، حسابات بنكية، Stripe و PayPal", "من 5 390 درهم"),
   "en": ("US LLC · made simple", "Create your US LLC, the easy way", "Anonymous, 12-month registered address, US number, business bank accounts, Stripe and PayPal", "From €499")}),
 "pricing": ("prices", {
   "fr": ("Nos formules", "Les tarifs LLC Facile", "Frais d'État inclus · paiement en 2 fois possible", ""),
   "ar": ("العروض ديالنا", "أثمنة LLC Facile", "مصاريف الولاية داخلة · الخلاص على جوج مرات ممكن", ""),
   "en": ("Our packages", "LLC Facile pricing", "State fees included · pay in 2 instalments", "")}),
 "of_ultimate": ("sarah", {
   "fr": ("Offre Ultimate", "Votre LLC américaine clé en main", "EIN, numéro US, domiciliation 12 mois, 2 ou 3 comptes bancaires pro, Stripe et PayPal", "499 €"),
   "ar": ("عرض Ultimate", "LLC أمريكية ديالك واجدة", "EIN، رقم أمريكي، دوميسيلياسيون 12 شهر، 2 ولا 3 حسابات بنكية، Stripe و PayPal", "5 390 درهم"),
   "en": ("Ultimate package", "Your US LLC, turnkey", "EIN, US number, 12-month address, 2 or 3 business bank accounts, Stripe and PayPal", "€499")}),
 "of_ultimate_launch": ("shop", {
   "fr": ("Offre Ultimate Launch · recommandée", "Votre LLC + votre boutique prête à vendre", "Sans stock, sans livraison : le fournisseur livre vos clients", "699 €"),
   "ar": ("عرض Ultimate Launch · كننصحو بيه", "LLC ديالك + حانوت واجد للبيع", "بلا ستوك وبلا توصيل: المورّد كيوصّل للكليان ديالك", "7 590 درهم"),
   "en": ("Ultimate Launch · recommended", "Your LLC + a store ready to sell", "No stock, no shipping: the supplier delivers to your customers", "€699")}),
 "of_premium": ("shop", {
   "fr": ("Offre Premium", "LLC, boutique et comptabilité de la 1re année", "Tout Ultimate Launch + déclarations et 2e année d'agent incluses", "999 €"),
   "ar": ("عرض Premium", "LLC، حانوت والمحاسبة ديال العام الأول", "كلشي ديال Ultimate Launch + التصريحات والعام الثاني داخلين", "10 850 درهم"),
   "en": ("Premium package", "LLC, store and first-year accounting", "All of Ultimate Launch + filings and 2nd-year agent included", "€999")}),
 "benefits": ("sarah", {
   "fr": ("Les avantages", "Pourquoi une LLC américaine ?", "Anonyme, encaissements Stripe et PayPal, comptes en dollars, 6 mois d'accompagnement", ""),
   "ar": ("المزايا", "علاش LLC أمريكية؟", "مجهولة، Stripe و PayPal، حسابات بالدولار، 6 شهور ديال المرافقة", ""),
   "en": ("Benefits", "Why a US LLC?", "Anonymous, Stripe and PayPal, dollar accounts, 6 months of support", "")}),
 "how": ("sarah", {
   "fr": ("Comment ça marche", "10 minutes pour vous, on s'occupe du reste", "Formulaire, dépôt au Wyoming, EIN, banque et Stripe : 100 % en ligne", ""),
   "ar": ("كيفاش كتخدم", "10 دقايق ليك، وحنا نتكلفو بالباقي", "الاستمارة، التسجيل فوايومينغ، EIN، البنك و Stripe: كلشي أونلاين", ""),
   "en": ("How it works", "10 minutes for you, we handle the rest", "Form, Wyoming filing, EIN, bank and Stripe: 100% online", "")}),
 "faq": ("sarah", {
   "fr": ("Questions fréquentes", "Toutes vos questions sur la LLC", "Visa, délais, impôts, Stripe, banque : les réponses claires", ""),
   "ar": ("الأسئلة", "كاع الأسئلة على LLC", "الفيزا، المدة، الضرائب، Stripe، البنك: أجوبة واضحة", ""),
   "en": ("FAQ", "All your questions about the LLC", "Visa, timing, taxes, Stripe, bank: clear answers", "")}),
 "contact": ("sarah", {
   "fr": ("Contact", "Parlons de votre projet", "WhatsApp Maroc +212 6 63 28 51 19 · France +33 7 80 80 31 30", ""),
   "ar": ("تواصل معانا", "نهضرو على المشروع ديالك", "واتساب +212 6 63 28 51 19", ""),
   "en": ("Contact", "Let's talk about your project", "WhatsApp +212 6 63 28 51 19 · +33 7 80 80 31 30", "")}),
 "order": ("sarah", {
   "fr": ("Créer ma LLC", "Votre LLC américaine en 10 minutes de formulaire", "Paiement sécurisé par carte · en 1 ou 2 fois", ""),
   "ar": ("دير LLC ديالك", "LLC أمريكية ف 10 دقايق ديال الاستمارة", "خلاص آمن بالكارط · مرة ولا جوج", ""),
   "en": ("Create my LLC", "Your US LLC in a 10-minute form", "Secure card payment · in 1 or 2 instalments", "")}),
 "partners": ("sarah", {"fr": ("Apporteurs d'affaires", "Gagnez une commission sur chaque LLC", "Partenaire indépendant · espace en ligne · versements tous les 15 jours", "")}),
 "apply": ("sarah", {"fr": ("Devenir apporteur", "Rejoignez LLC Facile comme partenaire", "Commission sur chaque client · outils et scripts fournis", "")}),
}
for k, pays in (("c_ma", "le Maroc"), ("c_tn", "la Tunisie"), ("c_fr", "la France"), ("c_be", "la Belgique"), ("c_ch", "la Suisse")):
    P[k] = ("sarah", {"fr": ("LLC Facile", f"Créer une LLC américaine depuis {pays}", "100 % en ligne, en français · anonyme · domiciliation 12 mois · numéro US", "Dès 499 €")})

PRICES = {"fr": [("Ultimate", "499 €"), ("Ultimate Launch", "699 €"), ("Premium", "999 €")],
          "ar": [("Ultimate", "5 390 درهم"), ("Ultimate Launch", "7 590 درهم"), ("Premium", "10 850 درهم")],
          "en": [("Ultimate", "€499"), ("Ultimate Launch", "€699"), ("Premium", "€999")]}


def card(lang, kind, k, t, s, chip):
    rtl = lang == "ar"
    num = lambda x: re.sub(r"(\d[\d ]*\d|\d)", r'<bdi dir="ltr">\1</bdi>', e(x))
    if kind == "prices":
        vis = '<div class="pr">' + "".join(f'<div class="pc{" hi" if n == "Ultimate Launch" else ""}"><span>{e(n)}</span><b>{num(p)}</b></div>' for n, p in PRICES[lang]) + "</div>"
    elif kind == "shop":
        vis = f'<img class="shop" src="file://{ROOT}/{IMG["shop"]}">'
    else:
        vis = f'<img class="sarah" src="file://{ROOT}/{IMG["sarah"]}">'
    num = lambda x: re.sub(r"(\d[\d ]*\d|\d)", r'<bdi dir="ltr">\1</bdi>', e(x))
    chip_h = f'<div class="chip">{num(chip)}</div>' if chip else ""
    return f'''<!doctype html><html dir="{"rtl" if rtl else "ltr"}"><head><meta charset="utf-8"><style>
@font-face{{font-family:Kufi;src:url(file://{HERE}/fonts/noto-kufi-arabic-arabic-400-normal.woff2);font-weight:400}}
@font-face{{font-family:Kufi;src:url(file://{HERE}/fonts/noto-kufi-arabic-arabic-700-normal.woff2);font-weight:700}}
*{{margin:0;box-sizing:border-box}}body{{width:1200px;height:630px;overflow:hidden;background:radial-gradient(circle at {"20%" if rtl else "80%"} 30%,#1d3357,#0B1A33 60%);font-family:Inter,{"Kufi," if rtl else ""}sans-serif;color:#fff;position:relative}}
.bar{{position:absolute;left:0;right:0;bottom:0;height:10px;background:#D4A63A}}
.txt{{position:absolute;top:56px;{"right" if rtl else "left"}:64px;width:{"560" if kind != "prices" else "600"}px}}
.logo{{font-family:"Inter Display",Inter;font-style:italic;font-weight:800;font-size:30px;direction:ltr;display:inline-block}}.logo b{{color:#D4A63A}}.logo i{{color:#9AA6B8;font-weight:500;font-size:22px}}
.k{{margin-top:44px;color:#E8A33D;font-weight:700;font-size:{"22" if rtl else "20"}px;letter-spacing:{"0" if rtl else "1.5px"};text-transform:uppercase}}
h1{{margin-top:12px;font-family:{"Kufi" if rtl else '"Inter Display",Inter'},sans-serif;font-weight:800;font-size:{"48" if rtl else "54"}px;line-height:{"1.35" if rtl else "1.05"};letter-spacing:{"0" if rtl else "-1.2px"}}}
p{{margin-top:18px;font-size:{"22" if rtl else "23"}px;line-height:1.45;color:#C9D1DD}}
.chip{{display:inline-block;margin-top:24px;background:#E8A33D;color:#0B1A33;font-weight:800;font-size:30px;border-radius:40px;padding:8px 26px}}
.shop{{position:absolute;{"left" if rtl else "right"}:-40px;top:120px;width:640px}}
.sarah{{position:absolute;{"left" if rtl else "right"}:30px;bottom:10px;height:520px}}
.pr{{position:absolute;{"left" if rtl else "right"}:60px;top:150px;display:flex;flex-direction:column;gap:16px;width:420px}}
.pc{{background:#13243D;border:1px solid #2A3B57;border-radius:18px;padding:18px 26px;display:flex;justify-content:space-between;align-items:center;font-size:24px}}.pc b{{font-size:32px;color:#E8A33D}}
.pc.hi{{border:2px solid #E8A33D;background:#1d3357}}
</style></head><body><div class="txt"><div class="logo"><b>LLC</b>Facile<i>.com</i></div><div class="k">{e(k)}</div><h1>{e(t)}</h1><p>{e(s)}</p>{chip_h}</div>{vis}<div class="bar"></div></body></html>'''


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": 1200, "height": 630})
        for key, (kind, langs) in P.items():
            for lang, (k, t, s, chip) in langs.items():
                src = os.path.join("/tmp", f"og-{lang}-{key}.html")
                open(src, "w", encoding="utf-8").write(card(lang, kind, k, t, s, chip))
                pg.goto("file://" + src); pg.wait_for_timeout(250)
                pg.screenshot(path=os.path.join(OUT, f"{lang}-{key}.jpg"), type="jpeg", quality=85)
        b.close()
    print(len(os.listdir(OUT)), "images dans og/")
