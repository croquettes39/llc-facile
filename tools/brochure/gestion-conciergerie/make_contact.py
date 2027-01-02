"""Brochure Gestion Conciergerie au nom d'un contact, avec la page Sundarly (1er janv. 2027, demandée par Sandra). Français.
python3 make_contact.py ludovic|mehdi -> documents/gestion-conciergerie-ludovic-francais.pdf (12 pages)
Reprend make_pdf.py (fonctions, captures) ; change la couverture, ajoute Sundarly, refait les tarifs (Nouveau-Mexique gardé en 2027 sans date de fin, demandé par Sandra) et la dernière page.
Sundarly : aucune commission, gratuit jusqu'au 31 mars 2027 puis abonnement, 12 mois offerts aux clients LLC Facile (voir CLAUDE.md de sundarly-site)."""
import os, re, sys
from playwright.sync_api import sync_playwright
import make_pdf as M
from make_pdf import e, ICI, RAC, T, PRIX30, NOMS, O
A = "file://" + os.path.abspath(ICI + "/../agences-conciergeries")
CONTACTS = {"ludovic": dict(n="Ludovic", ph="ludovic.jpg", wa=[("France et Europe", "+33 6 04 18 50 09", "33604185009"), ("Maroc", "+212 6 38 45 79 88", "212638457988")]),
 "mehdi": dict(n="Mehdi", ph="mehdi.jpg", maroc=True, wa=[("Maroc", "+212 7 19 05 08 31", "212719050831")])}  # maroc : exemples et abonnement Sundarly en dirhams d'abord
