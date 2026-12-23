from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={"width":1080,"height":1920})
    for k,n in (("b","Live-TikTok-99-centimes"),("a","Live-TikTok-Vivre-au-Maroc")):
        g.goto(f"file:///home/claude/live/p.html?{k}"); g.wait_for_timeout(500)
        print(g.evaluate("[document.querySelector('h1').getBoundingClientRect().bottom,document.querySelector('.c').getBoundingClientRect().left,document.querySelector('h1').scrollWidth]"))
        g.screenshot(path=n+".jpg",type="jpeg",quality=92)
c=Image.new("RGB",(1090,960))
for i,n in enumerate(("Live-TikTok-99-centimes","Live-TikTok-Vivre-au-Maroc")): c.paste(Image.open(n+".jpg").resize((540,960)),(i*550,0))
c.save("s.jpg")
