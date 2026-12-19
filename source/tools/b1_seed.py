"""Phase B1 test data: demo backup + the sample feed (imported through the app's own UI) + a few edits so every card state exists.
Sample data only; never touches real user data (each run uses a fresh browser context)."""
import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'))
from kws import KT
_s.path.insert(0,KT)
import ms
EDIT="""async()=>{const db=await new Promise((res,rej)=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
 const all=await new Promise(res=>{const r=db.transaction('listings').objectStore('listings').getAll();r.onsuccess=()=>res(r.result)});
 all.sort((a,b)=>String(a.name).localeCompare(String(b.name),'th'));
 const by=n=>all.find(x=>x.name.indexOf(n)>=0);
 const a=by('สวนตัวอย่าง');a.photos=[];a.cat='บ้านเดี่ยวทำเลดี';a.owner='คุณสมศรี (ตัวอย่าง)';a.ownerPhone='081-000-0000';a.notes='เจ้าของยืดหยุ่นราคาได้ (ตัวอย่าง)';
 const b=by('ทาวน์โฮมตัวอย่าง');b.status='sold';b.photos=[];
 const c=by('ตัวอย่างเรสซิเดนซ์');c.status='rented';
 const d=by('เดอะลิฟวิ่ง');d.cat='คอนโดใกล้ BTS';d.high='ใกล้ BTS 5 นาที\\nเฟอร์นิเจอร์ครบ';
 await new Promise(res=>{const tx=db.transaction('listings','readwrite');const s=tx.objectStore('listings');[a,b,c,d].forEach(x=>s.put(x));tx.oncomplete=res});
 return all.length}"""
def seed_b1(pg,B,feed=True):
    ms.seed(pg,B)
    if feed:
        pg.goto(B+'/app/#discover');pg.wait_for_timeout(900)
        pg.set_input_files('#v-discover input[type=file]',KT+'/fx/feed.json') if False else None
        pg.click('#v-discover summary:has-text("เชื่อมต่อแหล่งข้อมูล")')
        pg.fill('#v-discover details input[type=text]','พาร์ตเนอร์ตัวอย่าง')
        pg.check('#v-discover details input[type=checkbox]')
        pg.set_input_files('#v-discover input[type=file]',KT+'/fx/feed.json')
        pg.click('button:has-text("อ่านไฟล์ฟีด")');pg.wait_for_timeout(900)
        pg.click('#v-discover button:has-text("ยืนยันบันทึก")');pg.wait_for_timeout(700)
    pg.evaluate(EDIT)
    pg.goto(B+'/app/');pg.wait_for_timeout(900)
