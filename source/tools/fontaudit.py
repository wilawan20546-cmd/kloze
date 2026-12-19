import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,json;sys.path.insert(0,(KT))
import vserve,ms
from playwright.sync_api import sync_playwright
srv=vserve.start(8891);B='http://127.0.0.1:8891'
JS="""()=>{const out={};document.querySelectorAll('body *').forEach(e=>{if(e.closest('svg,.vghost,.sr,script,style,.illo'))return;
 const t=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');if(!t)return;
 const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const c=getComputedStyle(e);if(c.visibility==='hidden'||c.display==='none'||+c.opacity===0)return;
 const fs=parseFloat(c.fontSize);const k=fs.toFixed(1);(out[k]=out[k]||[]).push((e.className&&e.className.toString().split(' ')[0]||e.tagName)+':'+t.slice(0,18))});return out}"""
agg={}
with sync_playwright() as p:
    b=p.chromium.launch();ctx=ms.ctx_for(b,1366,657);pg=ctx.new_page();ms.seed(pg,B);pg.goto(B+'/app/');pg.wait_for_timeout(1500)
    def grab(tag):
        d=pg.evaluate(JS)
        for k,v in d.items():
            if float(k)<12.5: agg.setdefault(k,[]).extend([tag+'|'+x for x in v])
    for v in ['dash','studio','props','discover','customers','proposals','brand','import','data']:
        pg.click('.vtab[data-v=%s]'%v);pg.wait_for_timeout(1200);grab(v)
    pg.click('.vtab[data-v=props]');pg.wait_for_timeout(900)
    pg.locator('#v-props button:has-text("รายละเอียด")').first.click();pg.wait_for_timeout(900);grab('drawer');pg.keyboard.press('Escape')
    pg.click('#top-add');pg.wait_for_timeout(600);grab('quick');pg.keyboard.press('Escape')
    pg.click('.vtab[data-v=customers]');pg.wait_for_timeout(800)
    pg.click('#v-customers button:has-text("เพิ่มลูกค้า")');pg.wait_for_timeout(900);grab('cust-drawer')
    b.close()
for k in sorted(agg,key=float):
    v=agg[k];print(k,len(v),sorted(set(v))[:14])
