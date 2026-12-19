import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from ms import ctx_for
from playwright.sync_api import sync_playwright
srv=vserve.start(8795);B='http://127.0.0.1:8795'
with sync_playwright() as p:
    b=p.chromium.launch()
    c=ctx_for(b,1440,900);pg=c.new_page()
    pg.goto(B+'/login/?mascot=demo')
    for i,t in enumerate([700,700,700,700,700]):
        pg.wait_for_timeout(t);pg.screenshot(path=f'{KOUT}/shots_lc/f{i}.png')
    pg.click('#f-pw');pg.click('#lc-eye');pg.wait_for_timeout(700)
    box=pg.eval_on_selector('#lc-bird','e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
    pg.screenshot(path=(KOUT+'/shots_lc/f_cover.png'),clip={'x':box[0]-40,'y':box[1]-30,'width':box[2]+80,'height':box[3]+50})
    pg.evaluate("KlozeMascot.demo('joy')");pg.wait_for_timeout(600)
    pg.screenshot(path=(KOUT+'/shots_lc/f_joy.png'),clip={'x':box[0]-80,'y':box[1]-140,'width':box[2]+160,'height':box[3]+170})
    b.close()
