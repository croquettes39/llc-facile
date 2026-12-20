"""Prépare les images du PowerPoint du live Katia (lancer depuis la racine du dépôt).
Puis : node tools/brochure/live-katia/build.js admin/documents/Live-Katia-LLC-Facile.pptx"""
import os
from PIL import Image, ImageDraw
import qrcode
o = '/home/claude/live/img/'; os.makedirs(o, exist_ok=True)
for src, dst in [('assets/img/llcfacile-equipe.webp', 'sarah-pied.png'), ('tools/brochure/offres/portrait.png', 'sarah-portrait.png'),
                 ('assets/img/boutique-apercu.webp', 'boutique.png'), ('assets/img/ma-compta-apercu.webp', 'macompta.png')]:
    Image.open(src).save(o + dst)
for n in ['01', '02', '04', '08', '09', '12']:
    im = Image.open(f'tools/brochure/catalogue/photos/{n}.jpg').convert('RGB'); w, h = im.size; s = min(w, h)
    im.crop(((w-s)//2, (h-s)//2, (w-s)//2+s, (h-s)//2+s)).resize((600, 600)).save(o + f'p{n}.jpg', quality=88)
q = qrcode.QRCode(border=1, box_size=12); q.add_data('https://llcfacile.com/commander?code=KATIA-JWJY'); q.make()
q.make_image(fill_color='#0B1A33', back_color='white').save(o + 'qr.png')
im = Image.open(o + 'sarah-portrait.png').convert('RGBA'); w, h = im.size; s = min(w, h); x0 = (w-s)//2
sq = im.crop((x0, 0, x0+s, s)).resize((800, 800), Image.LANCZOS)
bg = Image.new('RGBA', (800, 800), (244, 242, 238, 255)); bg.alpha_composite(sq)
out = Image.new('RGBA', (880, 880), (0, 0, 0, 0)); ImageDraw.Draw(out).ellipse((0, 0, 879, 879), fill=(212, 166, 58, 255))
m = Image.new('L', (800, 800), 0); ImageDraw.Draw(m).ellipse((0, 0, 799, 799), fill=255); out.paste(bg, (40, 40), m); out.save(o + 'sarah-rond.png')
Image.open(o + 'sarah-pied.png').crop((0, 0, 515, 820)).save(o + 'sarah-buste.png')
# Ludovic (présentateur) : photo ronde avec anneau doré
im = Image.open('assets/img/equipe-ludovic.webp').convert('RGBA').resize((840, 840), Image.LANCZOS)
out = Image.new('RGBA', (900, 900), (0, 0, 0, 0)); ImageDraw.Draw(out).ellipse((0, 0, 899, 899), fill=(212, 166, 58, 255))
m = Image.new('L', (840, 840), 0); ImageDraw.Draw(m).ellipse((0, 0, 839, 839), fill=255); out.paste(im, (30, 30), m); out.save(o + 'ludovic-rond.png')
import shutil; shutil.copy('tools/brochure/live-katia/equipe.jpg', o + 'equipe.jpg')
for f in ['pc.jpg', 'mobile-operations.jpg']: shutil.copy('tools/brochure/ma-compta/' + f, o + f)
# Personnages dans un cadre rond (cache les bords coupés du détourage)
def rond(nom, S=1000):
    p = Image.open(f'tools/brochure/live-katia/personnages-detoures/{nom}.png').convert('RGBA')
    from PIL import ImageFilter  # ouverture morphologique : retire les fins débris du détourage
    a = p.getchannel('A').filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9)); p.putalpha(Image.composite(p.getchannel('A'), a, a.point(lambda v: 255 if v > 0 else 0)))
    h = int(S * 1.2); w = int(p.width * h / p.height); p = p.resize((w, h), Image.LANCZOS)
    bg = Image.new('RGBA', (S, S), (23, 40, 74, 255)); bg.alpha_composite(p, ((S - w) // 2, int(S * 0.04))) if w <= S else bg.paste(p.crop(((w - S) // 2, 0, (w - S) // 2 + S, h)), (0, int(S * 0.04)), p.crop(((w - S) // 2, 0, (w - S) // 2 + S, h)))
    out = Image.new('RGBA', (S + 40, S + 40), (0, 0, 0, 0)); ImageDraw.Draw(out).ellipse((0, 0, S + 39, S + 39), fill=(212, 166, 58, 255))
    m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).ellipse((0, 0, S - 1, S - 1), fill=255); out.paste(bg, (20, 20), m); out.save(o + f'rond-{nom}.png')
for n in ['consultante2', 'femme-bureau', 'ecommerce2', 'chef2', 'artisan2']: rond(n)
# Mehdi (présentateur de la version Mehdi) : même photo ronde avec anneau doré
im = Image.open('assets/img/equipe-mehdi.webp').convert('RGBA').resize((840, 840), Image.LANCZOS)
out = Image.new('RGBA', (900, 900), (0, 0, 0, 0)); ImageDraw.Draw(out).ellipse((0, 0, 899, 899), fill=(212, 166, 58, 255))
m = Image.new('L', (840, 840), 0); ImageDraw.Draw(m).ellipse((0, 0, 839, 839), fill=255); out.paste(im, (30, 30), m); out.save(o + 'mehdi-rond.png')
