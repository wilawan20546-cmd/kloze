import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
from t20 import *
def recs(pg): return pg.evaluate("""()=>new Promise(r=>KlozeCore.allListings().then(l=>r(l)))""")
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900},accept_downloads=True)
    pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>res()})""")
    pg.goto(APP);pg.evaluate('localStorage.clear()');pg.reload();pg.wait_for_timeout(500)
    nav(pg,'นำเข้า')
    for f in ['one.pdf','th.csv']:
        pg.set_input_files('#v-import input[type=file]',f'fx/{f}');pg.click('button:has-text("อ่านไฟล์")');pg.wait_for_timeout(2000)
        pg.click('button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(500)
    pg.fill('#v-import textarea',open('fx/line.txt',encoding='utf-8').read());pg.click('button:has-text("แยกข้อมูลจากข้อความ")');pg.wait_for_timeout(300);pg.click('button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(500)
    for r in recs(pg):
        print(r['name'],'|',r['price'],r['deal'],r['ptype'],r['size'],r['unit'],r['bed'],r['bath'],r['floor'],'|',(r['high'] or '').replace('\n','/'),'|',r.get('prov'),r.get('dist'),r.get('area'),r.get('sourceUrl'),r.get('source'),r.get('importedFrom'),[h['price'] for h in r['priceHistory']])
    # dup detection: importing th.csv again flags all dup & unselected
    pg.set_input_files('#v-import input[type=file]','fx/th.csv');pg.click('button:has-text("อ่านไฟล์")');pg.wait_for_timeout(1500)
    print('dup preview:',pg.locator('.pv li input[type=checkbox]:checked').count(),'checked of',pg.locator('.pv li').count(),'|',pg.locator('.chip.warn:has-text("ซ้ำ")').count(),'dup chips')
    pg.click('button:has-text("ยกเลิก")')
    # image OCR path fails gracefully offline (tesseract blocked)
    pg.set_input_files('#v-import input[type=file]',(KFIX+'/ph0.jpg'));pg.click('button:has-text("อ่านไฟล์")');pg.wait_for_timeout(2500)
    print('ocr msg:',pg.inner_text('#v-import > .vwrap > p[role=status]'))
    # My properties: duplicate chip + search/filter
    nav(pg,'ทรัพย์ของฉัน')
    print('props info:',pg.inner_text('#v-props p[role=status]'))
    pg.fill('#v-props input[type=search]','ลำลูกกา');pg.wait_for_timeout(200);print(' search ลำลูกกา:',pg.inner_text('#v-props p[role=status]'))
    pg.fill('#v-props input[type=search]','');pg.select_option('#v-props .filters select >> nth=0','ที่ดิน');print(' type ที่ดิน:',pg.inner_text('#v-props p[role=status]'))
    print('errs',errs)
    b.close()
