import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
from t20 import *
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900});pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>{const q=indexedDB.open('proagent.listings',1);q.onupgradeneeded=()=>{const s=q.result.createObjectStore('listings',{keyPath:'id'});s.put({id:'old1',name:'บ้านเก่าของฉัน',deal:'sale',ptype:'บ้านเดี่ยว',price:'4500000',size:'60',bed:'3',bath:'2',updatedAt:1700000000000,photos:[],high:'สวน'})};q.onsuccess=()=>{q.result.close();res()}}})""")
    pg.evaluate("localStorage.setItem('proagent.contact.v1',JSON.stringify({n:'คุณเก่า',p:'089',l:'x',c:''}))")
    pg.goto(APP);pg.wait_for_timeout(900)
    print('hero greets saved profile:', 'คุณเก่า' in pg.inner_text('#v-dash'))
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(600)
    print('v1 listing shown:', 'บ้านเก่าของฉัน' in pg.inner_text('#v-props'))
    pg.click('#v-props .gcard button:has-text("สร้างโบรชัวร์")');pg.wait_for_timeout(1000)
    print('opens in studio:',pg.get_attribute('body','data-view'),pg.input_value('#name'),pg.input_value('#a-name'))
    ver=pg.evaluate("new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>r([q.result.version,[...q.result.objectStoreNames]])})");print('db',ver)
    print('errs',errs)
    b.close()
