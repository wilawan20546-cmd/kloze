import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
from t20 import *
import json,time
def fresh(b,w=1280,h=900,reduced=False):
    ctx=b.new_context(viewport={'width':w,'height':h},accept_downloads=True,reduced_motion='reduce' if reduced else 'no-preference');pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>res()})""")
    pg.goto(APP);pg.wait_for_timeout(500);return ctx,pg,errs
R=[]
def ck(n,c):
    R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n)
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx,pg,errs=fresh(b)
    ck('landing=dash',pg.get_attribute('body','data-view')=='dash')
    ck('hero shows empty state honestly',pg.locator('#v-dash').inner_text().count('0')>0)
    # dashboard paste -> studio
    pg.fill('#v-dash textarea',"ขายคอนโด ลุมพินี เพลส อ่อนนุช 2.5 ล้าน 35 ตร.ม. 1 นอน 1 น้ำ ใกล้ BTS");pg.click('#v-dash button:has-text("แยกข้อมูลแล้วไปสตูดิโอ")');pg.wait_for_timeout(900)
    ck('paste routes to studio',pg.get_attribute('body','data-view')=='studio')
    ck('studio parsed price',pg.input_value('#price').replace(',','') in ('2500000','2.5'))
    ck('studio name parsed','ลุมพินี' in pg.input_value('#name'))
    pg.wait_for_timeout(1500)
    # photos + drag reorder
    pg.set_input_files('#photos',[(KFIX+'/ph0.jpg'),(KFIX+'/ph1.jpg'),(KFIX+'/ph2.jpg')]);pg.wait_for_timeout(1800)
    S=pg.locator('[data-slots]:visible .slot[draggable=true]');n=S.count();print('slots',n);ck('draggable photo slots',n>=3)
    H="[...document.querySelectorAll('[data-slots]')].find(b=>b.offsetParent).querySelectorAll('canvas')[0].toDataURL().length+':'+[...document.querySelectorAll('[data-slots]')].find(b=>b.offsetParent).querySelectorAll('canvas')[0].toDataURL().slice(-60)"
    first=pg.evaluate(H)
    S.nth(0).drag_to(S.nth(2));pg.wait_for_timeout(900)
    after=pg.evaluate(H)
    ck('drag reorder changed order',first!=after)
    # properties
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(600)
    ck('props card appears',pg.locator('#v-props .gcard').count()==1)
    ck('card has photo carousel',pg.locator('#v-props .gcard .car').count()==1)
    pg.click('#v-props .favbtn');pg.wait_for_timeout(500)
    ck('favorite pressed',pg.get_attribute('#v-props .favbtn','aria-pressed')=='true')
    t0=pg.evaluate("new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>{const g=q.result.transaction('listings').objectStore('listings').getAll();g.onsuccess=()=>r(g.result.map(x=>[x.fav,x.updatedAt]))}})")
    ck('favorite persisted in IndexedDB',t0[0][0]==True)
    pg.click('#v-props .chipbtn:has-text("โปรด")');pg.wait_for_timeout(600)
    print('count',pg.locator('#v-props .gcard').count(),pg.locator('#v-props').inner_text()[:300],pg.get_attribute('#v-props .chipbtn','aria-pressed'))
    b.close()
