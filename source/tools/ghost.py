import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys;sys.path.insert(0,(KT))
import vserve,ms,json
from playwright.sync_api import sync_playwright
JS="""()=>new Promise(res=>{const n=document.getElementById('v-customers');const smp=[];let t0=null;
 const tick=t=>{if(t0===null)t0=t;const g=document.querySelector('.vghost');const go=g?+getComputedStyle(g).opacity:0;const no=+getComputedStyle(n).opacity;smp.push([t-t0,go,no]);if(t-t0<420)requestAnimationFrame(tick);else{
 let both=0;for(let i=1;i<smp.length;i++)if(smp[i][1]>.2&&smp[i][2]>.2)both+=smp[i][0]-smp[i-1][0];
 res({bothMs:Math.round(both),peakSum:+Math.max(...smp.map(x=>x[1]+x[2])).toFixed(2)})}};
 document.querySelector('.vtab[data-v=customers]').click();requestAnimationFrame(tick)})"""
for label,root,port in (('before-polish (7a8707a)',(KOUT+'/kloze_prev'),8893),('after',(KR),8894)):
    import os
    if not os.path.isdir(root): continue
    vserve.start(port,root)
    with sync_playwright() as p:
        b=p.chromium.launch();ctx=ms.ctx_for(b,1366,657);pg=ctx.new_page();B='http://127.0.0.1:%d'%port;ms.seed(pg,B);pg.goto(B+'/app/');pg.wait_for_timeout(1500)
        r=[]
        for i in range(3):
            pg.click('.vtab[data-v=props]');pg.wait_for_timeout(1200);r.append(pg.evaluate(JS));pg.wait_for_timeout(300)
        print(label,r);b.close()
