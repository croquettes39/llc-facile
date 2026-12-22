"""Parcourt toute la démo de Gestion Voyages (écrans et fenêtres) : erreurs, débordements à 390 px, textes non traduits. python3 parcours.py [fr|ar|en] [dossier de captures]"""
import sys, os
from playwright.sync_api import sync_playwright as P
L = sys.argv[1] if len(sys.argv) > 1 else "ar"; DOS = sys.argv[2] if len(sys.argv) > 2 else None; manq = set(); pb = []
if DOS: os.makedirs(DOS, exist_ok=True)
with P() as p:
    b = p.chromium.launch()
    for m in ("tourisme", "voyage"):
        g = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1.5); g.on("pageerror", lambda e: pb.append(str(e))); g.on("console", lambda c: c.type == "error" and pb.append(c.text))
        g.goto(f"http://127.0.0.1:8123/voyages/?demo&l={L}&m={m}"); g.wait_for_selector("#vue > *"); n = [0]
        def voir(nom):
            g.wait_for_timeout(120); n[0] += 1
            d = g.evaluate("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('dialog[open] *')].filter(e=>e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflowX==='visible'&&e.clientWidth).length]"); manq.update(g.evaluate("[...LANGUES.manquants]"))
            if d[0] > 0 or d[1]: pb.append(f"{m} {nom} déborde {d}")
            if DOS: g.screenshot(path=f"{DOS}/{m}-{n[0]:02d}-{nom}.png", full_page="dlg" not in nom)
        def aller(h, nom): g.evaluate(f"location.hash='{h}'"); voir(nom)
        def dlg(sel, nom, k=0):
            e = g.locator(sel); 
            if e.count() <= k: pb.append(f"absent {m} {sel}"); return
            e.nth(k).click(); voir("dlg-" + nom); g.locator("#dlg [data-fermer]").click()
        voir("jour")
        if m == "tourisme":
            dlg("[data-act=depart]", "depart"); aller("departs", "departs"); g.locator("[data-s='-7']").click(); voir("departs-avant"); g.locator("[data-s='0']").click(); aller("excursions", "excursions"); dlg("[data-exc]", "excursion"); aller("jour", "jour2"); g.locator("[data-va^='depart/']").nth(1).click(); voir("depart")
            dlg("[data-ajout]", "clients"); dlg("[data-resa]", "resa"); dlg("[data-dep]", "modif"); g.locator("a[href^='#bon/']").first.click(); voir("bon"); aller("equipe", "equipe"); dlg("[data-acces]", "acces", 3); dlg("[data-veh]", "veh"); dlg("[data-pers]", "pers")
        else:
            dlg("[data-act=dossier]", "dossier"); aller("dossiers", "dossiers"); g.locator("[data-va^='dossier/']").first.click(); voir("dossier"); dlg("[data-paie]", "paie"); dlg("[data-serv$='-1']", "achat"); dlg("[data-dos]", "modif"); g.locator("a[href^='#devis/']").click(); voir("devis"); aller("dossiers", "d2"); g.locator("[data-filtre=devis]").click(); voir("filtre"); g.locator("[data-va^='dossier/']").first.click(); voir("devis-dossier"); aller("equipe", "equipe")
        aller("argent", "argent"); dlg("[data-act=reglages]", "reglages"); g.locator("[data-act=compta]").click(); voir("compta"); g.locator("[data-act=delier]").click(); g.wait_for_timeout(150); dlg("[data-act=lier]", "lier"); g.close()
    g = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1.5); g.on("pageerror", lambda e: pb.append("mission " + str(e))); g.goto(f"http://127.0.0.1:8123/voyages/mission?demo&l={L}"); g.wait_for_selector("[data-fini]")
    if DOS: g.screenshot(path=f"{DOS}/mission.png", full_page=True)
    g.locator("[data-enc]").first.click(); g.wait_for_timeout(200); g.locator("[data-absent]").nth(1).click(); g.wait_for_timeout(200); g.locator("[data-fini]").first.click(); g.wait_for_timeout(200)
    if g.evaluate("document.documentElement.scrollWidth>innerWidth"): pb.append("mission déborde")
    if DOS: g.screenshot(path=f"{DOS}/mission2.png", full_page=True)
print("PROBLÈMES", pb); print("\n".join(sorted(manq)) if L != "fr" else "")
