"""Écrans de la démo Gestion Voyages (3 langues) -> ecrans/<langue>/*.jpg. Serveur local du site sur 127.0.0.1:8123."""
import os
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
    b = p.chromium.launch()
    for l in ("fr", "ar", "en"):
        os.makedirs(f"{ICI}/ecrans/{l}", exist_ok=True); g = b.new_page(viewport={"width": 390, "height": 800}, device_scale_factor=2)
        def ouvrir(u): g.goto("http://127.0.0.1:8123/voyages/" + u + f"&l={l}"); g.wait_for_selector("#vue > *"); g.add_style_tag(content=".demo-l{display:none!important}"); g.wait_for_timeout(300)
        def photo(n, y=0): g.evaluate(f"scrollTo(0,{y})"); g.wait_for_timeout(150); g.screenshot(path=f"{ICI}/ecrans/{l}/{n}.jpg", type="jpeg", quality=88)
        ouvrir("?demo"); photo("jour"); g.locator("[data-va^='depart/']").nth(1).click(); photo("depart"); g.evaluate("location.hash='departs'"); photo("departs"); g.evaluate("location.hash='argent'"); photo("argent")
        ouvrir("mission?demo"); photo("guide"); g.close()
