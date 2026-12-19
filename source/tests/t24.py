import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
from t20 import *
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in (390,320):
        ctx=b.new_context(viewport={'width':w,'height':800});pg,errs=setup(ctx)
        pg.goto(('file://'+KT+'/blank.html'))
        pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>res()})""")
        pg.goto(APP);pg.wait_for_timeout(400)
        nav(pg,'นำเข้า')
        for f in ['th.csv']:
            pg.set_input_files('#v-import input[type=file]',f'fx/{f}');pg.click('button:has-text("อ่านไฟล์")');pg.wait_for_timeout(1200)
            if w==390: pg.screenshot(path='m_import.png',full_page=True)
            pg.click('button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(500)
        nav(pg,'ค้นหาทรัพย์');pg.click('summary:has-text("เชื่อมต่อแหล่งข้อมูล")');pg.fill('#v-discover details input[type=text]','ABC');pg.check('#v-discover details input[type=checkbox] >> nth=0');pg.set_input_files('#v-discover input[type=file]','fx/feed.json');pg.click('button:has-text("อ่านไฟล์ฟีด")');pg.wait_for_timeout(800);pg.click('#v-discover button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(500)
        nav(pg,'ลูกค้า');pg.fill('#v-customers input[placeholder="ชื่อลูกค้า"]','คุณสมชาย');pg.click('button:has-text("บันทึกลูกค้า")');pg.wait_for_timeout(500);pg.click('button:has-text("จับคู่ทรัพย์")');pg.wait_for_timeout(600)
        for v,sel in [('studio','main'),('ทรัพย์ของฉัน','#v-props'),('นำเข้า','#v-import'),('ลูกค้า','#v-customers'),('ค้นหาทรัพย์','#v-discover'),('ข้อมูล','#v-data')]:
            if v!='studio': nav(pg,v)
            else: nvclick(pg,'.vtab[data-v=studio]');pg.wait_for_timeout(200)
            sw=pg.evaluate('document.documentElement.scrollWidth')
            print(w,v,'scrollWidth',sw,'OVERFLOW' if sw>w else 'ok')
            if w==390: pg.screenshot(path=f'm_{sel.strip("#.")}.png',full_page=False)
        print('errs',[e for e in errs if 'ERR_FAILED' not in e])
        ctx.close()
    b.close()
