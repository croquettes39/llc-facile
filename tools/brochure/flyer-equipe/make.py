#!/usr/bin/env python3
"""Flyer « On est là pour vous » (toute l'équipe) : JPG 1080×1350 et PDF A4, en 3 langues -> admin/documents/."""
import os
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(H, "../../../admin/documents/")
with sync_playwright() as p:
    b = p.chromium.launch(args=["--allow-file-access-from-files"])
    for l, n in (("fr", "Francais"), ("ar", "Darija"), ("en", "Anglais")):
        g = b.new_page(viewport={"width": 1080, "height": 1350}); g.goto(f"file://{H}/page.html?l={l}"); g.wait_for_timeout(700)
        g.screenshot(path=f"{O}Flyer-Equipe-{n}.jpg", type="jpeg", quality=92)
        g = b.new_page(viewport={"width": 1080, "height": 1527}); g.goto(f"file://{H}/page.html?l={l}&f=a4"); g.wait_for_timeout(700)
        g.screenshot(path=f"/tmp/flyer-a4-{l}.jpg", type="jpeg", quality=80)
        g.add_style_tag(content="@page{margin:0}html{-webkit-print-color-adjust:exact}")
        g.pdf(path=f"{O}Flyer-Equipe-{n}-A4.pdf", width="210mm", height="297mm", scale=.7345, print_background=True, page_ranges="1")
    b.close()
