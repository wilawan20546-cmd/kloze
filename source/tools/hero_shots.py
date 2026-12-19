import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from playwright.sync_api import sync_playwright
srv=vserve.start(8796);B='http://127.0.0.1:8796'
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1366,'height':760});pg.goto(B+'/');pg.wait_for_timeout(6200)
    pg.screenshot(path=(KOUT+'/landing_shots/I_hero_desktop.png'))
    pg.wait_for_timeout(1500);pg.screenshot(path=(KOUT+'/landing_shots/I_hero_desktop2.png'),clip={'x':100,'y':180,'width':600,'height':220})
    pg2=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2);pg2.goto(B+'/');pg2.wait_for_timeout(6200)
    pg2.screenshot(path=(KOUT+'/landing_shots/I_hero_mobile.png'),full_page=False)
    pg2.evaluate('scrollTo(0,760)');pg2.wait_for_timeout(600);pg2.screenshot(path=(KOUT+'/landing_shots/I_hero_mobile2.png'))
srv.shutdown()
