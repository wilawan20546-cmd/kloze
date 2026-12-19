import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
from t20 import *
def seeded(b,w=1280,h=900):
    ctx=b.new_context(viewport={'width':w,'height':h},accept_downloads=True);pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>res()})""")
    pg.goto(APP);pg.wait_for_timeout(500)
    pg.evaluate("localStorage.setItem('proagent.contact.v1',JSON.stringify({n:'คุณแนน',p:'081-234-5678',l:'nan.agent',c:'Kloze Realty'}))")
    pg.click('.vtab[data-v=studio]');pg.wait_for_timeout(300)
    pg.click('#sample');pg.wait_for_timeout(1200)
    pg.set_input_files('#photos',[(KFIX+'/ph0.jpg'),(KFIX+'/ph1.jpg'),(KFIX+'/ph2.jpg')]);pg.wait_for_timeout(1800)
    nav(pg,'นำเข้า')
    pg.set_input_files('#v-import input[type=file]','fx/th.csv');pg.click('button:has-text("อ่านไฟล์")');pg.wait_for_timeout(1200);pg.click('button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(700)
    nav(pg,'ค้นหาทรัพย์');pg.click('summary:has-text("เชื่อมต่อแหล่งข้อมูล")');pg.fill('#v-discover details input[type=text]','พาร์ตเนอร์ ABC');pg.check('#v-discover details input[type=checkbox] >> nth=0')
    pg.set_input_files('#v-discover input[type=file]','fx/feed.json');pg.click('button:has-text("อ่านไฟล์ฟีด")');pg.wait_for_timeout(900);pg.click('#v-discover button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(800)
    nav(pg,'ลูกค้า')
    for nm,st,fol in (('คุณสมชาย','viewing','2026-12-17'),('คุณมะลิ','nego','2026-12-15'),('คุณวีระ','new','')):
        pg.click('#v-customers button:has-text("เพิ่มลูกค้า")');pg.wait_for_timeout(450)
        pg.fill('.drawer input[placeholder="ชื่อลูกค้า"]',nm);pg.select_option('.drawer .grid2 select >> nth=0',st)
        if fol: pg.fill('.drawer input[type=date]',fol)
        pg.fill('.drawer input[placeholder="งบสูงสุด (บาท)"]','4000000');pg.fill('.drawer input[placeholder^="ทำเล"]','กรุงเทพ')
        pg.click('.drawer button:has-text("บันทึกลูกค้า")');pg.wait_for_timeout(700)
    return ctx,pg,errs
