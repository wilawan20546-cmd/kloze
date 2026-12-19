import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys;sys.path.insert(0,(KT))
from playwright.sync_api import sync_playwright
note=open((KT+'/fx/line.txt'),encoding='utf-8').read()
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900})
    pg.goto(('file://'+KT+'/blank.html'));pg.evaluate("localStorage.clear()")
    pg.goto(('file://'+KR+'/app/index.html'));pg.wait_for_timeout(600)
    pg.fill('#v-dash textarea',note);pg.click('#v-dash button:has-text("แยกข้อมูลแล้วไปสตูดิโอ")');pg.wait_for_timeout(1200)
    print(pg.evaluate("location.hash"))
    print(pg.evaluate("[...document.querySelectorAll('#v-studio textarea,#v-studio [id]')].filter(e=>e.id).slice(0,80).map(e=>e.tagName+'#'+e.id+(e.value?':'+e.value.slice(0,40):''))"))
    print(pg.evaluate("[...document.querySelectorAll('#v-studio h2,#v-studio h3,#v-studio .tabs button, #v-studio [role=tab]')].map(e=>e.innerText.slice(0,30))"))
