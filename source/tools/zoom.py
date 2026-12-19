import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from ms import ctx_for
from playwright.sync_api import sync_playwright
srv=vserve.start(8792);B='http://127.0.0.1:8792'
with sync_playwright() as p:
    b=p.chromium.launch()
    c=ctx_for(b,1440,900,scale=2);pg=c.new_page()
    pg.goto(B+'/login/');pg.wait_for_timeout(3500)
    pg.screenshot(path=(KOUT+'/shots_lc/z1.png'),clip={'x':0,'y':380,'width':520,'height':420})
    pg.screenshot(path=(KOUT+'/shots_lc/z2.png'),clip={'x':960,'y':380,'width':480,'height':380})
    pg.screenshot(path=(KOUT+'/shots_lc/z3.png'),clip={'x':560,'y':0,'width':420,'height':200})
    b.close()
