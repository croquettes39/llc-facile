import sys
from playwright.sync_api import sync_playwright
T=[float(x) for x in sys.argv[1:]]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1080,"height":1920}); pg.on("pageerror",lambda e:print("ERR",e)); pg.goto("file:///home/claude/video/page.html"); pg.evaluate("window.pret")
    for t in T: pg.evaluate(f"render({t})"); pg.wait_for_timeout(60); pg.screenshot(path=f"/tmp/s/v{t:05.2f}.jpg",type="jpeg",quality=88)
