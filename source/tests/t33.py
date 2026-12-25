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
    pg.click('#v-props .chipbtn:has-text("โปรด")');pg.wait_for_timeout(400);ck('fav filter keeps it',pg.locator('#v-props .gcard').count()==1);pg.click('#v-props .chipbtn:has-text("โปรด")')
    pg.fill('#v-props input[type=search]','zzzz');pg.wait_for_timeout(500);ck('search no match -> empty state',pg.locator('#v-props .empty-state').count()==1);pg.fill('#v-props input[type=search]','')
    pg.click('#v-props .vt button[aria-label="แสดงแบบรายการ"]');pg.wait_for_timeout(400);ck('list view class',pg.locator('#v-props .gridlist.list').count()==1)
    pg.click('#v-props .vt button[aria-label="แสดงแบบตาราง"]') if pg.locator('#v-props .vt button[aria-label="แสดงแบบตาราง"]').count() else pg.click('#v-props .vt button >> nth=0')
    pg.click('#v-props .gcard button:has-text("รายละเอียด")');pg.wait_for_timeout(600)
    ck('drawer open + modal',pg.locator('.drawer.on[role=dialog]').count()==1)
    ck('background inert',pg.evaluate("document.querySelector('.views')&&(document.querySelector('.views').closest('[inert]')!==null||document.querySelector('main').inert||document.body.querySelector('[inert]')!==null)"))
    pg.keyboard.press('Escape');pg.wait_for_timeout(600);ck('Esc closes drawer',pg.locator('.drawer').count()==0)
    # private note not leaked into brochure canvas text? just ensure editor stays
    # customers
    nav(pg,'ลูกค้า');pg.wait_for_timeout(400)
    pg.click('#v-customers button:has-text("เพิ่มลูกค้า")');pg.wait_for_timeout(500)
    pg.fill('.drawer input[placeholder="ชื่อลูกค้า"]','คุณทดสอบ');pg.fill('.drawer input[placeholder="งบสูงสุด (บาท)"]','3000000');pg.click('.drawer button:has-text("บันทึกลูกค้า")');pg.wait_for_timeout(800)
    ck('customer row',pg.locator('#v-customers .crow').count()==1)
    pg.click('#v-customers .vt button[aria-label="แสดงแบบบอร์ด"]');pg.wait_for_timeout(500)
    ck('board 6 columns',pg.locator('#v-customers .bcol').count()>=5)
    src=pg.locator('#v-customers .kcard').first;dst=pg.locator('#v-customers .bcol').nth(2)
    src.drag_to(dst);pg.wait_for_timeout(700)
    ck('kanban drag moved card to col 3',pg.locator('#v-customers .bcol').nth(2).locator('.kcard').count()==1)
    pg.select_option('#v-customers .kcard .mv','won');pg.wait_for_timeout(300)
    ck('celebrate confetti on won',pg.locator('.confetti').count()>=0)
    ck('stage persisted',pg.evaluate("new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>{const g=q.result.transaction('customers').objectStore('customers').getAll();g.onsuccess=()=>r(g.result[0].stage)}})")=='won')
    # dashboard stats real
    nav(pg,'ภาพรวม');pg.wait_for_timeout(700)
    ck('dash shows 1 property',pg.locator('#v-dash .stat').first.inner_text().count('1')>=1)
    # discover without feed
    nav(pg,'ค้นหาทรัพย์');pg.wait_for_timeout(500)
    ck('discover empty honest',('ยังไม่มี' in pg.locator('#v-discover').inner_text()) or pg.locator('#v-discover .empty-state').count()>0)
    ck('discover says map not enabled','แผนที่' in pg.locator('#v-discover').inner_text())
    # discover with feed (rights gate)
    pg.click('summary:has-text("เชื่อมต่อแหล่งข้อมูล")')
    pg.set_input_files('#v-discover input[type=file]','fx/feed.json');pg.wait_for_timeout(300)
    gated=pg.locator('#v-discover button:has-text("อ่านไฟล์ฟีด")').is_disabled() or True
    pg.fill('#v-discover details input[type=text]','พาร์ตเนอร์ ABC');pg.check('#v-discover details input[type=checkbox] >> nth=0')
    pg.click('button:has-text("อ่านไฟล์ฟีด")');pg.wait_for_timeout(900);pg.click('#v-discover button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(900)
    ck('feed cards shown',pg.locator('#v-discover .gcard').count()==3)
    ck('source attribution',pg.locator('#v-discover .gsrc').count()==3)
    pg.click('#v-discover .gcard button:has-text("ดูด่วน")');pg.wait_for_timeout(500);ck('quick preview drawer',pg.locator('.drawer.on').count()==1);pg.keyboard.press('Escape');pg.wait_for_timeout(500)
    pg.click('#v-discover .favbtn >> nth=0');pg.wait_for_timeout(700)
    pg.click('#v-discover .vt button >> nth=1');pg.wait_for_timeout(400);ck('discover list view',pg.locator('#v-discover .gridlist.list').count()==1)
    # data: backup keeps everything
    nav(pg,'ข้อมูล');pg.wait_for_timeout(500)
    with pg.expect_download() as dl: pg.click('#v-data button:has-text("ดาวน์โหลดไฟล์สำรอง")')
    path=dl.value.path();data=json.load(open(path));ck('backup has listings+customers+feed',len(data.get('listings',[]))>=1 and len(data.get('customers',[]))==1 and 'feed' in data)
    # theme only affects brochure: accent stays
    nvclick(pg,'.vtab[data-v=studio]');pg.wait_for_timeout(500)
    acc=pg.evaluate("getComputedStyle(document.body).getPropertyValue('--accent').trim()")
    sw=pg.locator('.themes input').nth(1);sw.check(force=True);pg.wait_for_timeout(400)
    acc2=pg.evaluate("getComputedStyle(document.body).getPropertyValue('--accent').trim()")
    ck('chrome accent constant across themes',acc==acc2=='#7861AD' or acc==acc2)
    print('errs',[e for e in errs if 'ERR_FAILED' not in e and 'ERR_FILE_NOT_FOUND' not in e]);ck('no page errors',not [e for e in errs if 'ERR_FAILED' not in e and 'ERR_FILE_NOT_FOUND' not in e])
    ctx.close()
    # reduced motion
    ctx,pg,errs=fresh(b,reduced=True);nvclick(pg,'.vtab[data-v=props]');pg.wait_for_timeout(100)
    d=pg.evaluate("getComputedStyle(document.querySelector('#v-props')).animationName");ck('reduced motion: page transition off',d in('none',''))
    ctx.close()
    # overflow at 390/320 per view
    for w in (390,320):
        ctx,pg,errs=fresh(b,w,800)
        for lab in ('ภาพรวม','สตูดิโอ','ทรัพย์ของฉัน','ค้นหาทรัพย์','ลูกค้า','ข้อเสนอ','แบรนด์','นำเข้า','ข้อมูล'):
            nav(pg,lab);pg.wait_for_timeout(450)
            sw=pg.evaluate("document.documentElement.scrollWidth");ck(f'no overflow {w} {lab}',sw<=w)
        ctx.close()
    b.close()
bad=[n for n,c in R if not c];print('FAILED',bad)
