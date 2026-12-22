#!/usr/bin/env python3
"""Flyer « On est là pour vous » (toute l'équipe) : JPG 1080×1350 et PDF A4, en 3 langues -> admin/documents/."""
import os
from PIL import Image
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(H, "../../../admin/documents/")
with sync_playwright() as p:
    b = p.chromium.launch(args=["--allow-file-access-from-files"])
    for l, n in (("fr", "Francais"), ("ar", "Darija"), ("en", "Anglais")):
        g = b.new_page(viewport={"width": 1080, "height": 1350}); g.goto(f"file://{H}/page.html?l={l}"); g.wait_for_timeout(700)
        g.screenshot(path=f"{O}Flyer-Equipe-{n}.jpg", type="jpeg", quality=92)
        # A4 : image 300 dpi dans un PDF (l'impression directe de la page se cadrait mal)
        c = b.new_context(viewport={"width": 1080, "height": 1527}, device_scale_factor=2.3); g = c.new_page()
        g.goto(f"file://{H}/page.html?l={l}&f=a4"); g.wait_for_timeout(700); t = f"/tmp/flyer-a4-{l}.png"; g.screenshot(path=t)
        Image.open(t).convert("RGB").resize((2480, 3508), Image.LANCZOS).save(f"{O}Flyer-Equipe-{n}-A4.pdf", resolution=300, quality=92)
    b.close()
