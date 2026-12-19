from t20 import *
import base64
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context();pg,errs=setup(ctx)
    pg.goto(APP);pg.wait_for_timeout(500)
    data=base64.b64encode(open('fx/one.pdf','rb').read()).decode()
    r=pg.evaluate("""async(b64)=>{await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
      pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      const d=await pdfjsLib.getDocument({data:Uint8Array.from(atob(b64),c=>c.charCodeAt(0))}).promise;const pg=await d.getPage(1);const tc=await pg.getTextContent();
      return tc.items.slice(10,26).map(i=>[i.str,Math.round(i.transform[4]*10)/10,Math.round(i.width*10)/10,i.height])}""",data)
    for x in r: print(x)
    b.close()
