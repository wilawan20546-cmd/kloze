import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,time
sys.path.insert(0,(KT))
import vserve
from ms import ctx_for
from playwright.sync_api import sync_playwright
port=int(sys.argv[1]) if len(sys.argv)>1 else 8791
srv=vserve.start(port);B=f'http://127.0.0.1:{port}'
W=int(sys.argv[2]) if len(sys.argv)>2 else 1440
H=int(sys.argv[3]) if len(sys.argv)>3 else 900
path=sys.argv[4] if len(sys.argv)>4 else '/login/'
out=sys.argv[5] if len(sys.argv)>5 else f'{KOUT}/shots_lc/s_{W}.png'
import os;os.makedirs((KOUT+'/shots_lc'),exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader'])
    c=ctx_for(b,W,H);pg=c.new_page()
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(B+path);pg.wait_for_timeout(4200)
    pg.screenshot(path=out)
    print('stats',pg.evaluate('JSON.stringify(window.KlozeCity&&KlozeCity.stats())'));print('errs',errs)
    b.close()
