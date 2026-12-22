# Beta-readiness checks: draft legal pages, landing links, SRI on app libraries, no secrets in public files, CSP on new routes.
import vserve,re,json,urllib.request,os,glob,subprocess
srv=vserve.start(8796);B='http://127.0.0.1:8796'
R=[]
def ck(n,c,x=''):
    R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,x)
def get(p):
    try: r=urllib.request.urlopen(B+p);return r.status,dict(r.headers),r.read().decode('utf-8','replace')
    except urllib.error.HTTPError as e: return e.code,dict(e.headers),''
for p,t in (('/privacy/','นโยบายความเป็นส่วนตัว'),('/terms/','ข้อกำหนดการใช้งาน')):
    st,h,b=get(p)
    ck(p+' served',st==200 and t in b)
    ck(p+' marked draft + needs legal review','ฉบับร่าง' in b and 'นักกฎหมาย' in b)
    ck(p+' placeholders left for the owner (nothing invented)','lg-todo' in b)
    ck(p+' strict CSP + base headers',"script-src 'self'" in h.get('Content-Security-Policy','') and h.get('X-Frame-Options')=='DENY' and 'nosniff' in h.get('X-Content-Type-Options',''))
    ck(p+' noindex, no inline script/handlers, no external hosts','noindex' in b and not [m for m in re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>',b,re.S) if m.strip()] and not re.search(r'\son[a-z]+\s*=',b) and not re.search(r'(?:src|href)=["\']https?://',b))
st,h,b=get('/')
ck('landing links both legal pages (labelled draft)','href="/privacy/"' in b and 'href="/terms/"' in b and 'ฉบับร่าง' in b)
ck('landing no longer shows legal docs as "coming soon"','นโยบายความเป็นส่วนตัว (กำลังจัดทำ)' not in b)
st,h,app=get('/app/')
tags=re.findall(r'<script[^>]*src="https://[^"]+"[^>]*>',app)
ck('app: every external <script> has SRI (sha384) + crossorigin',tags and all('integrity="sha384-' in t and 'crossorigin="anonymous"' in t for t in tags),len(tags))
mod=open('../app/kloze_mod_v2.js',encoding='utf-8').read()
libs=re.findall(r"url:'(https://cdn\.jsdelivr\.net[^']+)',sri:'(sha384-[^']+)'",mod)
ck('app: lazy libs (xlsx, pdf.js, OCR) carry SRI',len(libs)==3 and 'L.sri' in mod)
# integrity values match the real library bytes the tests serve
import hashlib,base64
def sri(path): return 'sha384-'+base64.b64encode(hashlib.sha384(open(path,'rb').read()).digest()).decode()
ck('SRI hash = qrcode-generator@1.4.4',sri('node_modules/qrcode-generator/qrcode.js') in app)
ck('SRI hash = xlsx@0.18.5',sri('node_modules/xlsx/dist/xlsx.full.min.js') in mod)
ck('SRI hash = pdfjs-dist@3.11.174',sri('node_modules/pdfjs-dist/build/pdf.min.js') in mod)

# /app/ CSP: inline scripts allowed by hash only, and the hashes are current
import sys;sys.path.insert(0,'../tools');import gen_csp
st,h,app2=get('/app/');csp=h.get('Content-Security-Policy','')
ck('/app/ CSP is in sync with the built app (inline-script hashes + policy)',csp==gen_csp.build())
ck('/app/ CSP: no unsafe-inline/unsafe-eval in script-src, scripts only self + jsdelivr',not re.search(r"script-src[^;]*'unsafe-(inline|eval)'",csp) and re.search(r"script-src 'self' 'wasm-unsafe-eval' https://cdn\.jsdelivr\.net 'sha256-",csp))
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();msgs=[]
    pg.on('console',lambda m:msgs.append(m.text) if m.type in('error','warning') else None);pg.on('pageerror',lambda e:msgs.append('PAGEERR '+str(e)))
    pg.route('**/cdn.jsdelivr.net/**',lambda r:r.abort());pg.route('**/fonts.g*/**',lambda r:r.abort())
    pg.goto(B+'/app/');pg.wait_for_timeout(1500)
    viol=[m for m in msgs if 'Content Security Policy' in m or 'Refused to' in m]
    ck('/app/ loads under its CSP with no CSP violations (external hosts blocked offline)',not viol,viol[:2])
    ck('/app/ renders (nav present) under CSP',pg.locator('nav,.dk').count()>0)
    b.close()
# secrets
root=os.path.abspath('../..')
pub=[f for f in subprocess.run(['git','-C',root,'ls-files'],capture_output=True,text=True).stdout.split('\n') if f and not f.startswith(('site/vendor','source/tests/node_modules','supabase/tests')) and f.endswith(('.js','.html','.css','.json','.py','.sql','.md','.mjs'))]
bad=[]
for f in pub:
    try: s=open(os.path.join(root,f),encoding='utf-8',errors='ignore').read()
    except Exception: continue
    for m in re.finditer(r'sb_secret_[A-Za-z0-9_\-]{10,}|eyJ[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk_live_[A-Za-z0-9]{10,}',s): bad.append((f,m.group(0)[:20]))
ck('no secrets / JWTs / private keys in tracked source',not bad,bad[:3])
cfg=open(os.path.join(root,'site/config.js'),encoding='utf-8').read()
ck('config.js holds no service_role key',not re.search(r'service_role\s*[:=]\s*[\'"]',cfg) and 'sb_secret_' not in cfg)
bad=[(n) for n,c in R if not c];print('\n%d/%d passed'%(len(R)-len(bad),len(R)));print('FAILED:',bad)
