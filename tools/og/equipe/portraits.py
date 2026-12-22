#!/usr/bin/env python3
"""Portraits carrés de Sandra et Sarah pour la page Notre équipe -> assets/img/equipe-{sandra,sarah}.webp (lancer depuis la racine)."""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
def fond(n=560):
    a = Image.new("RGB", (n, n), (22, 45, 88)); m = Image.new("L", (n, n), 0)
    ImageDraw.Draw(m).ellipse((n*.1, -n*.15, n*.9, n*.75), fill=255)
    a.paste((72, 112, 156), (0, 0), m.filter(ImageFilter.GaussianBlur(n*.2))); return a
# Sandra : détourée de la photo d'équipe, voisins masqués
g = Image.open("tools/og/equipe/groupe.webp").convert("RGBA").crop((230, 250, 760, 780)).resize((1400, 1400), Image.LANCZOS)
P = [(172,0),(172,150),(140,215),(128,280),(107,350),(92,450),(78,540),(72,592),(0,606),(0,700),(678,700),(640,634),(505,598),(530,560),(554,480),(555,400),(547,300),(545,180),(545,0)]
m = Image.new("L", g.size, 0); ImageDraw.Draw(m).polygon([(x*2, y*2) for x, y in P], fill=255)
g.putalpha(ImageChops.multiply(g.getchannel("A"), m.filter(ImageFilter.GaussianBlur(4))))
c = g.crop((10, 0, 1330, 1320)).resize((560, 560), Image.LANCZOS)
f = fond(); f.paste(c, (0, 0), c); f.save("assets/img/equipe-sandra.webp", quality=90)
s = Image.open("tools/brochure/offres/portrait.png").convert("RGBA"); k = 520 / s.height
s = s.resize((round(s.width*k), 520), Image.LANCZOS); f = fond(); f.paste(s, (round(280 - s.width*.49), 40), s); f.save("assets/img/equipe-sarah.webp", quality=90)
