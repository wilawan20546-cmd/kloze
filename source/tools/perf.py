import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from ms import ctx_for
from playwright.sync_api import sync_playwright
srv=vserve.start(8813);B='http://127.0.0.1:8813'
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in [(1440,900),(1920,1080),(390,844)]:
        c=ctx_for(b,w,h);pg=c.new_page();pg.goto(B+'/login/');pg.wait_for_timeout(6000)
        s=pg.evaluate('KlozeCity.stats()');print(w,h,s)
        c.close()
    b.close()
