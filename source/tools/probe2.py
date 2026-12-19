import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys
sys.path.insert(0,(KT))
import vserve
from ms import ctx_for,seed
from playwright.sync_api import sync_playwright
srv=vserve.start(8851);B='http://127.0.0.1:8851'
with sync_playwright() as p:
    b=p.chromium.launch();c=ctx_for(b,1366,768);pg=c.new_page();seed(pg,B)
    pg.goto(B+'/app/');pg.wait_for_timeout(1200)
    pg.click('.vtab[data-v=props]');pg.wait_for_timeout(600)
    before=pg.evaluate("document.body.children.length")
    pg.click('#v-props button:has-text("รายละเอียด") >> nth=0');pg.wait_for_timeout(700)
    print('detail',pg.evaluate("[...document.querySelectorAll('.drawer,.modal,.sheet,dialog,[role=dialog],.overlay,.scrim')].map(e=>e.tagName+'.'+e.className+' vis='+(e.offsetParent!==null)+' '+e.getBoundingClientRect().width)"))
    print(pg.evaluate("[...document.querySelectorAll('[role=dialog] button, .drawer button, .modal button')].slice(0,6).map(e=>e.id+'|'+e.textContent.trim().slice(0,12)+'|'+e.getAttribute('aria-label'))"))
    pg.keyboard.press('Escape');pg.wait_for_timeout(500)
    print('after esc',pg.evaluate("[...document.querySelectorAll('[role=dialog],.drawer,.modal')].map(e=>e.className+' '+(e.offsetParent!==null))"))
    pg.click('.vtab[data-v=customers]');pg.wait_for_timeout(600);pg.click('#v-customers button:has-text("เพิ่มลูกค้า")');pg.wait_for_timeout(700)
    print('addcust',pg.evaluate("[...document.querySelectorAll('[role=dialog],.drawer,.modal,.sheet')].map(e=>e.className+' '+(e.offsetParent!==null)+' '+e.getBoundingClientRect().width)"))
    print(pg.evaluate("[...document.querySelectorAll('[role=dialog] button,.drawer button,.modal button')].slice(0,8).map(e=>e.id+'|'+e.textContent.trim().slice(0,12)+'|'+e.getAttribute('aria-label'))"))
    b.close()
