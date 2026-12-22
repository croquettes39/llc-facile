from playwright.sync_api import sync_playwright
H="http://127.0.0.1:8123"; X=".demo,.demo-l,.flot,.barre,.journ{display:none!important}header{position:static!important}"
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":390,"height":844},device_scale_factor=1.8,locale="fr-FR"); g=c.new_page()
    def s(n,**k): g.wait_for_timeout(350); g.screenshot(path=f"img/{n}.jpg",type="jpeg",quality=92,**k)
    def va(u): g.goto(H+u,wait_until="load"); g.add_style_tag(content=X); g.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); g.wait_for_timeout(900)
    va("/modele-excursions/"); s("e-home"); g.locator("#tableau .jours3 button").nth(1).click(); g.evaluate("document.querySelector('#tableau').scrollIntoView()"); s("e-tab")
    va("/modele-excursions/excursions/gorges"); s("e-fiche"); g.locator("#resa [data-k]:not([disabled])").nth(1).click(); g.evaluate("document.querySelector('#resa').scrollIntoView()"); s("e-resa")
    g.locator(".go").click()
    for k,v in (("nom","Claire Martin"),("tel","0600000000"),("mail","a@b.fr"),("lieu","Riad Menthe")):
        if g.locator(f"dialog [name={k}]").count(): g.fill(f"dialog [name={k}]",v)
    g.locator("dialog form .bt").click(); g.locator("dialog .acc input").check(); g.locator("dialog .v").click(); g.wait_for_timeout(200); g.locator("dialog .v").click(); g.wait_for_timeout(900); g.add_style_tag(content="dialog a{display:none!important}"); s("e-ok")
    g.goto(H+"/voyages/?demo&l=fr"); g.wait_for_selector("#vue > *"); g.add_style_tag(content=".demo-l{display:none!important}"); s("a-jour"); print(g.eval_on_selector_all("nav a,nav button","l=>l.map(x=>x.outerHTML.slice(0,120))"))
    g.locator("[data-va^='depart/']").nth(1).click(); s("a-depart"); g.evaluate("scrollTo(0,500)"); s("a-depart2")
    for h in ("departs","equipe","argent"): g.evaluate(f"scrollTo(0,0);location.hash='{h}'"); s("a-"+h)
    g.evaluate("location.hash='equipe'"); g.wait_for_timeout(200); g.evaluate("scrollTo(0,560)"); s("a-equipe2"); g.evaluate("scrollTo(0,9e4)"); s("a-equipe3")
    for l in ("fr","ar","en"): g.goto(H+f"/voyages/mission?demo&l={l}"); g.wait_for_selector("#vue > *"); g.add_style_tag(content=".demo-l{display:none!important}"); s("m-"+l)
