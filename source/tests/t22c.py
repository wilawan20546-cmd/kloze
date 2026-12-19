from t20 import *
import base64
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context();pg,errs=setup(ctx)
    pg.goto(APP);pg.wait_for_timeout(500)
    data=base64.b64encode(open('fx/one.pdf','rb').read()).decode()
    r=pg.evaluate("""async(b64)=>{const f=new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'x.pdf',{type:'application/pdf'});return JSON.stringify(await KlozeV2.pdfText(f))}""",data)
    print(r, [hex(ord(c)) for c in json.loads(r)[:30]])
    b.close()
