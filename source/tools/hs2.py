import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from playwright.sync_api import sync_playwright
srv=vserve.start(8799)
with sync_playwright() as p:
    b=p.chromium.launch()
    for W,H in [(1920,1000),(1440,800),(1180,720),(1101,720),(1024,700),(768,1000),(430,900),(390,844),(320,700)]:
        pg=b.new_page(viewport={'width':W,'height':H});pg.goto('http://127.0.0.1:8799/');pg.wait_for_timeout(5600)
        pg.screenshot(path=f'{KOUT}/landing_shots/K_{W}.png',full_page=False);pg.close()
srv.shutdown()
