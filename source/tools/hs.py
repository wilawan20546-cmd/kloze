import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from playwright.sync_api import sync_playwright
srv=vserve.start(8798)
sz=[(1366,640),(1440,800),(1920,1000),(1024,700),(768,1000),(430,900),(390,844),(320,700)]
with sync_playwright() as p:
    b=p.chromium.launch()
    for W,H in sz:
        pg=b.new_page(viewport={'width':W,'height':H});pg.goto('http://127.0.0.1:8798/');pg.wait_for_timeout(5600)
        pg.screenshot(path=f'{KOUT}/landing_shots/J_{W}.png',full_page=(W<=768))
        pg.close()
srv.shutdown()
