#!/usr/bin/env python3
"""Aperçu WhatsApp / Facebook de la page Notre équipe (les 5 côte à côte + logo) -> og/fr-team.jpg.
Lancer puis python3 tools/build.py. Nouvelle image : monter ?v=N dans layout()."""
import os
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={"width": 1200, "height": 630})
    g.goto("file://" + H + "/page.html"); g.wait_for_timeout(500)
    g.screenshot(path=os.path.join(H, "../../../og/fr-team.jpg"), type="jpeg", quality=88); b.close()
