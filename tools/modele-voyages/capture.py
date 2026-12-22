"""Captures du site modèle « excursions » pour les brochures agences touristiques (serveur local sur 8123)."""
import os
from playwright.sync_api import sync_playwright
D = os.path.abspath(os.path.dirname(__file__) + "/../brochure/agences-tourisme")
with sync_playwright() as p:
    b = p.chromium.launch()
    for l in ("fr", "ar", "en"):
        g = b.new_page(viewport={"width": 1180, "height": 720}, device_scale_factor=1.4); g.goto("http://127.0.0.1:8123/modele-excursions/" + ("" if l == "fr" else l + "/"), wait_until="networkidle")
        g.add_style_tag(content=".demo,.flot,.journ{display:none!important}.hero{padding-top:34px}.mot h1{font-size:66px}.mot p{font-size:17px;margin-top:14px}.duo img{height:250px!important}.duo img+img{height:205px!important}"); g.wait_for_timeout(500); g.screenshot(path=f"{D}/site-{l}.jpg", quality=84, type="jpeg")
