import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import seed,t20
from seed import *
V3=('file://'+KFIX+'/v3_index.html');V4=('file://'+KR+'/app/index.html')
t20.APP=V3;seed.APP=V3
with sync_playwright() as p:
    b=p.chromium.launch();ctx,pg,errs=seed.seeded(b)
    def snap(pg):
        return pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>{const db=q.result;const o={v:db.version,st:[...db.objectStoreNames]};let n=0;const out={};o.st.forEach(s=>{const g=db.transaction(s).objectStore(s).getAll();g.onsuccess=()=>{out[s]=g.result.map(x=>x.id+'|'+(x.name||x.title||''));if(++n===o.st.length)r({v:o.v,out,ls:Object.keys(localStorage).sort()})}})}})""")
    a=snap(pg);print('V3',a['v'],{k:len(v) for k,v in a['out'].items()});print(a['ls'])
    pg.goto(V4);pg.wait_for_timeout(1200)
    c=snap(pg);print('V4',c['v'],{k:len(v) for k,v in c['out'].items()})
    same=all(a['out'][k]==c['out'][k] for k in a['out'])
    print('IDB identical after opening V4:',same,'| localStorage keys kept:',set(a['ls'])<=set(c['ls']))
    nav(pg,'ลูกค้า');pg.wait_for_timeout(500);print('customers named:',[n for n in ('คุณสมชาย','คุณมะลิ','คุณวีระ') if n in pg.inner_text('#v-customers')])
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(600);print('props visible',pg.locator('#v-props .gcard').count())
    # V3 backup restores into V4
    nav(pg,'ข้อมูล');pg.wait_for_timeout(400)
    print('errs',errs)
