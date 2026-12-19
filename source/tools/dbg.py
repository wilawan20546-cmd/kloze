import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,time
sys.path.insert(0,(KT))
import vserve
from ms import ctx_for
from playwright.sync_api import sync_playwright
srv=vserve.start(8812);B='http://127.0.0.1:8812'
with sync_playwright() as p:
    b=p.chromium.launch()
    c=ctx_for(b,1440,900);pg=c.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text))
    pg.route('**/site/city.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body='throw new Error("boom")'))
    pg.route('**/site/mascot.js',lambda r:r.abort())
    pg.goto(B+'/login/');pg.wait_for_timeout(800)
    pg.click('#lc-switch');pg.wait_for_timeout(600)
    print('D3',pg.url,pg.evaluate("document.getElementById('auth-form').dataset.mode"),errs)
    c.close()
    c,pg=newpage=None,None
    c=ctx_for(b,1440,900);pg=c.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'/register/?next=/app/');pg.wait_for_timeout(1500)
    pg.click('#lc-switch');pg.wait_for_timeout(600)
    print('F15',pg.url,pg.evaluate("document.getElementById('auth-form').dataset.mode"),pg.evaluate("document.getElementById('lc-switch').outerHTML"),errs)
    pg.goto(B+'/login/?next=//evil.example.com');pg.wait_for_timeout(800);print('G4 url',pg.url,pg.title())
    c.close()
    b.close()
