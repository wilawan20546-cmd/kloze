import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
from t20 import *
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900})
    pg,errs=setup(ctx)
    # seed a v1 database exactly as the old app wrote it
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{indexedDB.deleteDatabase('proagent.listings').onsuccess=()=>{
      const r=indexedDB.open('proagent.listings',1);r.onupgradeneeded=()=>r.result.createObjectStore('listings',{keyPath:'id'});
      r.onsuccess=()=>{const t=r.result.transaction('listings','readwrite');t.objectStore('listings').put({id:'old1',updatedAt:1700000000000,deal:'sale',ptype:'คอนโด',name:'เก่า คอนโด เทส',price:'2,500,000',size:'30',unit:'ตร.ม.',bed:'1',bath:'1',floor:'',hall:'',kitchen:'',high:'ใกล้ BTS',photos:[],value:'',rent:'',rate:'3.5',promoYears:'',rate2:'',years:'30',down:'0',showYield:false,showPay:true,badge:0,caption:''});t.oncomplete=()=>{r.result.close();res()}}}})""")
    pg.goto(APP);pg.wait_for_timeout(900)
    print('count btn:',pg.inner_text('#open-lists'))
    print('nav:',pg.eval_on_selector_all('.vtab','e=>e.map(x=>x.textContent)'))
    nav(pg,'ทรัพย์ของฉัน')
    print('props:',pg.inner_text('#v-props')[:300].replace('\n',' | '))
    print('errs',errs)
    b.close()
