import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
# motion-ui screenshot/test helper: serves the repo root via vserve, seeds demo data through the app's own restore
import vserve, json, sys, os
from playwright.sync_api import sync_playwright
CDN={'qrcode':open((KT+'/node_modules/qrcode-generator/qrcode.js'),'rb').read(),'xlsx':open((KT+'/node_modules/xlsx/dist/xlsx.full.min.js'),'rb').read(),'pdf.worker':open((KT+'/node_modules/pdfjs-dist/build/pdf.worker.min.js'),'rb').read() if os.path.exists((KT+'/node_modules/pdfjs-dist/build/pdf.worker.min.js')) else b'','pdfjs':open((KT+'/node_modules/pdfjs-dist/build/pdf.min.js'),'rb').read() if os.path.exists((KT+'/node_modules/pdfjs-dist/build/pdf.min.js')) else b''}
def cdn(r):
    u=r.request.url
    for k in ('qrcode','xlsx','pdf.worker','pdfjs'):
        if k in u: return r.fulfill(status=200,content_type='application/javascript',body=CDN[k])
    r.abort()
def ctx_for(b,w,h,reduced=False,scale=1):
    ctx=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce' if reduced else 'no-preference',device_scale_factor=scale,accept_downloads=True)
    ctx.route('**/cdn.jsdelivr.net/**',cdn)
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=''))
    ctx.route('**/fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
    ctx.route('**/site/config.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body="window.KLOZE_CLOUD={url:'',anonKey:''};"))  # UI suites test the app/login shell un-configured; the branch ships the staging project in site/config.js
    return ctx
def seed(pg,B):
    pg.goto(B+'/app/#data');pg.wait_for_timeout(1200)
    pg.set_input_files('#v-data input[type=file]',(KFIX+'/demo_backup.json'))
    with pg.expect_download(): pg.click('text=ตรวจและกู้คืน')
    pg.wait_for_timeout(800)
