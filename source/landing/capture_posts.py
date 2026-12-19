import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,json;sys.path.insert(0,(KT))
from t20 import *
NOTES=[
 ("คอนโด · ขาย","ขายคอนโด เดอะลิฟวิ่ง ตัวอย่าง สุขุมวิท 77 ราคา 3,590,000 บาท\n34.5 ตร.ม. 1 ห้องนอน 1 ห้องน้ำ ชั้น 18\nใกล้ BTS อ่อนนุช เดิน 5 นาที\nเฟอร์นิเจอร์ครบ"),
 ("บ้านเดี่ยว · ขาย","ขายบ้านเดี่ยว 2 ชั้น หมู่บ้านสวนตัวอย่าง ลาดพร้าว ราคา 7,900,000 บาท\n62 ตร.ว. 4 ห้องนอน 3 ห้องน้ำ\nจอดรถ 2 คัน หลังมุม สวนหลังบ้าน"),
 ("คอนโด · ให้เช่า","ปล่อยเช่าคอนโด ตัวอย่างเรสซิเดนซ์ สาทร เดือนละ 22,000 บาท\n45 ตร.ม. 1 ห้องนอน 1 ห้องน้ำ ชั้น 22\nใกล้ BTS ช่องนนทรี วิวเมือง"),
]
out=[]
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900});pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'));pg.evaluate("localStorage.clear()")
    for lab,n in NOTES:
        pg.goto(APP+'#studio');pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(700)
        pg.fill('#paste',n);pg.click('#paste-go');pg.wait_for_timeout(1000)
        f={k:pg.input_value('#'+k) for k in ('name','price','size','bed','bath','floor','high')}
        f['unit']=pg.input_value('#unit')
        pg.click('button:has-text("โพสต์และสคริปต์")');pg.wait_for_timeout(500)
        t=pg.evaluate("""()=>{const r=document.querySelector('#p-post');return [...r.querySelectorAll('textarea,pre,.box,.out,.hook,[class*=post],[class*=out]')].map(e=>(e.value||e.innerText||'').trim()).filter(x=>x)}""")
        out.append({'label':lab,'note':n,'fields':f,'outs':t})
        print(lab,f);print(len(t),[x[:50] for x in t])
    json.dump(out,open((KL+'/posts.json'),'w'),ensure_ascii=False,indent=1)
    print(errs)