t = T["fr"]
# Sundarly n'a pas encore de lien calendrier : ne pas dire que ses dates arrivent toutes seules
t["pages"][3]["f"] = [(a, "Airbnb, Booking, votre site ou un autre calendrier." if a == "Sites à connecter" else b) for a, b in t["pages"][3]["f"]]
eu = lambda x: f'<span style="white-space:nowrap">{x}\u00a0€</span>'
pied = lambda x: f'<div class="pied"><span>{e(x)}</span><span>0</span></div>'
ROSE = "#B8124E"
def sundarly(ma):
    f = [("Inscription gratuite", "Rien à payer pour publier vos logements aujourd'hui."), ("0 € de frais pour le voyageur", "Il paie le prix affiché, sans frais de service."),
         ("Voyageurs vérifiés", "Pièce d'identité et selfie avant toute réservation."), ("Contrat obligatoire", "Le voyageur signe, sinon la réservation est annulée."),
         ("Vous encaissez vous-même", "Le voyageur vous paie directement : votre Stripe, votre PayPal, votre Payoneer ou en espèces. Sundarly n'encaisse rien."), ("Dans votre planning", "Ajoutez vos séjours Sundarly dans Gestion Conciergerie, à côté des autres.")]
    if ma: cmp = [("Airbnb", "930 DH de commission", "4 070 DH", "#0B1A33", "#fff"), ("Sundarly", "0 DH de commission", "5 000 DH", ROSE, "#fff")]
    else: cmp = [("Airbnb", "186 € de commission", "814 €", "#0B1A33", "#fff"), ("Sundarly", "0 € de commission", "1 000 €", ROSE, "#fff")]
    tarifs = [("1 logement", "9,90 €", "99 DH"), ("2 à 5 logements", "19,90 €", "199 DH"), ("6 logements et plus", "39,90 €", "399 DH")]
    return f'''<div class="page"><div style="background:{ROSE};color:#fff;padding:42px 52px 30px"><h2>{e("Sundarly : louez sans commission")}</h2><p style="font-size:17.5px;margin-top:8px">Notre site partenaire de location courte durée. Vos logements y sont visibles, et vous gardez tout le prix du séjour.</p>
<div style="background:#fff;color:{ROSE};border-radius:18px;padding:16px 24px 18px;margin-top:20px"><b style="color:#0E1B2C">{e("Réservé aux clients LLC Facile")}</b><div style="font:700 42px/1.15 'Inter Display',Inter">12 mois offerts</div><p style="color:#0E1B2C;font-weight:600;font-size:16px;margin-top:4px">{e("À partir de votre première annonce en ligne. Une seule fois par client.")}</p></div></div>
<div style="padding:24px 52px 0"><h3 style="font-size:23px">{e("Ce qui vous reste sur un séjour à " + ("5 000 DH" if ma else "1 000 €"))}</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px">{"".join(f'<div style="background:{bg};color:{c};border-radius:16px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center"><div><b style="font-size:18px">{a}</b><div style="font-size:14.5px">{e(b)}</div></div><div style="font:700 36px/1.1 Inter Display,Inter;white-space:nowrap">{e(v)}</div></div>' for a, b, v, bg, c in cmp)}</div><p style="font-size:12.5px;color:#4A5568;margin-top:8px">{e("Airbnb : 15,5 % de frais + TVA de 20 % sur ces frais = 18,6 %. Exemple hors abonnement Sundarly et hors frais de votre moyen de paiement (Stripe, PayPal…).")}</p></div>
<div class="fs" style="padding-top:20px;row-gap:14px">{"".join(f"<div><h3>{e(a)}</h3><p>{e(b)}</p></div>" for a, b in f)}</div>
<div style="padding:22px 52px 0"><h3 style="font-size:20px">{e("Après vos 12 mois offerts : un petit abonnement, jamais de commission")}</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:10px">{"".join(f'<div style="background:#fff;border-radius:14px;padding:12px 16px"><div style="font-size:14.5px;font-weight:600">{e(a)}</div><div style="font:700 27px/1.25 Inter Display,Inter;color:{ROSE}">{e(c if ma else b)}</div><div style="font-size:13.5px;color:#3B4656">{e("par mois au Maroc" if ma else "par mois en Europe")}<br>{e(b + " en Europe" if ma else c + " au Maroc")}</div></div>' for a, b, c in tarifs)}</div><p style="font-size:13.5px;color:#3B4656;margin-top:9px">{e("Rien n'est prélevé sans votre accord.")} <a href="https://www.sundarly.com" style="color:{ROSE};font-weight:700">www.sundarly.com</a></p></div>{pied("Sundarly, partenaire de LLC Facile")}</div>'''
def tarifs(nom):
    o = O["fr"]
    def bloc(et, fond, coul):
        r = ""
        for k, v in PRIX30[et].items():
            hi = k == "ultimate_launch"
            r += f'''<div style="background:{"#E8A33D" if hi else fond};color:{"#0B1A33" if hi else coul};border-radius:16px;padding:12px 18px 16px"><div style="min-height:20px;font-size:12.5px;font-weight:700">{o["rec"] if hi else ""}</div><b style="font-size:19px">{NOMS[k]}</b><div style="font:700 46px/1.1 'Inter Display',Inter;margin-top:3px">{eu(v[3])}</div><b style="font-size:16px">{e(f"{v[4]:,}".replace(",", " "))} DH</b><div style="font-size:14.5px;margin-top:3px">au lieu de <s>{eu(v[0])}</s></div></div>'''
        return f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:10px">{r}</div>'
    d = [("Ultimate", "Votre société américaine, son adresse et son numéro pendant 12 mois, l'ouverture de vos comptes pro."), ("Ultimate Launch", "Tout Ultimate, plus l'application Gestion Conciergerie pendant 1 an et votre site de réservation."), ("Premium", "Tout Ultimate Launch, plus la comptabilité et la déclaration fédérale de la 1re année, faites pour vous.")]
    return f'''<div class="page" style="padding:42px 52px 0"><h2>{e("Vos prix : 30 % de moins")}</h2><p style="font-size:17px;margin-top:8px;color:#3B4656">{e(o["tag"])}. {e("Choisissez l'État de votre société. Les frais d'État sont compris.")}</p>
<h3 style="font-size:23px;margin-top:18px">{e("Nouveau-Mexique")}</h3><p style="color:#3B4656">{e("Le moins cher. Aucune déclaration annuelle auprès de l'État.")}</p>{bloc("nm", "#fff", "#0E1B2C")}
<h3 style="font-size:23px;margin-top:20px">Wyoming</h3><p style="color:#3B4656">{e("Une déclaration annuelle auprès de l'État.")}</p>{bloc("wy", "#0B1A33", "#fff")}
<div style="margin-top:20px">{"".join(f'<div style="display:grid;grid-template-columns:150px 1fr;gap:16px;border-top:1px solid #D9B25A;padding:9px 0"><b>{a}</b><p>{e(b)}</p></div>' for a, b in d)}</div>
<div style="background:{ROSE};color:#fff;border-radius:16px;padding:14px 22px;margin-top:8px"><h3 style="font-size:19px">{e("Avec toutes les formules : Sundarly offert 12 mois")}</h3><p style="font-size:15.5px">{e("Et aucune commission sur vos séjours, ni pendant, ni après.")}</p></div>
<p style="font-weight:600;font-size:15.5px;margin-top:14px">{e(f"Écrivez à {nom} sur WhatsApp : il vous envoie votre lien de paiement au prix réduit.")}</p>
<p style="font-size:12.5px;color:#4A5568;margin-top:8px">{e(o["n"])}</p>{pied("-30 % sur toutes nos offres")}</div>'''
def html(c):
    d = M.html("fr"); tete, corps = d.split("<body>", 1); corps = corps.rsplit("</body>", 1)[0]
    P = ['<div class="page' + x for x in corps.split('<div class="page')[1:]]; assert len(P) == 11
    def rem(s, a, b): assert s.count(a) == 1, (s.count(a), a[:60]); return s.replace(a, b)
    carte = f'<div style="position:absolute;top:34px;right:52px;display:flex;align-items:center;gap:14px"><img src="{A}/{c["ph"]}" style="width:82px;height:82px;border-radius:50%;border:3px solid #E8A33D;object-fit:cover"><div><span style="font-size:14px;color:#C9D2E0">Votre contact</span><div style="font:700 27px/1.1 Inter Display,Inter">{c["n"]}</div><b style="font-size:16px;color:#E8A33D;white-space:nowrap">{c["wa"][0][1]}</b></div></div>'
    P[0] = rem(P[0], '<div style="position:absolute;bottom:0;inset-inline:52px 0;height:470px">', carte + f'<div style="display:inline-block;background:{ROSE};color:#fff;border-radius:14px;padding:11px 20px;margin-top:14px;font-weight:700;font-size:18.5px">{e("Avec Sundarly : 0 % de commission, 12 mois offerts")}</div><div style="position:absolute;bottom:0;inset-inline:52px 0;height:470px">')
    f = P[10]
    f = rem(f, e(t["cadeau"]) + "</p>", e(t["cadeau"]) + f'</p><p style="font-weight:700;margin-top:6px;font-size:15.5px">{e("Sundarly : 0 % de commission, 12 mois offerts.")}</p>')
    px = "".join(f'<div><b style="font-size:15.5px">{n}</b><div style="white-space:nowrap"><span style="font:700 42px/1.1 Inter Display,Inter">{eu(v[3])}</span> <b style="font-size:17px">{e(f"{v[4]:,}".replace(",", " "))} DH</b></div><span style="font-size:14px;font-weight:600">au lieu de <s>{eu(v[0])}</s></span></div>' for n, v in (("Nouveau-Mexique", PRIX30["nm"]["ultimate_launch"]), ("Wyoming", PRIX30["wy"]["ultimate_launch"])))
    f, n = re.subn(r'<div style="display:flex;align-items:baseline;gap:16px.*?</span></div>', lambda m: f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:6px">{px}</div>', f, count=1); assert n == 1
    f = rem(f, e(t["offre"]), e("Ultimate Launch : LLC + site de réservation + application, à -30 %"))
    f = rem(f, e("Votre LLC au Wyoming, frais d'État compris"), e("Votre LLC, frais d'État compris"))
    f = rem(f, e("Votre site de réservation, à la place de la boutique en ligne"), e("Votre site de réservation"))
    f = re.sub(r'<img src="[^"]*tenue\.png"[^>]*>', f'<div style="align-self:center;text-align:center"><img src="{A}/{c["ph"]}" style="width:216px;height:216px;border-radius:50%;border:5px solid #E8A33D;object-fit:cover;display:block;margin:0 auto"><div style="font-size:16px;color:#C9D2E0;margin-top:14px">Votre contact</div><div style="font:700 36px/1.15 Inter Display,Inter">{c["n"]}</div></div>', f, count=1)
    for (_, _, _, v0, n0), (z, v, n) in zip(M.WA, c["wa"]):
        f = re.sub(rf'<a href="https://wa\.me/{n0}"(.*?)WhatsApp, [^<]*(.*?){re.escape(v0)}', lambda m: f'<a href="https://wa.me/{n}"{m[1]}WhatsApp, {z}{m[2]}{v}', f, count=1)
        assert n0 not in f and v0 not in f and v in f
    if len(c["wa"]) == 1:
        f, n = re.subn(rf'<a href="https://wa\.me/{M.WA[1][4]}".*?</a>', "", f, count=1); assert n == 1
        f = rem(f, '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><a', '<div style="display:grid;grid-template-columns:1fr;gap:14px"><a')
    f = f.replace('<div style="display:grid;grid-template-columns:1fr;gap:14px"><a', '<div style="display:grid;grid-template-columns:1fr;gap:14px;margin-top:8px"><a')
    if len(c["wa"]) == 2: f = rem(f, '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><a', '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:8px"><a')
    P = P[:9] + [sundarly(c.get("maroc")), tarifs(c["n"]), f]
    P = [re.sub(r"<span>\d+</span></div></div>\s*$", f"<span>{i}</span></div></div>", p) for i, p in enumerate(P, 1)]
    return tete + "<body>" + "".join(P) + "</body></html>"
if __name__ == "__main__":
    k = sys.argv[1] if len(sys.argv) > 1 else "ludovic"
    with sync_playwright() as p:
        br = p.chromium.launch(); f = f"{ICI}/_c.html"; open(f, "w").write(html(CONTACTS[k]))
        pg = br.new_page(viewport={"width": 794, "height": 1123}); pg.goto("file://" + f); pg.wait_for_timeout(500)
        print(pg.evaluate("""()=>[...document.querySelectorAll('.page')].map(p=>{const f=p.querySelector('.pied');if(!f)return 0;const t=f.getBoundingClientRect().top;return Math.round(t-Math.max(...[...p.querySelectorAll('p,li,h3,a,.chips')].filter(x=>!f.contains(x)).map(x=>x.getBoundingClientRect().bottom)))})"""), pg.evaluate("[...document.images].filter(i=>!i.naturalWidth).length"))
        pg.pdf(path=f"{RAC}/documents/gestion-conciergerie-{k}-francais.pdf", width="794px", height="1123px", print_background=True); os.remove(f)
