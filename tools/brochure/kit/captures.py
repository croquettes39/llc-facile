"""Images des pages « liens » (3 langues). Serveur local du site sur 127.0.0.1:8123."""
import os
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); H = "http://127.0.0.1:8123"
SITES = {"conciergerie": "/modele-conciergerie/", "tourisme": "/modele-excursions/", "voyage": "/modele-voyage/"}
TEL = {"c-app": "/conciergerie/?demo&l={l}", "c-employe": "/conciergerie/mission?demo&l={l}", "c-contrat": "/conciergerie/contrat?demo&l={l}", "t-app": "/voyages/?demo&l={l}", "t-guide": "/voyages/mission?demo&l={l}", "t-riads": "/modele-excursions/{d}partenaires", "v-app": "/voyages/?demo&m=voyage&l={l}", "v-omra": "/modele-voyage/{d}voyages/omra", "v-billets": "/modele-voyage/{d}billets"}
CSS = ".demo,.demo-l,.flot,.barre,.journ{display:none!important}"
with sync_playwright() as p:
    b = p.chromium.launch()
    for l in ("fr", "ar", "en"):
        d = "" if l == "fr" else l + "/"; os.makedirs(f"{ICI}/img/{l}", exist_ok=True)
        g = b.new_page(viewport={"width": 1240, "height": 620}, device_scale_factor=1.25)
        for k, u in SITES.items(): g.goto(H + u + d, wait_until="networkidle"); g.add_style_tag(content=CSS + ".hero{padding-top:28px}.mot h1{font-size:64px!important}.duo img{height:230px!important}.duo img+img{height:190px!important}#phrase{font-size:54px!important}.hero>img{height:520px!important}"); g.wait_for_timeout(500); g.screenshot(path=f"{ICI}/img/{l}/site-{k}.jpg", type="jpeg", quality=82)
        g.close(); g = b.new_page(viewport={"width": 390, "height": 560}, device_scale_factor=1.5)
        for k, u in TEL.items(): g.goto(H + u.format(l=l, d=d), wait_until="load"); g.wait_for_timeout(1300); g.add_style_tag(content=CSS); g.wait_for_timeout(200); g.screenshot(path=f"{ICI}/img/{l}/{k}.jpg", type="jpeg", quality=82)
        g.close()
