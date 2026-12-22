"""Captures de la démo de Gestion Conciergerie (3 langues) pour la brochure et le site.
Lancer d'abord un petit serveur local à la racine du dépôt (les adresses sans .html doivent marcher), puis : python3 captures.py http://127.0.0.1:8123"""
import os, sys
from playwright.sync_api import sync_playwright
B = sys.argv[1] + "/conciergerie/"
ICI = os.path.dirname(os.path.abspath(__file__))
REP = {"fr": "Hamid", "ar": "Hamid", "en": "Hamid"}
TXT = {"fr": "La douche est cassée, il y a une fuite", "ar": "الدوش مهرس وكاينة تسربة ديال الما", "en": "The shower is broken and there is a leak"}
CACHE = "*{caret-color:transparent!important}:focus,:focus-visible,:focus-within{outline:none!important}dialog{outline:none!important}"
with sync_playwright() as p:
    for l in ("fr", "ar", "en"):
        ui = "en-GB" if l == "en" else "fr-FR"
        br = p.chromium.launch(args=["--lang=" + ui], env={**os.environ, "LANGUAGE": ui.replace("-", "_")})
        d = f"{ICI}/ecrans/{l}"; os.makedirs(d, exist_ok=True)
        cx = br.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, timezone_id="Africa/Casablanca", locale=ui); pg = cx.new_page()
        def shot(n): pg.evaluate("document.activeElement?.blur()"); pg.wait_for_timeout(200); pg.add_style_tag(content=CACHE); pg.wait_for_timeout(60); pg.screenshot(path=f"{d}/{n}.jpg", type="jpeg", quality=88)
        def haut(sel): pg.evaluate("s=>{const e=document.querySelector(s);scrollTo(0,e.getBoundingClientRect().top+scrollY-14)}", sel)
        def va(v): pg.evaluate("v=>{const q=document.querySelector('#dlg');q.open&&q.close();location.hash=v}", v); pg.wait_for_timeout(200); pg.evaluate("scrollTo(0,0)"); pg.evaluate("v=>{if(v!=='jour')document.querySelector('#vue .petit')?.remove()}", v)
        def clic(s, i=0): pg.locator(s).nth(i).evaluate("x=>x.click()"); pg.wait_for_timeout(250)
        pg.goto(B + "?demo&l=" + l); pg.wait_for_selector("#vue .carte"); pg.wait_for_timeout(400)
        pg.evaluate("document.querySelector('#vue .carte.info').remove()"); shot("jour")
        clic("#vue [data-sphotos]"); shot("souci-photo"); pg.evaluate("document.querySelector('#dlg').close()")
        clic("#vue [data-srep]"); pg.select_option("#dlg select[name=personne_id]", label=REP[l]); pg.fill("#dlg input[type=time]", "15:00"); shot("reparateur"); pg.evaluate("document.querySelector('#dlg').close()")
        haut("#vue .tache"); shot("missions")
        clic("#vue [data-photos]", 1); shot("photos"); pg.evaluate("document.querySelector('#dlg').close()")
        clic("#vue [data-act=tache]"); shot("ajout-mission")
        for v in ("planning", "biens", "sites", "equipe", "argent", "direct"): va(v); shot(v)
        va("biens"); clic("#vue [data-regles]"); shot("regles"); va("biens"); clic("#vue [data-cal]"); shot("connecter")
        va("planning"); clic("#vue [data-resa]", 1); shot("reservation")
        va("direct"); clic("#vue [data-contrat]", 1); clic("#dlg .gold"); shot("contrat-envoi")
        va("argent"); haut("#vue .carte:nth-of-type(2)"); shot("argent-2")
        pg.goto(B + "mission?demo&l=" + l); pg.wait_for_timeout(700); shot("employe")
        pg.locator("button.rouge").first.click(); pg.wait_for_timeout(200)
        pg.locator("dialog textarea, dialog input[type=text], textarea").first.fill(TXT[l]); shot("signaler")
        pg.goto(B + "contrat?demo&l=" + l); pg.wait_for_timeout(900); shot("contrat"); cx.close()
        cx = br.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1.5, timezone_id="Africa/Casablanca"); pg = cx.new_page()
        pg.goto(B + "?demo&l=" + l); pg.wait_for_selector("#vue .carte"); pg.wait_for_timeout(400); pg.evaluate("document.querySelector('#vue .carte.info').remove()"); shot("pc"); br.close()
