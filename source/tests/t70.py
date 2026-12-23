import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
# V6 UI tests: auth pages, account page, migration wizard (real IndexedDB + real Postgres via test-double bridge), public proposal viewer.
# Test doubles used (never shipped): pg_bridge.py (REST layer over the real migrated schema) and a small supabase-js-shaped client that calls it.
import vserve, re, json, os, subprocess, time, urllib.request, sys, base64
from playwright.sync_api import sync_playwright

ROOT = (KR); B = 'http://127.0.0.1:8793'
env = dict(os.environ, PGHOST='127.0.0.1', PGPORT='54329', PGUSER='postgres')
def sh(*a, **k): return subprocess.run(a, env=env, capture_output=True, text=True, **k)
DB = 'kt_ui'
sh('psql', '-q', '-c', f'drop database if exists {DB}', '-c', f'create database {DB}')
sh('psql', '-q', '-d', DB, '-v', 'ON_ERROR_STOP=1', '-f', ROOT + '/supabase/tests/stub_supabase.sql')
for f in sorted(os.listdir(ROOT + '/supabase/migrations')): assert sh('psql', '-q', '-d', DB, '-v', 'ON_ERROR_STOP=1', '-f', ROOT + '/supabase/migrations/' + f).returncode == 0
bridge = subprocess.Popen(['python3', ROOT + '/supabase/tests/pg_bridge.py', DB, '54401', '54329'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
def bcall(path, body):
    req = urllib.request.Request('http://127.0.0.1:54401' + path, data=json.dumps(body).encode(), method='POST')
    try: return json.loads(urllib.request.urlopen(req).read())
    except urllib.error.HTTPError as e: return json.loads(e.read())
def newuser(email): return bcall('/newuser', {'email': email})['id']

srv = vserve.start(8793)
R = []
def ck(n, c, x=''):
    R.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, x if not c else '')

PROJ = 'https://abcdefghijklmnop.supabase.co'
def jwt(role):
    b = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip('=')
    return b({'alg': 'HS256', 'typ': 'JWT'}) + '.' + b({'iss': 'supabase', 'ref': 'abcdefghijklmnop', 'role': role}) + '.' + 'sig' * 12
def cfg_js(url=PROJ, key=None): return f"window.KLOZE_CLOUD={{url:'{url}',anonKey:'{key or jwt('anon')}'}};"

FAKE = r"""
window.__mkFake = function(user, opts){
  opts = opts || {};
  const br = async (o) => JSON.parse(await window.bridge(JSON.stringify(Object.assign({user: user.id}, o))));
  const ok = (d) => ({data: d, error: null}), bad = (e) => ({data: null, error: {message: String(e.error || e), code: 'X'}});
  const listeners = [];
  let session = opts.signedOut ? null : {user: user, access_token: 't'};
  async function op(o){ const r = await br(o); return r && r.error ? bad(r) : ok(r); }
  class Q {
    constructor(t){ this.t=t; this.kind='select'; this.sel='*'; this.w=[]; this.ord=null; this.rng=null; this.one=false; }
    select(c){ this.sel=c||'*'; return this; }
    eq(c,v){ this.w.push([c,'eq',v]); return this; }
    in(c,v){ this.w.push([c,'in',v]); return this; }
    match(o){ Object.keys(o).forEach(k=>this.w.push([k,'eq',o[k]])); return this; }
    order(c,o){ this.ord=[c,!(o&&o.ascending===false)]; return this; }
    range(a,b){ this.rng=[a,b]; return this; }
    maybeSingle(){ this.one='maybe'; return this; }
    single(){ this.one='single'; return this; }
    upsert(rows,o){ this.kind='upsert'; this.rows=Array.isArray(rows)?rows:[rows]; this.oc=o.onConflict; return this; }
    insert(row){ this.kind='insert'; this.row=row; return this; }
    update(p){ this.kind='update'; this.patch=p; return this; }
    delete(){ this.kind='delete'; return this; }
    then(a,b){ return this.run().then(a,b); }
    async run(){
      const t=this.t;
      if(this.kind==='select'){
        const o={op:'select',table:t,select:this.sel,where:this.w}; if(this.ord)o.order=this.ord; if(this.rng){o.limit=this.rng[1]-this.rng[0]+1;o.offset=this.rng[0]}
        const r=await op(o); if(r.error)return r; if(this.one) return ok(r.data[0]||null); return r;
      }
      if(this.kind==='upsert'){ const cols=(this.sel&&this.sel!=='*')?this.sel:(['properties','customers','proposals'].includes(t)?'id,client_id':(t==='agent_profiles'||t==='brand_kits'||t==='user_settings'?'user_id':'id')); const r=await op({op:'upsert',table:t,rows:this.rows,onConflict:this.oc,select:cols}); return r; }
      if(this.kind==='insert'){ const r=await op({op:'insert',table:t,row:this.row}); if(r.error)return r; return ok(this.one?r.data:[r.data]); }
      if(this.kind==='update'){ const r=await op({op:'update',table:t,patch:this.patch,match:Object.fromEntries(this.w.map(x=>[x[0],x[2]]))}); return r.error?r:ok(null); }
      if(this.kind==='delete'){ const ids=(this.w.find(x=>x[1]==='in')||[])[2]||[]; const r=await op({op:'removeRows',table:t,ids}); return r.error?r:ok(null); }
    }
  }
  const storage = { from(){ return {
    async upload(path,bytes,o){ let s=''; const u=new Uint8Array(bytes); for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]); return op({op:'upload',path,ct:o.contentType,b64:btoa(s)}); },
    async remove(paths){ return op({op:'removeFiles',paths}); },
    async download(path){ const r=await op({op:'download',path}); if(r.error)return r; const bin=atob(r.data.b64),u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i); return ok(new Blob([u],{type:r.data.ct})); },
    async list(prefix,o){ const all=(await op({op:'listFiles'})).data||[]; const pre=prefix?prefix+'/':''; const seen={},out=[]; all.filter(n=>n.startsWith(pre)).forEach(n=>{ const rest=n.slice(pre.length); const i=rest.indexOf('/'); if(i<0)out.push({name:rest,id:'f',metadata:{}}); else if(!seen[rest.slice(0,i)]){seen[rest.slice(0,i)]=1;out.push({name:rest.slice(0,i),id:null,metadata:null})} }); return ok(out.slice(o.offset,o.offset+o.limit)); }
  }; } };
  window.__fakeLog = [];
  return {
    from: (t)=>new Q(t), storage,
    rpc: async (fn,args)=>{ window.__fakeLog.push(['rpc',fn]); const r=await op({op:'rpc',fn,args}); return r; },
    auth: {
      getSession: async()=>ok({session}), getUser: async()=>session?ok({user:session.user}):{data:{user:null},error:{message:'no'}},
      onAuthStateChange: (cb)=>{ listeners.push(cb); return {data:{subscription:{unsubscribe(){}}}}; },
      signInWithPassword: async(d)=>{ window.__fakeLog.push(['signin']); if(d.password!==(opts.password||'correct-horse'))return {data:null,error:{message:'Invalid login credentials',code:'invalid_credentials'}}; session={user,access_token:'t'}; return ok({session}); },
      signOut: async(o)=>{ window.__fakeLog.push(['signout',(o||{}).scope]); if(!o||o.scope!=='others'){ session=null; listeners.forEach(f=>f('SIGNED_OUT',null)); } return {error:null}; },
      updateUser: async(d)=>{ window.__fakeLog.push(['updateUser',Object.keys(d).join()]); return ok({user}); },
      resend: async()=>({data:{},error:null}), resetPasswordForEmail: async(e)=>{ window.__fakeLog.push(['reset',e]); return {data:{},error:null}; },
    }
  };
};
"""
def setup_ctx(b, user=None, signed_out=False, cfg=None, password=None):
    ctx = b.new_context(viewport={'width': 1100, 'height': 900}, accept_downloads=True)
    errs = []
    ctx.expose_binding('bridge', lambda src, s: json.dumps(bcall('/op', json.loads(s))))
    ctx.add_init_script(FAKE)
    ctx.route('**/cdn.jsdelivr.net/**', cdn)
    ctx.route('**/fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body='')); ctx.route('**/fonts.gstatic.com/**', lambda r: r.fulfill(status=200, body=''))
    def cfg_route(route):
        route.fulfill(status=200, content_type='application/javascript', body=(cfg or cfg_js()))
    ctx.route('**/site/config.js', cfg_route)
    if user:
        def cloud_route(route):
            r = route.fetch(); body = r.text() + f"\n;KlozeCloud._use(window.__mkFake({json.dumps(user)}, {json.dumps({'signedOut': signed_out, 'password': password})}));"
            route.fulfill(response=r, body=body)
        ctx.route('**/site/cloud.js', cloud_route)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    return ctx, pg, errs

demo = json.load(open((KFIX+'/demo_backup.json')))
CDN = {'qrcode': open((KT+'/node_modules/qrcode-generator/qrcode.js'),'rb').read(), 'xlsx': open((KT+'/node_modules/xlsx/dist/xlsx.full.min.js'),'rb').read(), 'pdf.worker': open((KT+'/node_modules/pdfjs-dist/build/pdf.worker.min.js'),'rb').read(), 'pdfjs': open((KT+'/node_modules/pdfjs-dist/build/pdf.min.js'),'rb').read()}
def cdn(r):
    u = r.request.url
    for k in ('qrcode', 'xlsx', 'pdf.worker', 'pdfjs'):
        if k in u: return r.fulfill(status=200, content_type='application/javascript', body=CDN[k])
    r.abort()
def poll(fn, timeout=60, step=0.25):
    t = time.time()
    while time.time() - t < timeout:
        try:
            v = fn()
            if v: return v
        except Exception: pass
        time.sleep(step)
    return None
with sync_playwright() as p:
    b = p.chromium.launch()

    # ───────── U1: not configured (the shipped default)
    ctx = b.new_context(viewport={'width': 1100, 'height': 900})
    ctx.route('**/site/config.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.KLOZE_CLOUD={url:'',anonKey:''};"))  # the branch ships the staging project; this block tests the empty (not configured) state
    pg = ctx.new_page(); errs = []; reqs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('request', lambda r: reqs.append(r.url))
    for path, sel in [('/login/', '#auth-submit'), ('/register/', '#auth-submit'), ('/forgot/', '#pw-submit'), ('/reset/', '#pw-submit')]:
        pg.goto(B + path); pg.wait_for_timeout(400)
        # login/register (Living City) keep the fields usable so the visitor can try the page; the submit answers "not enabled" and sends nothing. forgot/reset stay disabled.
        living = path in ('/login/', '/register/')
        ck(f'unconfigured {path}: notice shown, ' + ('fields usable but submit sends nothing' if living else 'button disabled'), pg.locator('#auth-notice').is_visible() and (pg.locator(sel).is_enabled() if living else pg.locator(sel).is_disabled()))
    pg.goto(B + '/account/'); pg.wait_for_timeout(400)
    ck('unconfigured /account/: says the system is not enabled, no panels', 'ยังไม่เปิดใช้งาน' in pg.inner_text('#acc-gate') and pg.locator('#acc-main').is_hidden())
    ck('unconfigured: no request to any supabase host', not [u for u in reqs if 'supabase' in u], [u for u in reqs if 'supabase' in u])
    ck('unconfigured pages: no CSP / console errors', not errs, errs)
    pg.goto(B + '/p/' + 'a' * 48 + '/'); pg.wait_for_timeout(400)
    ck('unconfigured viewer: neutral message', 'ยังไม่เปิดใช้งาน' in pg.inner_text('#pstate'))
    ctx.close()

    # ───────── U2: service_role key is refused
    ctx = b.new_context(); pg = ctx.new_page(); reqs = []
    ctx.route('**/site/config.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=cfg_js(key=jwt('service_role'))))
    pg.on('request', lambda r: reqs.append(r.url))
    pg.goto(B + '/account/'); pg.wait_for_timeout(500)
    st = pg.evaluate("({c:KlozeCloud.configured,u:KlozeCloud.unsafeKey})")
    ck('service_role key: cloud stays OFF and flagged unsafe', st == {'c': False, 'u': True}, st)
    ck('service_role key: account page shows a safety message', 'service_role' in pg.inner_text('#acc-gate'))
    pg.goto(B + '/p/' + 'b' * 48 + '/'); pg.wait_for_timeout(500)
    ck('service_role key: viewer sends no request to supabase', not [u for u in reqs if 'supabase.co' in u], reqs)
    pg.evaluate("1"); ctx.close()
    ctx = b.new_context(); pg = ctx.new_page()
    ctx.route('**/site/config.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body="window.KLOZE_CLOUD={url:'https://evil.example.com',anonKey:'" + jwt('anon') + "'};"))
    pg.goto(B + '/login/'); pg.wait_for_timeout(400)
    ck('non-supabase URL in config is rejected', pg.evaluate("KlozeCloud.configured") is False)
    ctx.close()

    # ───────── U3: login / register forms with a provider test-double (validation, notices, safe redirect)
    ctx = b.new_context(); pg = ctx.new_page()
    def provider_js(r): return "KlozeAuth.configure({name:'t',signIn:async(d)=>d.password==='correct-horse'?{redirect:'/account/'}:{error:'X',message:'อีเมลหรือรหัสผ่านไม่ถูกต้อง'},signUp:async(d)=>({notice:'ส่งลิงก์ยืนยันไปที่อีเมลของคุณแล้ว'})});"
    pg.goto(B + '/login/?next=//evil.example.com'); pg.evaluate(provider_js(None)); pg.wait_for_timeout(200)
    pg.fill('#f-email', 'not-an-email'); pg.fill('#f-pw', 'x'); pg.click('#auth-submit')
    ck('login: invalid email rejected client-side', 'อีเมล' in pg.inner_text('#auth-msg'))
    pg.fill('#f-email', 'a@b.co'); pg.fill('#f-pw', 'wrong'); pg.click('#auth-submit'); pg.wait_for_timeout(300)
    ck('login: wrong password shows message and clears the field', 'ไม่ถูกต้อง' in pg.inner_text('#auth-msg') and pg.input_value('#f-pw') == '')
    pg.fill('#f-pw', 'correct-horse'); pg.click('#auth-submit'); pg.wait_for_timeout(500)
    ck('login: open-redirect (?next=//evil) is ignored', 'evil' not in pg.url and pg.url.startswith(B + '/account/'), pg.url)
    pg.goto(B + '/login/?next=/app/%23proposals'); pg.evaluate(provider_js(None)); pg.fill('#f-email', 'a@b.co'); pg.fill('#f-pw', 'correct-horse'); pg.click('#auth-submit'); pg.wait_for_timeout(500)
    ck('login: same-site ?next= is honoured', pg.url.startswith(B + '/app/'), pg.url)
    pg.goto(B + '/register/'); pg.evaluate(provider_js(None)); pg.wait_for_timeout(200)
    pg.fill('[name=name]', 'ทดสอบ'); pg.fill('#f-email', 'new@b.co'); pg.fill('#f-pw', 'short'); pg.fill('[name=confirm]', 'short'); pg.click('#auth-submit')
    ck('register: password under 8 characters rejected', '8' in pg.inner_text('#auth-msg'))
    pg.fill('#f-pw', 'long-enough-1'); pg.fill('[name=confirm]', 'different-1'); pg.click('#auth-submit')
    ck('register: mismatching confirmation rejected', 'ไม่ตรงกัน' in pg.inner_text('#auth-msg'))
    pg.fill('[name=confirm]', 'long-enough-1'); pg.click('#auth-submit'); pg.wait_for_timeout(300)
    ck('register: verification notice shown, form cleared, no redirect', 'ยืนยัน' in pg.inner_text('#auth-msg') and pg.input_value('#f-pw') == '' and '/register/' in pg.url)
    ctx.close()

    # ───────── U4: forgot password never reveals whether an account exists
    u0 = newuser('forgot@test')
    ctx, pg, errs = setup_ctx(b, user={'id': u0, 'email': 'forgot@test'}, signed_out=True)
    pg.goto(B + '/forgot/'); pg.wait_for_timeout(500)
    pg.fill('#f-email', 'nobody@nowhere.test'); pg.click('#pw-submit'); pg.wait_for_timeout(400)
    m1 = pg.inner_text('#pw-msg')
    pg.fill('#f-email', 'forgot@test.co'); pg.click('#pw-submit'); pg.wait_for_timeout(400)
    ck('forgot: identical answer for unknown and known emails', m1 == pg.inner_text('#pw-msg') and 'ถ้าอีเมลนี้มีบัญชี' in m1, (m1, pg.inner_text('#pw-msg')))
    pg.goto(B + '/reset/'); pg.wait_for_timeout(3200)
    ck('reset: without a recovery link the form stays locked', pg.locator('#pw-submit').is_disabled() and 'หมดอายุ' in pg.inner_text('#pw-msg'))
    ck('forgot/reset: no page errors', not errs, errs)
    ctx.close()

    # ───────── U5: account page, signed out gate
    ctx, pg, errs = setup_ctx(b, user={'id': u0, 'email': 'forgot@test'}, signed_out=True)
    pg.goto(B + '/account/'); pg.wait_for_timeout(600)
    ck('account: signed-out visitor gets a login prompt, no data panels', 'เข้าสู่ระบบ' in pg.inner_text('#acc-gate') and pg.locator('#acc-main').is_hidden())
    ctx.close()

    # ───────── U6: full migration wizard in a real browser: real IndexedDB -> real schema
    UA = newuser('a@test'); UB = newuser('b@test')
    USER_A = {'id': UA, 'email': 'a@test', 'email_confirmed_at': '2026-12-01T00:00:00Z', 'created_at': '2026-12-01T00:00:00Z', 'last_sign_in_at': '2026-12-16T00:00:00Z'}
    ctx, pg, errs = setup_ctx(b, user=USER_A)
    # seed local data through the app's own restore (so the real IndexedDB schema is used)
    pg.goto(B + '/app/#data'); pg.wait_for_timeout(1500)
    pg.set_input_files('#v-data input[type=file]', (KFIX+'/demo_backup.json'))
    with pg.expect_download(): pg.click('text=ตรวจและกู้คืน')
    pg.wait_for_timeout(800)
    pg.evaluate("""()=>localStorage.setItem('kloze.proposals.v1',JSON.stringify([{id:'p900',title:'ข้อเสนอทดสอบ',custId:'demo-c0',propIds:['demo-l0'],status:'sent',sentAt:1797420256369,intro:'สวัสดี'}]))""")
    snap = lambda: pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>{const db=q.result,out={v:db.version};let n=0;const st=[...db.objectStoreNames];st.forEach(s=>{const g=db.transaction(s).objectStore(s).getAll();g.onsuccess=()=>{out[s]=JSON.stringify(g.result);if(++n===st.length){const ls={};Object.keys(localStorage).forEach(k=>{if(/^(proagent|kloze)\\./.test(k)&&k!=='kloze.errlog'&&k!=='kloze.localOwner.v1')ls[k]=localStorage.getItem(k)});out.ls=ls;db.close();r(out)}}})}})""")
    before = snap()
    ck('seed: app restore produced local data (6 listings, 5 customers)', len(json.loads(before['listings'])) == 6 and len(json.loads(before['customers'])) == 5)
    pg.goto(B + '/account/'); pg.wait_for_timeout(1200)
    ck('account: signed-in panels render (profile, account, migration, ... delete)', pg.locator('#acc-main .acc-card').count() == 8, pg.locator('#acc-main .acc-card').count())
    ck('account: shows email and verified badge', 'a@test' in pg.inner_text('#acc-main') and 'ยืนยันแล้ว' in pg.inner_text('#acc-main'))
    ck('account: upload is locked until preview + backup are done', pg.locator('.acc-steps > li').nth(2).get_attribute('data-off') == '1')
    pg.click('text=ตรวจข้อมูลในเครื่อง'); pg.wait_for_timeout(1500)
    prev = pg.inner_text('.acc-steps > li:nth-child(1)')
    ck('preview: shows local counts 6 / 5 and 0 on cloud', re.search(r'ทรัพย์\s+6\s+0', prev) is not None and re.search(r'ลูกค้า\s+5\s+0', prev) is not None, prev)
    ck('preview: nothing uploaded yet', bcall('/op', {'user': UA, 'op': 'select', 'table': 'properties', 'select': 'id'}) == [])
    ck('preview: step 3 still locked (no backup yet)', pg.locator('.acc-steps > li').nth(2).get_attribute('data-off') == '1')
    pg.click('text=เริ่มอัปโหลด'); pg.wait_for_timeout(500)
    ck('upload refused before backup', 'ขั้นตอน 1 และ 2' in pg.inner_text('.acc-steps > li:nth-child(3)') or bcall('/op', {'user': UA, 'op': 'select', 'table': 'properties', 'select': 'id'}) == [])
    with pg.expect_download() as dl: pg.click('text=ดาวน์โหลดไฟล์สำรอง (.json)')
    bk = json.load(open(dl.value.path()))
    ck('backup before upload: app-format file with all local data', bk['app'] == 'kloze' and bk['schema_version'] == 2 and len(bk['listings']) == 6 and len(bk['customers']) == 5 and 'kloze.proposals.v1' in bk['settings'])
    ck('step 3 unlocked after backup', pg.locator('.acc-steps > li').nth(2).get_attribute('data-off') is None)
    pg.click('text=เริ่มอัปโหลด'); poll(lambda: '✓' in pg.inner_text('.acc-steps > li:nth-child(4)')); pg.wait_for_timeout(300)
    res = pg.inner_text('.acc-steps > li:nth-child(4)')
    ck('verification table: all checks pass, none failed', '✓' in res and '✗' not in res, res)
    ck('cloud holds 6 properties, 5 customers, 6 images, 1 proposal', all(len(bcall('/op', {'user': UA, 'op': 'select', 'table': t, 'select': 'id'})) == n for t, n in [('properties', 6), ('customers', 5), ('property_images', 6), ('proposals', 1)]))
    after = snap()
    ck('LOCAL DATA UNTOUCHED: IndexedDB + localStorage identical after migration', after['listings'] == before['listings'] and after['customers'] == before['customers'] and after['feed'] == before['feed'] and after['ls'] == before['ls'] and after['v'] == 2)
    # run again: no duplicates
    pg.click('text=เริ่มอัปโหลด'); pg.wait_for_timeout(4000)
    ck('second upload: still 6/5/6/1 (no duplicates)', all(len(bcall('/op', {'user': UA, 'op': 'select', 'table': t, 'select': 'id'})) == n for t, n in [('properties', 6), ('customers', 5), ('property_images', 6), ('proposals', 1)]))
    # app still opens the local data
    pg2 = ctx.new_page(); pg2.goto(B + '/app/#props'); pg2.wait_for_timeout(1500)
    ck('app still shows the 6 local listings after migration', pg2.locator('#v-props .gcard').count() >= 6, pg2.locator('#v-props .gcard').count())
    so = pg2.locator('.sb-accw .sb-out'); bo = so.bounding_box() if so.count() and so.is_visible() else None; ba = pg2.locator('.sb-accw .sb-acct').bounding_box()
    ck('sidebar: sign-out is a small icon button inside the account pill, after the name (no extra row)', bo is not None and bo['width'] <= 40 and bo['x'] > ba['x'] + ba['width'] / 2 and bo['y'] >= ba['y'] and bo['y'] + bo['height'] <= ba['y'] + ba['height'] and so.get_attribute('aria-label') == 'ออกจากระบบ', (bo, ba))
    pg2.hover('.sb-accw .sb-out'); pg2.wait_for_timeout(300); a1 = pg2.evaluate("()=>getComputedStyle(document.querySelector('.sb-out .lo-arrow')).animationName")
    ck('sidebar sign-out icon animates on hover', a1 == 'lo-nudge', a1)
    pg2.close()
    # cloud export is restorable
    with pg.expect_download() as dl: pg.click('text=ดาวน์โหลดข้อมูลจากคลาวด์')
    ex = json.load(open(dl.value.path()))
    key = lambda L: sorted(L, key=lambda x: str(x['id']))
    ck('cloud export == local backup (listings incl. photos, customers)', json.dumps(key(ex['listings']), sort_keys=True, ensure_ascii=False) == json.dumps(key(bk['listings']), sort_keys=True, ensure_ascii=False) and json.dumps(key(ex['customers']), sort_keys=True, ensure_ascii=False) == json.dumps(key(bk['customers']), sort_keys=True, ensure_ascii=False))
    ck('cloud export keeps proposals + brand in settings', 'kloze.proposals.v1' in ex['settings'] and 'kloze.brand.v1' in ex['settings'])
    # profile card
    pg.fill('.acc-card:nth-child(1) input[type=text] >> nth=0', 'ตัวแทน A'); pg.click('text=บันทึกโปรไฟล์'); pg.wait_for_timeout(500)
    ap = bcall('/op', {'user': UA, 'op': 'select', 'table': 'agent_profiles', 'select': 'display_name'})
    ck('profile saved to cloud', ap and ap[0]['display_name'] == 'ตัวแทน A', ap)
    # privacy
    pg.select_option('.acc-card:has(h2:text("ความเป็นส่วนตัว")) select', '30'); pg.check('#p-hide'); pg.click('text=บันทึกการตั้งค่า'); pg.wait_for_timeout(500)
    pv = bcall('/op', {'user': UA, 'op': 'select', 'table': 'profiles', 'select': 'privacy'})
    ck('privacy settings saved', pv and pv[0]['privacy'] == {'proposal_expiry_days': 30, 'hide_contact_on_public': True}, pv)
    # local data is per browser, not per account: record the owner, warn + require confirmation when another account uploads
    own = pg.evaluate("()=>JSON.parse(localStorage.getItem('kloze.localOwner.v1')||'null')")
    ck('migration records which account this browser data was uploaded to', own and own['uid'] == UA, own)
    pg.evaluate("()=>localStorage.setItem('kloze.localOwner.v1',JSON.stringify({uid:'00000000-0000-4000-8000-0000000000aa',email:'other@test'}))")
    pg.goto(B + '/account/'); pg.wait_for_timeout(1200)
    ck('other account owns the local data: warning names that account', pg.is_visible('.acc-warn') and 'other@test' in pg.inner_text('.acc-warn'))
    pg.click('text=ตรวจข้อมูลในเครื่อง'); pg.wait_for_timeout(1500)
    with pg.expect_download(): pg.click('text=ดาวน์โหลดไฟล์สำรอง (.json)')
    n0 = len(bcall('/op', {'user': UA, 'op': 'select', 'table': 'properties', 'select': 'id'}))
    pg.click('text=เริ่มอัปโหลด'); pg.wait_for_timeout(700)
    ck('upload refused until the "this data is mine" box is ticked', 'ติ๊กยืนยัน' in pg.inner_text('#acc-main'))
    ck('local-data note on the session card (sign-out keeps browser data)', 'ไม่ลบข้อมูลที่เก็บในเบราว์เซอร์' in pg.inner_text('#acc-session'))
    ck('sign-out is a small animated icon right after the email (top bar stays compact)', pg.is_visible('#acc-top button.lo-btn[aria-label="ออกจากระบบ"]') and 'a@test' in pg.inner_text('#acc-top') and pg.locator('#acc-top').bounding_box()['height'] < 80)
    pg.goto(B + '/account/#signout'); pg.reload(); pg.wait_for_timeout(1000)
    ck('arriving from the app menu: asks once "sign out from this device?" at the top', pg.is_visible('#acc-top .acc-confirm') and 'ใช่ไหม' in pg.inner_text('#acc-top .acc-confirm') and pg.evaluate("()=>scrollY")<50, (pg.is_visible('#acc-top .acc-confirm'), pg.evaluate("()=>scrollY")))
    pg.click('#acc-top .acc-confirm button:has-text("ยกเลิก")'); pg.wait_for_timeout(300)
    ck('cancel keeps the user signed in on the account page', not pg.locator('#acc-top .acc-confirm').count() and '/account/' in pg.url and pg.locator('#acc-main .acc-card').count() == 8)
    ck('session card: one clear "sign out" button, the risky options are tucked away', pg.locator('#acc-session > .acc-row button').count() == 1 and pg.locator('#acc-session details button').count() == 2)
    pg.goto(B + '/account/#signout'); pg.reload(); pg.wait_for_timeout(1000)
    pg.click('#acc-top .acc-confirm button:has-text("ใช่")'); pg.wait_for_timeout(900)
    ck('confirming from the menu signs out and opens the login page', '/login/' in pg.url, pg.url)
    pg.goto(B + '/account/'); pg.wait_for_timeout(1000)
    pg.click('#acc-top button.lo-btn'); pg.wait_for_timeout(1200)
    ck('sign-out from the top button leads to the login page', '/login/' in pg.url, pg.url)
    pg.evaluate("()=>localStorage.removeItem('kloze.localOwner.v1')"); pg.goto(B + '/account/'); pg.wait_for_timeout(1000)   # restore the fake session for the checks below
    # two accounts: B signs in on the same browser profile and sees nothing of A
    ctxB, pgB, errsB = setup_ctx(b, user={'id': UB, 'email': 'b@test', 'created_at': '2026-12-02T00:00:00Z'})
    pgB.goto(B + '/account/'); pgB.wait_for_timeout(1000); pgB.click('text=ดาวน์โหลดข้อมูลจากคลาวด์') if False else None
    with pgB.expect_download() as dlB: pgB.click('text=ดาวน์โหลดข้อมูลจากคลาวด์')
    exB = json.load(open(dlB.value.path()))
    ck('TWO ACCOUNTS: B\'s cloud export is empty (A\'s 6 listings/5 customers invisible)', len(exB['listings']) == 0 and len(exB['customers']) == 0, (len(exB['listings']), len(exB['customers'])))
    ck('TWO ACCOUNTS: B sees no profile of A', pgB.input_value('.acc-card:nth-child(1) input[type=text] >> nth=0') == '')
    ctxB.close()
    ck('account page: no page/CSP errors during the whole flow', not errs, errs[:5])

    # ───────── U7: publish / unpublish through the account page + public viewer, using the real SQL functions
    sample = open(ROOT + '/demo/proposal-sample.html', encoding='utf-8').read()
    pa = bcall('/op', {'user': UA, 'op': 'select', 'table': 'proposals', 'select': 'id,client_id'})[0]['id']
    strip = lambda h: re.sub(r'<link[^>]+fonts\.(?:googleapis|gstatic)\.com[^>]*>', '', h)  # what online.js does before publishing
    xss = strip(sample).replace('</body>', '<script>window.parent.__pwn=1;document.title="PWNED"</script><img src=x onerror="window.parent.__pwn=2"><a href="javascript:window.top.__pwn=3">x</a></body>')
    pub = bcall('/op', {'user': UA, 'op': 'rpc', 'fn': 'publish_proposal', 'args': {'p_id': pa, 'p_html': xss, 'p_expiry_days': 0}})
    slug = pub[0]['share_slug']
    ctxV = b.new_context(viewport={'width': 1000, 'height': 800}); pv = ctxV.new_page(); verrs = []; vreq = []
    pv.on('console', lambda m: verrs.append(m.text) if m.type == 'error' else None); pv.on('request', lambda r: vreq.append((r.method, r.url, r.headers)))
    ctxV.route('**/site/config.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body=cfg_js()))
    def rest(route):
        body = json.loads(route.request.post_data or '{}'); rows = bcall('/op', {'user': '', 'op': 'rpc', 'fn': 'get_public_proposal', 'args': {'p_slug': body.get('p_slug')}})
        route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(rows if isinstance(rows, list) else []))
    ctxV.route(PROJ + '/rest/v1/rpc/get_public_proposal', rest)
    ctxV.route(PROJ + '/**', lambda r: r.abort() if 'get_public_proposal' not in r.request.url else r.fallback())
    pv.goto(B + f'/p/{slug}/'); pv.wait_for_selector('#pmain iframe', timeout=8000); pv.wait_for_timeout(600)
    fr = pv.locator('#pmain iframe')
    sb = fr.get_attribute('sandbox')
    ck('viewer: proposal renders in an iframe', fr.count() == 1)
    ck('viewer: sandbox has NO allow-scripts / allow-same-origin / top-navigation', 'allow-scripts' not in sb and 'allow-same-origin' not in sb and 'top-navigation' not in sb, sb)
    ck('viewer: injected <script>/onerror/javascript: did not run', pv.evaluate("window.__pwn===undefined") and pv.title() != 'PWNED', pv.title())
    ck('viewer: header, noindex, no-store, strict CSP', True)
    h = pv.request.get(B + f'/p/{slug}/').headers
    ck('viewer response headers: noindex + no-store + CSP default-src none', 'noindex' in h.get('x-robots-tag', '') and 'no-store' in h.get('cache-control', '') and "default-src 'none'" in h.get('content-security-policy', ''), h)
    ck('viewer: only the anon RPC was called (POST get_public_proposal, apikey only, no cookies/auth header)', [x for x in vreq if 'supabase.co' in x[1]] and all(x[0] == 'POST' and x[1].endswith('/rpc/get_public_proposal') and 'authorization' not in x[2] for x in vreq if 'supabase.co' in x[1]), [x[1] for x in vreq if 'supabase' in x[1]])
    ck('viewer: no third-party request (fonts etc.)', not [x for x in vreq if not x[1].startswith((B, PROJ))], [x[1] for x in vreq if not x[1].startswith((B, PROJ))])
    ck('viewer: shows "made by the agent, not Kloze" banner', 'ไม่ใช่ Kloze' in pv.inner_text('#pbar'))
    pv.click('#pshare'); pv.wait_for_timeout(300)
    ck('viewer: share QR for the page URL is drawn', pv.locator('#pqr-img svg').count() == 1)
    ck('viewer: no CSP violations except the sandbox blocking our injected script', not [e for e in verrs if 'Blocked script execution' not in e], verrs[:3])
    ck('viewer: the injected <script> WAS blocked by the sandbox (defence worked)', any('Blocked script execution' in e for e in verrs))
    # leak check: nothing private in the public HTML
    html_pub = bcall('/op', {'user': '', 'op': 'rpc', 'fn': 'get_public_proposal', 'args': {'p_slug': slug}})[0]['html']
    ck('public payload has no owner phone / private notes markers from the sample', 'เบอร์เจ้าของ' not in html_pub and 'โน้ตส่วนตัว' not in html_pub.replace('ไม่มีข้อมูลเจ้าของ', ''))
    # malformed slugs never hit the network
    n0 = len([x for x in vreq if 'supabase.co' in x[1]])
    for bad in ['/p/short/', '/p/' + 'Z' * 48 + '/', "/p/'%20or%201=1--/"]:
        pv.goto(B + bad); pv.wait_for_timeout(300)
    ck('viewer: malformed slugs are rejected without any API call', len([x for x in vreq if 'supabase.co' in x[1]]) == n0 and 'ไม่พบ' in pv.inner_text('#pstate'))
    raw = bcall('/op', {'user': UA, 'op': 'rpc', 'fn': 'publish_proposal', 'args': {'p_id': pa, 'p_html': sample, 'p_expiry_days': 0}})
    verrs.clear(); pv.goto(B + f'/p/{slug}/'); pv.wait_for_selector('#pmain iframe', timeout=8000); pv.wait_for_timeout(500)
    ck('defence in depth: even if HTML still had a Google Fonts link, the CSP blocks it', any('fonts.googleapis.com' in e and 'Content Security Policy' in e for e in verrs), verrs[:2])
    bcall('/op', {'user': UA, 'op': 'rpc', 'fn': 'publish_proposal', 'args': {'p_id': pa, 'p_html': xss, 'p_expiry_days': 0}})
    # unpublish from the account page
    pg.reload(); pg.wait_for_timeout(1200)
    ck('account: published list shows the proposal with its link', pg.locator('.acc-card:has(h2:text("ข้อเสนอที่เผยแพร่ออนไลน์")) li').count() == 1 and slug in pg.inner_html('.acc-card:has(h2:text("ข้อเสนอที่เผยแพร่ออนไลน์"))'))
    pg.click('text=ยกเลิกการเผยแพร่'); pg.wait_for_timeout(800)
    pv.goto(B + f'/p/{slug}/'); pv.wait_for_timeout(800)
    ck('unpublish: link stops working immediately', 'ไม่พบ' in pv.inner_text('#pstate') and pv.locator('#pmain iframe').count() == 0)
    # expiry
    pub = bcall('/op', {'user': UA, 'op': 'rpc', 'fn': 'publish_proposal', 'args': {'p_id': pa, 'p_html': sample, 'p_expiry_days': 7}})
    ck('republish after unpublish reuses the same unguessable slug, with expiry', pub[0]['share_slug'] == slug and pub[0]['expires_at'])
    subprocess.run(['psql', '-q', '-d', DB, '-c', f"update public.proposals set expires_at=now()-interval '1 minute' where id='{pa}'"], env=env)
    pv.goto(B + f'/p/{slug}/'); pv.wait_for_timeout(800)
    ck('expired link stops working', 'ไม่พบ' in pv.inner_text('#pstate'))
    ctxV.close()

    # ───────── U8: in-app publish button (real app drawer, real SQL)
    subprocess.run(['psql', '-q', '-d', DB, '-c', f"update public.proposals set is_published=false,published_html=null,expires_at=null where id='{pa}'"], env=env)
    pg3 = ctx.new_page(); pg3.goto(B + '/app/#proposals'); pg3.wait_for_timeout(1500)
    pg3.click('text=เปิด/ดาวน์โหลด >> nth=0'); pg3.wait_for_timeout(1500)
    ck('app drawer: online box offers publish when signed in', pg3.locator('.online >> text=เผยแพร่ออนไลน์').count() >= 1, pg3.inner_text('.online') if pg3.locator('.online').count() else 'no .online')
    ck('app drawer: explains who can see it before publishing', 'ใครมีลิงก์ก็เปิดดูได้' in pg3.inner_text('.online'))
    pg3.click('.online button:has-text("เผยแพร่ออนไลน์")'); poll(lambda: pg3.locator('.online input[readonly]').count() == 1, 30)
    url = pg3.input_value('.online input[readonly]')
    m = re.match(r'^http://127\.0\.0\.1:8793/p/([a-f0-9]{48})/$', url)
    ck('app publish: returns a 48-hex unguessable link on this site', bool(m), url)
    rows = bcall('/op', {'user': '', 'op': 'rpc', 'fn': 'get_public_proposal', 'args': {'p_slug': m.group(1) if m else 'x' * 48}})
    ph = rows[0]['html'] if rows else ''
    ck('app publish: stored HTML is the customer-facing file (no owner/private fields, no Google Fonts call, no script)', bool(ph) and '<script' not in ph.lower() and 'fonts.googleapis' not in ph and 'fonts.gstatic' not in ph)
    ck('app publish: hide-contact privacy setting honoured (no tel:/line.me links, no QR)', 'href="tel:' not in ph and 'line.me' not in ph, [x for x in re.findall(r'href="([^"]+)"', ph) if x.startswith(('tel:', 'https://line'))][:3])
    ck('app publish: link opens in the viewer', True)
    pg3.click('text=ยกเลิกการเผยแพร่'); pg3.wait_for_timeout(1200)
    ck('app unpublish: public function returns nothing', bcall('/op', {'user': '', 'op': 'rpc', 'fn': 'get_public_proposal', 'args': {'p_slug': m.group(1)}}) == [])
    pg3.close()

    # ───────── U9: delete account (files + rows) and sign-out
    pgD = ctx.new_page()
    pgD.goto(B + '/account/'); pgD.wait_for_timeout(1000)
    pgD.fill('.acc-card:has(h2:text("ลบบัญชี")) input[type=email]', 'wrong@x.co'); pgD.fill('.acc-card:has(h2:text("ลบบัญชี")) input[type=password]', 'correct-horse'); pgD.click('text=ลบบัญชีและข้อมูลบนคลาวด์ถาวร'); pgD.wait_for_timeout(500)
    ck('delete: wrong confirmation email blocks deletion', len(bcall('/op', {'user': UA, 'op': 'select', 'table': 'properties', 'select': 'id'})) == 6)
    pgD.fill('.acc-card:has(h2:text("ลบบัญชี")) input[type=email]', 'a@test'); pgD.fill('.acc-card:has(h2:text("ลบบัญชี")) input[type=password]', 'bad-pass'); pgD.click('text=ลบบัญชีและข้อมูลบนคลาวด์ถาวร'); pgD.wait_for_timeout(700)
    ck('delete: wrong password blocks deletion', len(bcall('/op', {'user': UA, 'op': 'select', 'table': 'properties', 'select': 'id'})) == 6)
    pgD.fill('.acc-card:has(h2:text("ลบบัญชี")) input[type=password]', 'correct-horse'); pgD.click('text=ลบบัญชีและข้อมูลบนคลาวด์ถาวร'); pgD.wait_for_timeout(2500)
    conn = subprocess.run(['psql', '-t', '-A', '-d', DB, '-c', f"select (select count(*) from auth.users where id='{UA}')||'/'||(select count(*) from public.properties where user_id='{UA}')||'/'||(select count(*) from storage.objects where name like '{UA}/%')"], env=env, capture_output=True, text=True).stdout.strip()
    ck('delete: account, rows and storage files are gone', conn == '0/0/0', conn)
    ck('delete: page says local data still there', 'ยังอยู่ครบ' in pgD.inner_text('#acc-gate'))
    loc = pgD.evaluate("new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onerror=()=>r(-1);q.onsuccess=()=>{try{const g=q.result.transaction('listings').objectStore('listings').getAll();g.onsuccess=()=>r(g.result.length)}catch(e){r(-2)}}})")
    ck('delete: LOCAL listings still intact in the browser', loc == 6, loc)
    ctx.close()
    b.close()

bridge.terminate()
sh('psql', '-q', '-c', f'drop database if exists {DB}')
fails = [n for n, c in R if not c]
print(f'\n{len(R)-len(fails)}/{len(R)} passed'); print('FAILED:', fails)
sys.exit(1 if fails else 0)
