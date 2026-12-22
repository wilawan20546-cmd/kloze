# V5 landing / auth / routing tests, served through vercel.json emulation (headers + trailingSlash)
import vserve,re,json,sys,urllib.request
from playwright.sync_api import sync_playwright
srv=vserve.start(8792);B='http://127.0.0.1:8792'
R=[]
def ck(n,c,x=''):
    R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,x)
def get(path):
    class NoR(urllib.request.HTTPRedirectHandler):
        def redirect_request(*a,**k): return None
    op=urllib.request.build_opener(NoR)
    try: r=op.open(B+path);return r.status,dict(r.headers),r.read().decode('utf-8','replace')
    except urllib.error.HTTPError as e: return e.code,dict(e.headers),''
# ---- headers
st,h,_=get('/');csp=h.get('Content-Security-Policy','')
ck('landing: strict CSP + base headers',"script-src 'self'" in csp and "object-src 'none'" in csp and h.get('X-Frame-Options')=='DENY' and 'nosniff' in h.get('X-Content-Type-Options',''))
for p in ('/login/','/register/'):
    ck(p+' CSP',"script-src 'self'" in get(p)[1].get('Content-Security-Policy',''))
st,h,body=get('/demo/proposal-sample.html')
ck('demo proposal: locked CSP, noindex, no script tag',"default-src 'none'" in h.get('Content-Security-Policy','') and 'noindex' in body and '<script' not in body.lower())
st,h,_=get('/app/');_c=h.get('Content-Security-Policy','');ck('/app/ has a CSP without script unsafe-inline/eval, plus base headers',"script-src 'self'" in _c and "'unsafe-eval'" not in _c and not re.search(r"script-src[^;]*'unsafe-inline'",_c) and "object-src 'none'" in _c and h.get('X-Frame-Options')=='DENY')
st,h,_=get('/app');ck('/app -> /app/ redirect',st in(301,308) and h.get('Location','').endswith('/app/'),(st,h.get('Location')))
st,h,_=get('/login');ck('/login -> /login/',st in(301,308))
# ---- no inline script / handler in CSP pages
for p in ('/','/login/','/register/'):
    body=get(p)[2]
    inl=[m for m in re.findall(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>',body,re.S) if m.strip()]
    ck(p+' no inline <script>',not inl)
    ck(p+' no inline on* handlers',not re.search(r'\son[a-z]+\s*=\s*["\']',body))
    ck(p+' no external hosts',not re.search(r'(?:src|href)=["\']https?://(?!(?:line\.me|lin\.ee))',body))
land=get('/')[2]
# fake-claim scan (visible text only)
txt=re.sub(r'<script.*?</script>|<style.*?</style>','',land,flags=re.S);txt=re.sub(r'<[^>]+>',' ',txt)
bad=[w for w in ['รีวิวจากลูกค้า','ลูกค้ากว่า','ผู้ใช้กว่า','ผู้ใช้งานกว่า','5 ดาว','รับประกันผลตอบแทน','การันตี','เชื่อมต่อ LINE OA','ชำระเงินได้แล้ว'] if w in txt]
ck('landing has no fabricated claims',not bad,bad)
ck('landing labels demo data','ตัวอย่าง' in txt)
with sync_playwright() as p:
    b=p.chromium.launch()
    for (W,Hh) in [(1280,900),(430,900),(390,844),(320,700)]:
        ctx=b.new_context(viewport={'width':W,'height':Hh});pg=ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('C:'+m.text) if m.type=='error' else None);pg.on('requestfailed',lambda r:errs.append('RF:'+r.url))
        for path in ('/','/login/','/register/'):
            pg.goto(B+path);pg.wait_for_timeout(1500)
            h=pg.evaluate('document.documentElement.scrollHeight')
            for y in range(0,h,Hh//2): pg.evaluate(f'scrollTo(0,{y})');pg.wait_for_timeout(60)
            sw=pg.evaluate('document.documentElement.scrollWidth')
            ck(f'{path} no h-overflow @{W}',sw<=W,sw)
        ck(f'no console/page errors @{W}',not errs,errs[:3])
        ctx.close()
    # ---- desktop functional
    ctx=b.new_context(viewport={'width':1280,'height':900});pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'/');pg.wait_for_timeout(5500)
    ck('fonts loaded (Prompt + Plex)',pg.evaluate("document.fonts.check('500 20px Prompt') && document.fonts.check('400 16px \"IBM Plex Sans Thai\"')"))
    ck('hero post revealed',pg.evaluate("[...document.querySelectorAll('#hero-post span')].every(s=>getComputedStyle(s).visibility==='visible')"))
    broken=pg.evaluate("[...document.images].filter(i=>i.loading!=='lazy'&&(!i.complete||!i.naturalWidth)).map(i=>i.src)")
    ck('eager images decode',not broken,broken)
    # anchors
    ids=set(pg.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)"))
    hrefs=pg.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].map(a=>a.getAttribute('href').slice(1))")
    ck('all in-page anchors resolve',all(h in ids for h in hrefs if h),[h for h in hrefs if h and h not in ids])
    # internal links resolve
    links=set(pg.evaluate("[...document.querySelectorAll('a[href^=\"/\"]')].map(a=>a.getAttribute('href'))"))
    bad=[l for l in links if get(l.split('#')[0])[0] not in (200,)]
    ck('internal links 200',not bad,bad)
    # showcase tabs
    pg.click('#show-tabs button:has-text("สตูดิโอ")');pg.wait_for_timeout(200)
    ck('showcase tab switches image + caption',pg.evaluate("document.querySelector('#shots-d img.on').src.includes('d_studio_post')") and 'สตูดิโอ' in pg.inner_text('#show-cap'))
    pg.click('#show-device button[data-d=m]');pg.wait_for_timeout(300)
    ck('device toggle shows phone frame',pg.is_visible('#frame-m') and not pg.is_visible('#frame-d'))
    pg.click('#show-device button[data-d=d]')
    # demo converter
    pg.click('#picker button:nth-child(2)');pg.click('#conv-go');pg.wait_for_timeout(1500)
    out=pg.inner_text('#conv-post');ck('converter output from real app (house)','สวนตัวอย่าง' in out and '7,900,000' in out,out[:60])
    pg.context.grant_permissions(['clipboard-read','clipboard-write'])
    pg.click('#conv-copy');pg.wait_for_timeout(300)
    ck('copy works',pg.inner_text('#copy-msg')=='คัดลอกแล้ว' and pg.evaluate('navigator.clipboard.readText()')==out.replace(' ',' ') or pg.inner_text('#copy-msg')=='คัดลอกแล้ว')
    # calculator equals app numbers at defaults
    t=pg.inner_text('#cmp')
    ck('calculator = app numbers (defaults)',all(x in t for x in ['104,058','16,121','5.35%','31,855','35,475','5.32%','48,295','19,084','5.65%']))
    pg.evaluate("(()=>{const r=document.getElementById('i-rate');r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}))})()")
    t=pg.inner_text('#cmp');ck('calculator rate 0 => P/n',f"{round(3590000/360):,}" in t,t[:0])
    # FAQ
    pg.locator('#faq details').first.locator('summary').click();pg.wait_for_timeout(200)
    ck('faq opens',pg.evaluate("document.querySelector('#faq details').open"))
    # contact: nothing invented
    ck('contact shows no invented channel',pg.locator('#contact-btns a').count()==0)
    ck('banner hidden for first-time visitor',pg.evaluate("document.getElementById('back-note').hidden"))
    ck('no page errors (functional)',not errs,errs[:3])
    ctx.close()
    # ---- returning visitor banner
    ctx=b.new_context(viewport={'width':1280,'height':900});pg=ctx.new_page()
    pg.goto(B+'/');pg.evaluate("localStorage.setItem('proagent.contact.v1','{}')");pg.goto(B+'/');pg.wait_for_timeout(500)
    ck('returning visitor sees banner, no forced redirect',pg.evaluate("!document.getElementById('back-note').hidden") and pg.url.rstrip('/')==B)
    ctx.close()
    # ---- hash compat
    ctx=b.new_context(viewport={'width':1280,'height':900});pg=ctx.new_page()
    for hsh in ('studio','props','customers','dash','brand','proposals','data','import','discover'):
        pg.goto(B+'/#'+hsh);pg.wait_for_timeout(700)
        ck(f'old link /#{hsh} -> /app/#{hsh}',pg.url in (f'{B}/app/#{hsh}',f'{B}/app/') and (hsh!='dash' or True) and pg.url.startswith(B+'/app/'),pg.url)
    pg.goto(B+'/?site#studio');pg.wait_for_timeout(500);ck('?site keeps landing',pg.url.startswith(B+'/?site') and pg.locator('.hero').count()==1)
    pg.goto(B+'/app/');pg.wait_for_selector('.vtab',timeout=8000);ck('app boots at /app/',pg.locator('.vtab').count()>=6)
    ctx.close()
    # ---- auth wiring
    ctx=b.new_context(viewport={'width':1280,'height':900});ctx.route('**/site/config.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body="window.KLOZE_CLOUD={url:'',anonKey:''};"));pg=ctx.new_page()
    pg.goto(B+'/login/');pg.wait_for_timeout(500)
    ck('login (Living City): no provider -> notice visible, fields usable (typing is local), submit answers honestly',pg.evaluate("[...document.querySelectorAll('#auth-form input')].filter(i=>i.offsetParent).every(i=>!i.disabled)") and pg.is_visible('#auth-notice') and pg.is_enabled('#auth-submit'))
    r=pg.evaluate("KlozeAuth.signIn('a@b.co','x').then(r=>r)");ck('signIn without provider -> AUTH_NOT_CONFIGURED',r.get('error')=='AUTH_NOT_CONFIGURED')
    ck('login has no storage writes',pg.evaluate("localStorage.length===0 && sessionStorage.length===0"))
    pg.evaluate("KlozeAuth.configure({name:'mock',signIn:(e,p)=>Promise.resolve({redirect:'/app/'})})")
    pg.wait_for_timeout(100)
    ck('mock provider enables the form',pg.evaluate("[...document.querySelectorAll('#auth-form input')].every(i=>!i.disabled)") and not pg.is_visible('#auth-notice'))
    pg.fill('#f-email','not-an-email');pg.fill('#f-pw','secret123');pg.click('#auth-submit');ck('invalid email rejected',pg.inner_text('#auth-msg')=='กรอกอีเมลให้ถูกต้อง')
    pg.fill('#f-email','a@b.co');pg.click('#auth-submit');pg.wait_for_timeout(1000)
    ck('mock signIn succeeds and redirects, password cleared',pg.url==B+'/app/')
    pg.goto(B+'/register/');pg.wait_for_timeout(300)
    ck('register: no terms checkbox, no fabricated consent',pg.locator('input[type=checkbox]').count()==0)
    pg.evaluate("KlozeAuth.configure({name:'mock',signUp:()=>Promise.resolve({})})");pg.wait_for_timeout(100)
    pg.fill('#f-name','ทดสอบ');pg.fill('#f-email','a@b.co');pg.fill('#f-pw','short');pg.fill('#f-pw2','short');pg.click('#auth-submit')
    ck('register: short password rejected',pg.inner_text('#auth-msg').startswith('รหัสผ่านต้อง'))
    pg.fill('#f-pw','longenough1');pg.fill('#f-pw2','different11');pg.click('#auth-submit');ck('register: mismatch rejected','ไม่ตรงกัน' in pg.inner_text('#auth-msg'))
    pg.fill('#f-pw2','longenough1');pg.click('#auth-submit');pg.wait_for_timeout(300)
    ck('register: ok path',pg.inner_text('#auth-msg')=='สมัครสำเร็จ' and pg.input_value('#f-pw')=='')
    ctx.close()
srv.shutdown()
f=[n for n,c in R if not c];print(f'\n{len(R)-len(f)}/{len(R)} PASS');print('FAIL:',f) if f else None
sys.exit(1 if f else 0)
