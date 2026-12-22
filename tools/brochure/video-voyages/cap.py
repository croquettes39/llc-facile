from playwright.sync_api import sync_playwright
H="http://127.0.0.1:8123"; X=".demo,.demo-l,.flot,.barre{display:none!important}header{position:static!important}"
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":390,"height":844},device_scale_factor=1.8,locale="fr-FR"); g=c.new_page()
    def s(n,**k): g.wait_for_timeout(350); g.screenshot(path=f"img/{n}.jpg",type="jpeg",quality=92,**k)
    def va(u): g.goto(H+u,wait_until="load"); g.add_style_tag(content=X); g.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); g.wait_for_timeout(900)
    va("/modele-voyage/"); g.add_style_tag(content=".hero>p{display:none}.b-vue{height:170px!important}.billet{margin-top:14px!important}.hero{padding-top:22px!important}")
    ms=g.eval_on_selector_all("[name=m] option","l=>l.map(o=>o.value)"); print(ms)
    for i,(d,m) in enumerate((("amalfi",None),("lisbonne",None),("tunis",None),("tunis",ms[3]))):
        g.select_option("[name=d]",d); 
        if m: g.select_option("[name=m]",m)
        s(f"s{i}")
    [ (g.evaluate(f"scrollTo(0,{k*600})"),g.wait_for_timeout(200)) for k in range(9)]; g.evaluate("scrollTo(0,0)")
    y=g.evaluate("document.querySelector('#offres').getBoundingClientRect().top+scrollY"); s("liste",full_page=True,clip={"x":0,"y":y,"width":390,"height":2300})
    va("/modele-voyage/voyages/omra"); s("p-omra"); va("/modele-voyage/billets"); g.fill("[name=a]","Istanbul"); g.fill("[name=al]","2027-03-04"); g.fill("[name=re]","2027-03-11"); g.evaluate("document.activeElement.blur()"); s("p-billets")
    for l in ("fr","ar","en"):
        g.goto(H+f"/voyages/?demo&m=voyage&l={l}"); g.wait_for_selector("#vue > *"); g.add_style_tag(content=".demo-l{display:none!important}"); s("j-"+l)
        if l=="fr":
            g.evaluate("location.hash='dossiers'"); s("dossiers"); ids=g.eval_on_selector_all("[data-va^='dossier/']","l=>l.map(x=>x.dataset.va.split('/')[1])")
            g.evaluate("i=>location.hash='dossier/'+i",ids[1]); s("dossier"); g.evaluate("scrollTo(0,9e4)"); s("papiers"); g.evaluate("scrollTo(0,0)")
            g.evaluate("i=>location.hash='devis/'+i",ids[-1]); g.wait_for_timeout(300); g.evaluate("scrollTo(0,215)"); s("devis"); g.evaluate("scrollTo(0,0);location.hash='argent'"); s("argent")
