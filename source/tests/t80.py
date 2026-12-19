# V7 Phase A tests: sidebar, floating dock, quick add, menu sheet, motion system, dashboard honesty, a11y, persistence.
import vserve, json, re, time
from ms import *
srv = vserve.start(8796); B = 'http://127.0.0.1:8796'
R = []
def ck(n, c, x=''):
    R.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
def idb(pg):
    return pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>{const db=q.result,out={v:db.version};const st=[...db.objectStoreNames];let n=0;if(!st.length)r(JSON.stringify(out));st.forEach(s=>{const g=db.transaction(s).objectStore(s).getAll();g.onsuccess=()=>{out[s]=g.result.sort((a,b)=>String(a.id).localeCompare(String(b.id)));if(++n===st.length)r(JSON.stringify(out))}})};q.onerror=()=>r('err')})""")
def ls(pg):
    return pg.evaluate("()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k!=='kloze.sidebar'&&k!=='kloze.errlog')o[k]=localStorage.getItem(k)}return JSON.stringify(o)}")
def view(pg): return pg.get_attribute('body', 'data-view')
def poll(fn, t=6, step=.15):
    s = time.time()
    while time.time() - s < t:
        try:
            v = fn()
            if v: return v
        except Exception: pass
        time.sleep(step)
    return False
hosts = set()
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------------- desktop
    ctx = ctx_for(b, 1280, 800); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.on('request', lambda r: hosts.add(re.sub(r'^https?://([^/]+).*', r'\1', r.url)))
    # empty database first: honest empty states
    pg.goto(B + '/app/'); pg.wait_for_timeout(1500)
    d = pg.inner_text('#v-dash')
    ck('empty: dashboard shows no fake stats (all counters 0, empty states)', pg.locator('#v-dash .stat b').all_inner_texts()[:2] == ['0', '0'] and 'ยังไม่มีทรัพย์ในคลัง' in d and 'ยังไม่มีลูกค้า' in d)
    ck('empty: no daily-summary chips invented', pg.locator('#v-dash .hchips li').count() == 0)
    ck('empty: commission card says no data (no invented numbers)', 'ยังไม่มีดีลที่กรอกมูลค่าและค่าคอม' in d)
    ck('empty: charts say they need data', 'กราฟจะขึ้นเมื่อมีทรัพย์ในคลัง' in d)
    seed(pg, B); pg.goto(B + '/app/'); pg.wait_for_timeout(1700)
    before_idb, before_ls = idb(pg), ls(pg)
    # sidebar
    r = pg.evaluate("()=>{const n=document.getElementById('views'),c=getComputedStyle(n),r=n.getBoundingClientRect();return {pos:c.position,l:r.left,w:r.width,vis:c.visibility}}")
    ck('desktop: sidebar fixed at left, 240px+ wide', r['pos'] == 'fixed' and r['l'] < 30 and r['w'] >= 230 and r['vis'] == 'visible', r)
    ck('sidebar keeps all 9 original menu items + data-v routes', pg.eval_on_selector_all('.vtab', 'e=>e.map(x=>x.dataset.v).join()') == 'dash,studio,props,discover,customers,proposals,brand,import,data')
    ck('sidebar item tooltips defined', pg.eval_on_selector_all('.vtab', 'e=>e.every(x=>x.dataset.tip)'))
    ck('content does not sit under the sidebar', pg.evaluate("()=>document.querySelector('#v-dash .bentowrap').getBoundingClientRect().left>=document.getElementById('views').getBoundingClientRect().right"))
    ck('account section links to /account/ (cloud not connected: says local)', pg.get_attribute('.sb-acct', 'href') == '/account/' and 'ข้อมูลอยู่ในเครื่องนี้' in pg.inner_text('.sb-acct'))
    ys = []
    for v in ('props', 'customers', 'dash'):
        pg.click(f'.vtab[data-v={v}]'); pg.wait_for_timeout(450)
        ys.append(pg.evaluate("()=>{const i=document.querySelector('.vind');return [i.style.transform,Math.round(i.offsetHeight)]}"))
        cur = pg.evaluate("v=>[document.querySelector('.vtab[aria-current=page]').dataset.v,document.querySelector('.dk[aria-current=page]')&&document.querySelector('.dk[aria-current=page]').dataset.v,document.body.dataset.view]", v)
        ck(f'nav to {v}: sidebar + dock + body in sync', cur == [v, v, v], cur)
    ck('sidebar indicator slides vertically (translateY, different per item)', len(set(y[0] for y in ys)) == 3 and all('translateY' in y[0] for y in ys) and all(40 <= y[1] <= 56 for y in ys), ys)
    # dock
    ck('dock: 5 frequent views in order + quick add', pg.eval_on_selector_all('.dk[data-v]', 'e=>e.map(x=>x.dataset.v).join()') == 'dash,discover,props,customers,studio' and pg.locator('#dock-add').count() == 1)
    for v in ('customers', 'studio', 'discover', 'props', 'dash'):
        pg.click(f'.dk[data-v={v}]'); pg.wait_for_timeout(400)
        ck(f'dock -> {v}', view(pg) == v and pg.get_attribute(f'.vtab[data-v={v}]', 'aria-current') == 'page')
    pill = pg.evaluate("()=>{const p=document.querySelector('.dk-pill'),b=document.querySelector('.dk[aria-current=page]');return [p.classList.contains('on'),Math.abs(p.offsetWidth-b.offsetWidth)<2,p.style.transform]}")
    ck('dock pill sits behind the active item', pill[0] and pill[1], pill)
    # quick add
    pg.click('#dock-add'); pg.wait_for_timeout(500)
    ck('quick add opens: 4 real actions', pg.locator('.qmenu .q-it:visible').count() == 4 and pg.get_attribute('#dock-add', 'aria-expanded') == 'true')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    ck('Esc closes quick add and returns focus to its button', pg.locator('.qmenu.on').count() == 0 and pg.evaluate("document.activeElement.id") == 'dock-add')
    pg.click('#dock-add'); pg.wait_for_timeout(400); pg.mouse.click(700, 300); pg.wait_for_timeout(400)
    ck('outside click closes quick add', pg.locator('.qmenu.on').count() == 0)
    for label, want in (('ทรัพย์ใหม่', 'studio'), ('ลูกค้าใหม่', 'customers'), ('นำเข้าไฟล์', 'import'), ('ข้อเสนอ', 'proposals')):
        pg.click('.dk[data-v=dash]'); pg.wait_for_timeout(350); pg.click('#dock-add'); pg.wait_for_timeout(450)
        pg.click(f'.qmenu .q-it:has-text("{label}")'); pg.wait_for_timeout(700)
        extra = ''
        if want == 'customers': extra = pg.locator('#v-customers input').count() > 0
        else: extra = True
        ck(f'quick add "{label}" opens {want}', view(pg) == want and extra and pg.locator('.qmenu.on').count() == 0)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(450)
    # collapse
    pg.click('.vtab[data-v=dash]'); pg.wait_for_timeout(300)
    pg.click('#sb-toggle'); pg.wait_for_timeout(600)
    w = pg.evaluate("()=>document.getElementById('views').getBoundingClientRect().width")
    ck('collapse: sidebar narrows to icons, state saved', pg.evaluate("document.body.classList.contains('sb-collapsed')") and w < 90 and pg.evaluate("localStorage.getItem('kloze.sidebar')") == 'collapsed', w)
    ck('collapsed: labels hidden but icon buttons keep accessible names', pg.eval_on_selector_all('.vtab', 'e=>e.every(x=>x.textContent.trim().length>0&&getComputedStyle(x.querySelector("span")).opacity==="0")'))
    pg.hover('.vtab[data-v=props]'); pg.wait_for_timeout(400)
    ck('collapsed: animated tooltip shows label', pg.evaluate("()=>{const t=document.getElementById('ktip');return t.classList.contains('on')&&t.textContent==='ทรัพย์ของฉัน'}"))
    ck('collapsed: content grows into the freed space (no overlap)', pg.evaluate("()=>document.querySelector('#v-dash .bentowrap').getBoundingClientRect().left>=document.getElementById('views').getBoundingClientRect().right"))
    pg.reload(); pg.wait_for_timeout(1200)
    ck('collapsed state survives reload', pg.evaluate("document.body.classList.contains('sb-collapsed')"))
    pg.click('#sb-toggle'); pg.wait_for_timeout(500)
    ck('expand again', not pg.evaluate("document.body.classList.contains('sb-collapsed')") and pg.evaluate("localStorage.getItem('kloze.sidebar')") == 'open')
    # dock never hides content: scroll each view to the end
    bad = []
    for v in ('dash', 'props', 'discover', 'customers', 'proposals', 'brand', 'import', 'data'):
        pg.click(f'.vtab[data-v={v}]'); pg.wait_for_timeout(900)
        pg.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)"); pg.wait_for_timeout(300)
        g = pg.evaluate("""(v)=>{const dk=document.querySelector('.dock').getBoundingClientRect();const root=document.getElementById('v-'+v);let mb=0;root.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden')mb=Math.max(mb,r.bottom)});return [mb,dk.top]}""", v)
        if g[0] > g[1] - 2: bad.append((v, g))
    ck('dock never covers the end of any view (bottom padding reserved)', not bad, bad)
    # tray (compare/selection bar) stays above the dock
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(800)
    sb = pg.locator('#v-props .selbtn')
    if sb.count():
        sb.nth(0).click(); sb.nth(1).click(); pg.wait_for_timeout(500)
        g = pg.evaluate("()=>{const t=document.querySelector('.tray');if(!t)return null;const a=t.getBoundingClientRect(),d=document.querySelector('.dock').getBoundingClientRect();return [a.bottom,d.top]}")
        ck('selection tray sits above the dock', g is not None and g[0] <= g[1] + 1, g)
    # dashboard numbers are real
    pg.click('.vtab[data-v=dash]'); pg.wait_for_timeout(1500)
    raw = json.loads(idb(pg)); L = raw['listings']; Cu = raw['customers']
    sv = pg.locator('#v-dash .stat b').all_inner_texts()
    ck('stat: properties = real record count', sv[0] == str(len(L)), (sv, len(L)))
    ck('stat: customers = real record count', sv[1] == str(len(Cu)), (sv, len(Cu)))
    act = len([c for c in Cu if c.get('stage') in ('viewing', 'nego')])
    ck('stat: active deals = customers in viewing/negotiation', sv[3] == str(act), (sv, act))
    wk = pg.get_attribute('#v-dash .spark', 'aria-label'); tot = sum(int(x) for x in re.findall(r'\d+', wk.split('สัปดาห์ล่าสุด')[1].replace(',', ' ')))
    wkreal = len([r for r in L if (time.time() * 1000 - (r.get('createdAt') or r.get('updatedAt') or 0)) < 8 * 6048e5])
    ck('sparkline totals the real weekly additions', tot == wkreal, (wk, wkreal))
    names = {c['name'] for c in Cu}
    mr = pg.locator('#v-dash .dmlist .mt b').all_inner_texts()
    ck('matching card lists only real customers (max 4)', 1 <= len(mr) <= 4 and set(mr) <= names, mr)
    dl = pg.locator('#v-dash .deals .dt b').all_inner_texts()
    ck('active-deals card lists exactly the real viewing/negotiation customers', sorted(dl) == sorted([c['name'] for c in Cu if c.get('stage') in ('viewing', 'nego')][:4]), (dl,))
    ck('commission card keeps required figures', 'คอมมิชชัน' in pg.inner_text('#v-dash') and 'ค้างรับ' in pg.inner_text('#v-dash'))
    ck('every button on the dashboard has an accessible name', pg.evaluate("()=>[...document.querySelectorAll('#v-dash button,.dock button,#views button,#views a')].filter(b=>b.offsetParent!==null||getComputedStyle(b).position==='fixed').every(b=>(b.textContent.trim()||b.getAttribute('aria-label')))"))
    ck('decorative svg/clay icons are aria-hidden', pg.evaluate("()=>[...document.querySelectorAll('.clay svg,.ico')].every(s=>s.getAttribute('aria-hidden')==='true')"))
    # stagger + timing tokens
    dd = pg.eval_on_selector_all('#v-dash .bt', 'e=>e.slice(0,6).map(x=>parseFloat(x.style.getPropertyValue("--d")))')
    steps = [round(dd[i + 1] - dd[i]) for i in range(len(dd) - 1)]
    ck('stagger step 50-100ms', all(50 <= s <= 100 for s in steps if s), steps)
    tm = pg.evaluate("""()=>{const q=(s)=>{const e=document.querySelector(s);return e?getComputedStyle(e).transitionDuration.split(',').map(x=>parseFloat(x)*(x.includes('ms')?1:1000)):[]};return {pill:q('.dk-pill'),ind:q('.vind'),dk:q('.dk'),tog:q('.sb-tog .ico'),vin:getComputedStyle(document.querySelector('#v-dash')).animationDuration}}""")
    mx = max(max(tm['pill']), max(tm['ind']), max(tm['dk']), max(tm['tog']))
    ck('spring/component transitions stay within 180-300ms', mx <= 300 and min(tm['dk']) >= 100, tm)
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(150)
    vin = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#v-props')).animationDuration)*1000")
    ck('page transition 200-350ms', 200 <= vin <= 350, vin)
    # skeleton while loading
    pg.evaluate("()=>{window.__sk=0;new MutationObserver(m=>{m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType===1&&(n.classList.contains('bento')&&n.getAttribute('aria-busy')==='true'))window.__sk++}))}).observe(document.getElementById('v-dash'),{childList:true,subtree:true})}")
    pg.click('.vtab[data-v=customers]'); pg.wait_for_timeout(300); pg.click('.vtab[data-v=dash]'); pg.wait_for_timeout(900)
    ck('skeleton placeholders render while data loads', pg.evaluate('window.__sk') >= 1 and pg.locator('#v-dash .sk').count() == 0)
    # keyboard + focus ring
    pg.focus('.dk[data-v=dash]'); pg.keyboard.press('Tab'); pg.keyboard.press('Shift+Tab')
    oc = pg.evaluate("()=>{const e=document.activeElement;const c=getComputedStyle(e);return [e.className,c.outlineStyle,c.outlineWidth]}")
    ck('keyboard focus on dock shows a visible outline', 'dk' in oc[0] and oc[1] != 'none' and float(oc[2][:-2]) >= 2, oc)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    # data intact after all the UI exercise
    ck('IndexedDB identical after exercising sidebar/dock/quick add/dashboard', idb(pg) == before_idb)
    a1, a2 = json.loads(before_ls), json.loads(ls(pg)); dif = sorted(k for k in set(a1) | set(a2) if a1.get(k) != a2.get(k) and k != 'kloze.basket')
    ck('localStorage data identical (only UI pref kloze.sidebar added)', not dif, dif)
    ck('no page errors (desktop)', not errs, errs)
    ctx.close()
    # ---------------- reduced motion
    ctx = ctx_for(b, 1280, 800, reduced=True); pg = ctx.new_page(); e2 = []
    pg.on('pageerror', lambda e: e2.append(str(e)))
    seed(pg, B); pg.goto(B + '/app/'); pg.wait_for_timeout(500)
    ck('reduced motion: counters final immediately, cards visible, no float/shimmer', pg.locator('#v-dash .stat b').first.inner_text() == '6' and pg.evaluate("()=>[...document.querySelectorAll('#v-dash .bt')].every(e=>getComputedStyle(e).opacity==='1')") and pg.evaluate("getComputedStyle(document.querySelector('.hero-art svg')).animationName") == 'none')
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(100)
    ck('reduced motion: sidebar indicator transition ~instant', pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.vind')).transitionDuration)") <= .001)
    ctx.close()
    # ---------------- phones
    for w, h in ((320, 700), (390, 844), (430, 932)):
        ctx = ctx_for(b, w, h); pg = ctx.new_page(); e3 = []
        pg.on('pageerror', lambda e: e3.append(str(e))); pg.on('console', lambda m: m.type == 'error' and e3.append(m.text))
        seed(pg, B); pg.goto(B + '/app/'); pg.wait_for_timeout(1600)
        ck(f'{w}: no horizontal overflow on dashboard', pg.evaluate('document.documentElement.scrollWidth') == w)
        ck(f'{w}: menu sheet closed, dock visible with 5 views + add', pg.evaluate("()=>{const n=document.getElementById('views');return getComputedStyle(n).visibility==='hidden'}") and pg.locator('.dock .dk:visible').count() == 6)
        sz = pg.evaluate("()=>[...document.querySelectorAll('.dock .dk')].map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})")
        ck(f'{w}: dock buttons are touch sized (>=44px)', all(a >= 44 and bb >= 44 for a, bb in sz), sz)
        dr = pg.evaluate("()=>{const r=document.querySelector('.dock').getBoundingClientRect();return [r.left,r.right]}")
        ck(f'{w}: dock fits the screen', dr[0] >= 0 and dr[1] <= w, dr)
        pg.click('#menu-btn'); pg.wait_for_timeout(600)
        ck(f'{w}: menu sheet opens with all 9 views', pg.evaluate("document.getElementById('views').classList.contains('open')") and pg.locator('.vtab:visible').count() == 9 and pg.get_attribute('#menu-btn', 'aria-expanded') == 'true')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        ck(f'{w}: Esc closes sheet, focus returns to menu button', not pg.evaluate("document.getElementById('views').classList.contains('open')") and pg.evaluate("document.activeElement.id") == 'menu-btn')
        pg.click('#menu-btn'); pg.wait_for_timeout(500); pg.click('.vtab[data-v=brand]'); pg.wait_for_timeout(700)
        ck(f'{w}: choosing a view from the sheet navigates and closes it', view(pg) == 'brand' and not pg.evaluate("document.getElementById('views').classList.contains('open')"))
        pg.click('.dk[data-v=customers]'); pg.wait_for_timeout(500)
        ck(f'{w}: dock navigation works', view(pg) == 'customers')
        pg.click('#dock-add'); pg.wait_for_timeout(600)
        g = pg.evaluate("()=>{const q=document.querySelector('.qmenu').getBoundingClientRect(),d=document.querySelector('.dock').getBoundingClientRect();return [q.left,q.right,q.bottom,d.top]}")
        ck(f'{w}: quick menu fits screen and sits above the dock', g[0] >= 0 and g[1] <= w and g[2] <= g[3] + 1, g)
        pg.keyboard.press('Escape')
        for v in ('dash', 'props', 'customers', 'studio', 'proposals', 'data'):
            pg.click(f'.dk[data-v={v}]') if v in ('dash', 'props', 'customers', 'studio') else (pg.click('#menu-btn'), pg.wait_for_timeout(450), pg.click(f'.vtab[data-v={v}]'))
            pg.wait_for_timeout(600)
            if pg.evaluate('document.documentElement.scrollWidth') != w: ck(f'{w}: overflow in {v}', False)
        ck(f'{w}: no page errors', not e3, e3)
        ctx.close()
    ext = sorted(h for h in hosts if not h.startswith('127.0.0.1') and 'jsdelivr' not in h and 'googleapis' not in h and 'gstatic' not in h)
    ck('no new third-party hosts contacted by the app shell', not ext, ext)
    b.close()
bad = [n for n, c in R if not c]
print('\nPASS', len(R) - len(bad), 'of', len(R)); print('FAILED', bad)
