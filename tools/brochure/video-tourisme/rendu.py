import sys,subprocess,os
from playwright.sync_api import sync_playwright
n=int(sys.argv[1]);a,b=int(sys.argv[2]),int(sys.argv[3])
ff=subprocess.Popen(f"ffmpeg -y -v error -f image2pipe -framerate 30 -c:v mjpeg -i - -vf format=yuv420p -c:v libx264 -crf 18 -preset veryfast -g 30 -bf 0 -color_range tv t{n}.mp4",shell=True,stdin=subprocess.PIPE)
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={"width":1080,"height":1920}); pg.goto("file:///home/claude/video3/page.html?c="+(sys.argv[4] if len(sys.argv)>4 else "")); pg.evaluate("window.pret")
    for f in range(a,b):
        pg.evaluate(f"render({f/30})"); ff.stdin.write(pg.screenshot(type="jpeg",quality=92))
ff.stdin.close(); assert ff.wait()==0; os.rename(f"t{n}.mp4",f"p{n}.mp4"); print(n,"ok",b-a)
