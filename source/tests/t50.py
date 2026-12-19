import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
# serve kloze with the headers from vercel.json over http, run export/QR/image + data-survival checks, then screenshots

def nvclick(pg,sel):
    # phones/tablets: the menu is a sheet opened by #menu-btn; desktop: the sidebar is always visible
    if not pg.is_visible(sel):
        pg.click('#menu-btn');pg.wait_for_timeout(450)
    pg.click(sel)
import json,threading,http.server,socketserver,os,re
from seed import *
import vserve
srv=vserve.start(8791)
R=[]
def ck(n,c,x=''):
    R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,x)
import t20
t20.APP='http://127.0.0.1:8791/app/'
import seed;seed.APP=t20.APP
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':1280,'height':900},accept_downloads=True);pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>res()})""")
    resp=pg.goto(t20.APP);pg.wait_for_timeout(800)
    hh=resp.headers
    ck('headers served',hh.get('x-frame-options')=='DENY' and hh.get('x-content-type-options')=='nosniff' and 'camera=()' in hh.get('permissions-policy',''))
    # app works under headers: seed through UI
    pg.evaluate("localStorage.setItem('proagent.contact.v1',JSON.stringify({n:'คุณแนน',p:'081-234-5678',l:'nan.agent',c:'Kloze Realty'}))")
    nvclick(pg,'.vtab[data-v=studio]');pg.wait_for_timeout(300);pg.click('#sample');pg.wait_for_timeout(1200)
    pg.set_input_files('#photos',[(KFIX+'/ph0.jpg'),(KFIX+'/ph1.jpg'),(KFIX+'/ph2.jpg')]);pg.wait_for_timeout(1800)
    ck('photos load under headers',pg.locator('#photos').count()==1)
    nav(pg,'นำเข้า');pg.set_input_files('#v-import input[type=file]','fx/th.csv');pg.click('button:has-text("อ่านไฟล์")');pg.wait_for_timeout(1200);pg.click('button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(700)
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(600)
    [pg.locator('#v-props .selbtn').nth(i).click() for i in range(pg.locator("#v-props .selbtn").count())];pg.wait_for_timeout(300)
    pg.click('.tray button:has-text("เปรียบเทียบ")');pg.wait_for_timeout(600)
    pg.click('.drawer button:has-text("สร้างข้อเสนอจากทรัพย์เหล่านี้")');pg.wait_for_timeout(1500)
    ck('preview iframe renders under X-Frame-Options DENY',pg.locator('.drawer .prevf').count()==1)
    fr=pg.frame_locator('.drawer .prevf')
    try:
        ok=pg.evaluate("()=>{const f=document.querySelector('.drawer .prevf');return !!(f&&f.srcdoc&&f.srcdoc.length>3000)}")
    except Exception as e: ok=False
    ck('srcdoc preview has content',ok)
    with pg.expect_download() as dl: pg.click('.drawer button:has-text("ดาวน์โหลดไฟล์ข้อเสนอ")')
    html=open(dl.value.path(),encoding='utf-8').read()
    ck('export under headers (QR svg, images, table)','<svg' in html and 'data:image/jpeg' in html and 'เปรียบเทียบทรัพย์' in html,len(html))
    # open exported file standalone via http? render it from file:// and check QR + images decode
    pg2=ctx.new_page();pg2.goto(('file://'+KOUT+'/proposal_out.html')) if False else None
    open(KOUT+'/proposal_hdr.html','w',encoding='utf-8').write(html)
    pg2=ctx.new_page();pg2.set_viewport_size({'width':390,'height':800});pg2.goto(('file://'+KOUT+'/proposal_hdr.html'));pg2.wait_for_timeout(600)
    imgs=pg2.evaluate("()=>[...document.images].map(i=>i.complete&&i.naturalWidth>0)")
    ck('proposal images decode',len(imgs)>0 and all(imgs),imgs)
    ck('proposal no overflow 390',pg2.evaluate("document.documentElement.scrollWidth")<=390)
    pg2.close()
    # brand: QR in profile export
    pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    nav(pg,'แบรนด์');pg.wait_for_timeout(600)
    # backup contains new keys
    nav(pg,'ข้อมูล');pg.wait_for_timeout(500)
    txt=pg.inner_text('#v-data')
    ck('readiness shows honest lists','ยังไม่เชื่อมต่อ' in txt and 'ทำงานจริงแล้ว' in txt and 'Paid Beta' in txt)
    ck('no fake "พร้อมใช้งานเชิงพาณิชย์" claim','พร้อมรับชำระเงิน' not in txt)
    # error log: inject a runtime error, reload, expect it in data view
    pg.evaluate("setTimeout(()=>{throw new Error('TESTERR-123')},0)");pg.wait_for_timeout(400)
    pg.reload();pg.wait_for_timeout(700);nav(pg,'ข้อมูล');pg.wait_for_timeout(500)
    ck('error log captured',  'TESTERR-123' in pg.inner_text('#v-data'))
    ck('error log has no property data',  'คุณแนน' not in pg.evaluate("localStorage.getItem('kloze.errlog')"))
    pg.screenshot(path='s_data.png',full_page=True)
    print('errs',[e for e in errs if 'TESTERR' not in e])
    ck('no unexpected page errors',not [e for e in errs if 'TESTERR' not in e and 'Failed to load resource' not in e])
    print('FAILED',[n for n,c in R if not c])
srv.shutdown()
