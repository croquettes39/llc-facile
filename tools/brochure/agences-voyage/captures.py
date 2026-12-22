"""Écrans : Gestion Voyages en mode « agence de voyage » + site modèle Cap Jasmin (3 langues). Serveur local du site sur 127.0.0.1:8123."""
import os
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__)); H = "http://127.0.0.1:8123"
with sync_playwright() as p:
    b = p.chromium.launch()
    for l in ("fr", "ar", "en"):
        os.makedirs(f"{ICI}/ecrans/{l}", exist_ok=True); g = b.new_page(viewport={"width": 390, "height": 800}, device_scale_factor=2)
        g.goto(f"{H}/voyages/?demo&m=voyage&l={l}"); g.wait_for_selector("#vue > *"); g.add_style_tag(content=".demo-l{display:none!important}")
        def photo(n, y=0): g.wait_for_timeout(250); g.evaluate(f"scrollTo(0,{y})"); g.wait_for_timeout(150); g.screenshot(path=f"{ICI}/ecrans/{l}/{n}.jpg", type="jpeg", quality=86)
        photo("jour"); g.evaluate("location.hash='dossiers'"); photo("dossiers"); ids = g.eval_on_selector_all("[data-va^='dossier/']", "l=>l.map(x=>x.dataset.va.split('/')[1])"); g.evaluate("i=>location.hash='dossier/'+i", ids[1]); photo("dossier"); g.evaluate("i=>location.hash='devis/'+i", ids[-1]); photo("devis", 215); g.evaluate("location.hash='argent'"); photo("argent"); g.close()
        g = b.new_page(viewport={"width": 1180, "height": 720}, device_scale_factor=1.4); g.goto(H + "/modele-voyage/" + ("" if l == "fr" else l + "/"), wait_until="networkidle"); g.add_style_tag(content=".demo,.flot{display:none!important}.hero{padding-top:26px}#phrase{font-size:56px!important}.b-inf>span:first-child{display:none}"); g.evaluate("document.querySelector('[name=d]').dispatchEvent(new Event('change',{bubbles:true}))"); g.wait_for_timeout(500); g.screenshot(path=f"{ICI}/site-{l}.jpg", quality=84, type="jpeg"); g.close()
