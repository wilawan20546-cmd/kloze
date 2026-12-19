import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from ms import ctx_for
from playwright.sync_api import sync_playwright
srv=vserve.start(8794);B='http://127.0.0.1:8794'
with sync_playwright() as p:
    b=p.chromium.launch()
    c=ctx_for(b,1440,900,scale=3);pg=c.new_page()
    pg.goto(B+'/login/?mascot=demo');pg.wait_for_timeout(4200)
    box=pg.eval_on_selector('#lc-bird','e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
    clip={'x':box[0]-30,'y':box[1]-34,'width':box[2]+60,'height':box[3]+60}
    def shot(n,wait=500):
        pg.wait_for_timeout(wait);pg.screenshot(path=f'{KOUT}/shots_lc/b_{n}.png',clip=clip)
    shot('idle')
    pg.click('#f-email');pg.keyboard.type('hello@kloze.app');shot('look',300)
    pg.click('#f-pw');pg.keyboard.type('secret123');shot('away',800)
    pg.click('#lc-eye');shot('cover',700)
    pg.click('#lc-eye');pg.click('body',position={'x':50,'y':400});shot('idle2',700)
    pg.evaluate("KlozeMascot.demo('flinch')");shot('flinch',180)
    pg.wait_for_timeout(1500)
    pg.evaluate("KlozeMascot.demo('joy')");shot('joy',700)
    print(pg.evaluate("JSON.stringify(KlozeMascot.state())"))
    b.close()
