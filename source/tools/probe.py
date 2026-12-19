import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from ms import ctx_for,seed
from playwright.sync_api import sync_playwright
srv=vserve.start(8850);B='http://127.0.0.1:8850'
with sync_playwright() as p:
    b=p.chromium.launch();c=ctx_for(b,1366,768);pg=c.new_page();seed(pg,B)
    pg.goto(B+'/app/');pg.wait_for_timeout(1500)
    print(pg.evaluate("[...document.querySelectorAll('.vtab')].map(e=>e.dataset.v+':'+e.textContent.trim())"))
    for v in ['props','customers','proposals','studio']:
        if pg.locator(f'.vtab[data-v={v}]').count():
            pg.click(f'.vtab[data-v={v}]');pg.wait_for_timeout(700)
            print(v,pg.evaluate("[...document.querySelectorAll('#v-%s button, #v-%s input, #v-%s .card, #v-%s [data-id]')].slice(0,14).map(e=>e.tagName+'#'+e.id+'.'+(e.className+'').slice(0,28)+' '+(e.textContent||e.placeholder||'').trim().slice(0,22))"%(v,v,v,v)))
    print(pg.evaluate("document.documentElement.scrollHeight+' '+innerHeight"))
    b.close()
