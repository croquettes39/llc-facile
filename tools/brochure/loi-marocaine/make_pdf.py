"""Brochure « Ma compta » -> documents/llc-et-loi-marocaine.pdf (2 pages A4). Lancer depuis la racine du dépôt."""
import os
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ICI, "..", "..", "..", "documents", "llc-et-loi-marocaine.pdf")
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.goto("file://" + os.path.join(ICI, "loi-marocaine.html"))
    pg.wait_for_timeout(600)
    pg.pdf(path=OUT, format="A4", print_background=True, margin={"top": "0", "right": "0", "bottom": "0", "left": "0"})
    b.close()
print("ok", os.path.normpath(OUT))
