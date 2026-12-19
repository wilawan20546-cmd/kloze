import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
from t20 import *
def listing_count(pg): return pg.evaluate("""()=>new Promise(r=>KlozeCore.allListings().then(l=>r(l.length)))""")
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900},accept_downloads=True)
    pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>res()})""")
    pg.goto(APP);pg.evaluate('localStorage.clear()')
    # seed v1 record by closing and re-creating via blank page
    pg.goto(('file://'+KT+'/blank.html'))
    pg.evaluate("""()=>new Promise(res=>{indexedDB.deleteDatabase('proagent.listings').onsuccess=()=>{
      const r=indexedDB.open('proagent.listings',1);r.onupgradeneeded=()=>r.result.createObjectStore('listings',{keyPath:'id'});
      r.onsuccess=()=>{const t=r.result.transaction('listings','readwrite');t.objectStore('listings').put({id:'old1',updatedAt:1700000000000,deal:'sale',ptype:'คอนโด',name:'เก่า คอนโด เทส',price:'2,500,000',size:'30',unit:'ตร.ม.',bed:'1',bath:'1',floor:'',hall:'',kitchen:'',high:'ใกล้ BTS',photos:[],value:'',rent:'',rate:'3.5',promoYears:'',rate2:'',years:'30',down:'0',showYield:false,showPay:true,badge:0,caption:''});t.oncomplete=()=>{r.result.close();res()}}}})""")
    pg.goto(APP);pg.wait_for_timeout(800)
    print('1 old data survives upgrade:',pg.inner_text('#open-lists'))
    # open old record in studio via My Properties, edit price -> history + meta merge
    nav(pg,'ทรัพย์ของฉัน')
    pg.click('button:has-text("รายละเอียด / แก้ไขข้อมูล")')
    pg.select_option('#v-props .pdetail select','sold')
    pg.fill('#v-props .pdetail input[list=catlist]','VIP')
    pg.click('button:has-text("บันทึกรายละเอียด")');pg.wait_for_timeout(500)
    print('2 status chip:',pg.inner_text('#v-props .chips'))
    pg.click('.star');pg.wait_for_timeout(300)
    print('  fav:',pg.get_attribute('.star','aria-pressed'))
    pg.click('button:has-text("สร้างโบรชัวร์")');pg.wait_for_timeout(900)
    print('3 studio filled:',pg.input_value('#name'),pg.input_value('#price'),'| view main visible:',pg.is_visible('main'))
    pg.fill('#price','2,400,000');pg.wait_for_timeout(1500)
    rec=pg.evaluate("""()=>new Promise(r=>KlozeCore.allListings().then(l=>r(l.filter(x=>x.id==='old1')[0])))""")
    print('  after studio autosave: status',rec.get('status'),'cat',rec.get('cat'),'fav',rec.get('fav'),'history',[h['price'] for h in rec['priceHistory']])
    # import: LINE text, two listings
    nav(pg,'นำเข้า')
    pg.fill('#v-import textarea',open('fx/line.txt',encoding='utf-8').read()+"\n\n\nขายบ้านเดี่ยว โกลเด้น เนื้อที่ 60 ตร.ว. 3 ห้องนอน 3 ห้องน้ำ ราคา 5.9 ล้านบาท ใกล้ทางด่วน")
    pg.fill('#v-import input[type=url]','https://example.com/ann/1')
    pg.click('button:has-text("แยกข้อมูลจากข้อความ")');pg.wait_for_timeout(500)
    print('4 line parse:',pg.inner_text('#v-import [role=status]'))
    print('  preview items:',pg.locator('.pv li').count(),[pg.input_value(f'.pv li:nth-child({i+1}) input.in') for i in range(pg.locator('.pv li').count())])
    pg.click('button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(600)
    print('  count now:',listing_count(pg))
    # CSV th
    for f in ['th.csv','en.csv','th.xlsx','one.pdf']:
        pg.set_input_files('#v-import input[type=file]',f'fx/{f}');pg.click('button:has-text("อ่านไฟล์")');pg.wait_for_timeout(2500)
        n=pg.locator('.pv li').count()
        names=[pg.input_value(f'.pv li:nth-child({i+1}) input.in') for i in range(n)]
        chips=[pg.inner_text(f'.pv li:nth-child({i+1}) .chips').replace('\n',' / ') for i in range(n)]
        print('5',f,n,names);[print('     ',c) for c in chips]
        print('   msg:',pg.inner_text('#v-import > .vwrap > [role=status]') if pg.locator('#v-import > .vwrap > [role=status]').count() else '')
        if f!='th.csv': pg.click('button:has-text("ยกเลิก")')
        else:
            pg.click('button:has-text("ยืนยันบันทึกรายการที่เลือก")');pg.wait_for_timeout(600)
    print('  count after csv confirm:',listing_count(pg))
    print('errs',errs)
    b.close()
