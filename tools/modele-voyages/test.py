"""Contrôle des deux sites modèles : toutes les pages (390 et 1440 px), réservation complète, chat. Serveur local sur 8123."""
import os, sys
from playwright.sync_api import sync_playwright
R = os.path.abspath(os.path.dirname(__file__) + "/../.."); H = "http://127.0.0.1:8123"; D = sys.argv[1] if len(sys.argv) > 1 else "/tmp"
Q = {"modele-excursions": {"": ["Que faire demain ?", "Du surf samedi, 2 personnes", "et pour 4 personnes ?", "moins de 300 DH", "le 14 janvier à marrakech pour 2 adultes et 1 enfant", "combien coûte l'atlas ?", "vous venez nous chercher ?", "on est 20 pour un anniversaire", "je suis enceinte je peux faire du surf ?", "gorges demain 12 personnes", "quel est le sens de la vie", "merci"],
 "/ar": ["شنو ندير غدا؟", "سورف نهار السبت، 2 د الناس", "أقل من 300 درهم", "شحال ثمن الأطلس؟", "واش كتجيو تاخدونا؟"], "/en": ["What can I do tomorrow?", "surfing on Saturday, 2 people", "under €30", "do you pick us up?", "is the medina free on January 5th for 3 people?"]},
 "modele-voyage": {"": ["Où partir sans visa ?", "Omra pour 2 personnes", "Moins de 7 000 DH", "Je cherche un billet", "Lisbonne en mars, 2 personnes", "et en avril ?", "il faut un visa pour l'espagne ?", "je peux payer en plusieurs fois ?", "voyage de noces en juin", "le canada en été pour 2 adultes et 2 enfants combien ?", "si mon visa est refusé ?", "bonjour"],
 "/ar": ["فين نمشي بلا فيزا؟", "العمرة لـ 2 د الناس", "أقل من 7000 درهم", "بغيت نمشي لإسبانيا فمارس", "كنقلب على تيكي"], "/en": ["Where can I go with no visa?", "Umrah for 2 people", "Lisbon in March, 2 people", "under €600", "do I need a visa for Italy?"]}}
with sync_playwright() as p:
    b = p.chromium.launch(); n = 0; pb = 0
    for s in Q:
        g = b.new_page(); g.on("pageerror", lambda e: print("ERREUR", g.url, str(e)[:200])); g.on("response", lambda r: r.status > 399 and print(r.status, r.url))
        for d, _, fs in os.walk(f"{R}/{s}"):
            for f in fs:
                if not f.endswith(".html"): continue
                u = os.path.join(d, f)[len(R):].replace("index.html", "").replace(".html", ""); n += 1
                for w in (360, 1440):
                    g.set_viewport_size({"width": w, "height": 800}); g.goto(H + u); o = g.evaluate("document.documentElement.scrollWidth-innerWidth")
                    if o > 0: print("DÉBORDE", u, w, o)
                for h in g.eval_on_selector_all("a[href^='/modele']", "l=>l.map(a=>a.getAttribute('href').split(/[?#]/)[0])"):
                    q = R + h; ok = os.path.exists(q + ("index.html" if h.endswith("/") else ".html"))
                    if not ok: print("LIEN MORT", u, h)
        for l in Q[s]:
            g.goto(H + f"/{s}{l}/"); g.evaluate("SITE_TEST.oublie()"); print(f"\n== {s}{l}")
            for q in Q[s][l]: r = g.evaluate("q=>{const r=SITE_TEST.repond(q);return r.t+'  '+(r.l||[]).map(c=>c.s+'@'+c.d).join(' ')+(r.wa?' [WhatsApp]':'')+(r.lien?' [page]':'')}", q); print(f"- {q}\n    {r}")
        g.close()
    for u, i in (("modele-excursions/excursions/gorges", 0), ("modele-excursions/ar/excursions/surf", 0), ("modele-voyage/voyages/tunis", 1), ("modele-voyage/en/voyages/leman", 1)):
        g = b.new_page(viewport={"width": 390, "height": 844}); g.on("pageerror", lambda e: print("ERREUR", str(e)[:200])); g.goto(f"{H}/{u}"); nm = u.replace("/", "_")
        g.locator("#resa [data-k]:not([disabled])").nth(1).click(); g.locator("#resa .option input").first.check(); g.locator("[data-c=e] [data-n='1']").click(); tot = g.locator(".r-ligne.tot .prix").inner_text(); g.locator("#resa").screenshot(path=f"{D}/{nm}-1.png")
        g.locator(".go").click(); g.locator("dialog form .bt").click(); assert g.locator(".err").count() >= 2
        for k, v in (("nom", "Lina Berrada"), ("tel", "0600000000"), ("mail", "lina@exemple.ma"), ("lieu", "Riad Menthe")):
            if g.locator(f"dialog [name={k}]").count(): g.fill(f"dialog [name={k}]", v)
        g.locator("dialog form .bt").click(); g.screenshot(path=f"{D}/{nm}-2.png"); g.locator("dialog .acc input").check(); g.locator("dialog .v").click(); g.screenshot(path=f"{D}/{nm}-3.png"); g.locator("dialog .v").click(); g.wait_for_timeout(300); g.screenshot(path=f"{D}/{nm}-4.png"); print(u, tot, g.locator(".recu").inner_text().replace("\n", " | ")); g.close()
    g = b.new_page(viewport={"width": 390, "height": 844}); g.goto(H + "/modele-voyage/"); g.evaluate("scrollTo(0,900)"); g.wait_for_timeout(400); g.locator(".b-chat").click(); g.fill(".chat input", "Lisbonne en mars, 2 personnes"); g.keyboard.press("Enter"); g.wait_for_timeout(900); g.screenshot(path=f"{D}/chat.png")
    g.goto(H + "/modele-voyage/billets"); g.fill("[name=a]", "Istanbul"); g.fill("[name=al]", "2027-03-04"); g.locator("#fb .bt").click(); print(g.locator(".msgwa").inner_text())
    print("\n", n, "pages contrôlées")
