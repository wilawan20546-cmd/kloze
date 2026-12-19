import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
from t20 import *
import sys
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900});pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>res()})""")
    pg.goto(APP);pg.wait_for_timeout(900)
    print('tabs',pg.eval_on_selector_all('.vtab','e=>e.map(x=>x.textContent)'),'view',pg.get_attribute('body','data-view'))
    pg.screenshot(path='d_empty.png')
    print(errs)
    b.close()
