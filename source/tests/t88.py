# Workspaces: each signed-in account gets its own local data in this browser; legacy data is never renamed/deleted; one claimant.
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import vserve
from ms import *
srv = vserve.start(8802); B = 'http://127.0.0.1:8802'
R = []
def ck(n, c, x=''):
    R.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
def tok(uid, email): return json.dumps({'access_token': 'x', 'refresh_token': 'y', 'expires_at': 4102444800, 'user': {'id': uid, 'email': email}})
def sign_in(pg, uid, email): pg.evaluate("([k,v])=>localStorage.setItem(k,v)", ['sb-testproj-auth-token', tok(uid, email)])
def sign_out(pg): pg.evaluate("()=>localStorage.removeItem('sb-testproj-auth-token')")
def count(pg):
    pg.goto(B + '/app/#props'); pg.reload(); pg.wait_for_timeout(1300)
    return pg.evaluate("()=>window.KlozeCore.allListings().then(a=>a.length)")
def dbs(pg): return sorted(pg.evaluate("()=>indexedDB.databases().then(a=>a.map(x=>x.name))"))
A = ('aaaaaaaa-0000-4000-8000-000000000001', 'a@test'); Bb = ('bbbbbbbb-0000-4000-8000-000000000002', 'b@test')
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = ctx_for(b, 1280, 800); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    asked = []
    pg.on('dialog', lambda d: (asked.append(d.message), d.accept()))
    seed(pg, B)
    n0 = count(pg)
    ck('seed: 6 local listings (legacy, signed out)', n0 == 6, n0)
    ls0 = pg.evaluate("()=>Object.keys(localStorage).filter(k=>/^(proagent|kloze)\\./.test(k)&&k!=='kloze.errlog').sort()")
    ck('signed out, nothing claimed: legacy names are used as before', pg.evaluate("()=>KlozeWS.id") == 'legacy' and dbs(pg) == ['proagent.listings'], dbs(pg))
    # account A signs in: asked once whether the legacy data is theirs
    sign_in(pg, *A); n = count(pg)
    ck('A signs in: asked once if the existing data is theirs (names the account)', len(asked) == 1 and 'a@test' in asked[0], asked)
    ck('A accepted: sees the original 6 listings, in the ORIGINAL database', n == 6 and pg.evaluate("()=>KlozeWS.id") == 'legacy', n)
    n = count(pg)
    ck('A signs in again: not asked again', len(asked) == 1 and n == 6)
    # account B signs in on the same browser: its own empty workspace
    sign_in(pg, *Bb); n = count(pg)
    ck('B signs in on the same browser: sees NO data of A (0 listings)', n == 0, n)
    ck('B was not asked (legacy already belongs to A)', len(asked) == 1)
    ck('B has its own workspace names; legacy database still there', any(x.startswith('proagent.listings@u.') for x in dbs(pg)) and 'proagent.listings' in dbs(pg), dbs(pg))
    # B writes something: A must not see it
    pg.evaluate("()=>localStorage.setItem('proagent.contact.v1',JSON.stringify({n:'ตัวแทน B'}))")
    ck('B contact stored under B\'s own prefix', pg.evaluate("()=>Object.keys(localStorage).some(k=>k.startsWith('ws.u.')&&k.endsWith('proagent.contact.v1'))"))
    sign_in(pg, *A); n = count(pg)
    ck('back to A: the 6 listings are intact', n == 6, n)
    ck('A does not see B\'s contact', 'ตัวแทน B' not in (pg.evaluate("()=>localStorage.getItem('proagent.contact.v1')") or ''))
    ls1 = pg.evaluate("()=>Object.keys(localStorage).filter(k=>/^(proagent|kloze)\\./.test(k)&&k!=='kloze.errlog'&&k!=='kloze.wsmap.v1').sort()")
    ck('legacy localStorage keys unchanged (no rename / delete)', ls1 == [k for k in ls0 if k != 'kloze.wsmap.v1'], (ls0, ls1))
    # signed out after the data was claimed: an empty guest workspace, not A's data
    sign_out(pg); n = count(pg)
    ck('after sign-out: the app shows an EMPTY guest workspace, not A\'s data', n == 0 and pg.evaluate("()=>KlozeWS.id") == 'guest', n)
    ck('A\'s data still exists in the browser (nothing deleted)', 'proagent.listings' in dbs(pg))
    sign_in(pg, *A); n = count(pg)
    ck('A signs in again later: the data is back', n == 6, n)
    # cross-tab: signing out in one tab reloads the other onto the right workspace
    pg2 = ctx.new_page(); pg2.on('dialog', lambda d: d.accept()); pg2.goto(B + '/app/#props'); pg2.wait_for_timeout(1000)
    sign_out(pg); pg2.wait_for_timeout(1500)
    ck('other tab follows: after sign-out in tab 1, tab 2 switches to the guest workspace', pg2.evaluate("()=>KlozeWS.id") == 'guest', pg2.evaluate("()=>KlozeWS.id"))
    pg2.close()
    cj = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'site', 'cloud.js'), encoding='utf-8').read()
    ck('login and sign-up (with a session) go straight to the dashboard /app/', cj.count("redirect: '/app/'") == 2 and "redirect: '/account/'" not in cj)
    pg.goto(B + '/login/'); pg.wait_for_timeout(500)
    te = pg.evaluate("()=>[KlozeCloud.thaiError({status:503,message:'x'}),KlozeCloud.thaiError({code:'weird code<b>'}),KlozeCloud.thaiError({}),KlozeCloud.thaiError({message:'Invalid login credentials'})]")
    ck('unknown errors show a short code (503); known errors keep their Thai text; code is sanitised', te[0].endswith('(รหัส 503)') and te[1].endswith('(รหัส weirdcodeb)') and te[2].endswith('ลองใหม่อีกครั้ง') and te[3] == 'อีเมลหรือรหัสผ่านไม่ถูกต้อง', te)
    ck('no page errors', not errs, errs[:2])
    ctx.close()
    # decline path: user who says "not mine" starts empty and the legacy stays unclaimed
    ctx = ctx_for(b, 1280, 800); pg = ctx.new_page(); pg.on('dialog', lambda d: d.dismiss())
    seed(pg, B); sign_in(pg, *Bb); n = count(pg)
    ck('"not mine": empty workspace for this account, legacy data untouched', n == 0 and 'proagent.listings' in dbs(pg), n)
    sign_out(pg); n = count(pg)
    ck('signed out again: the legacy data (still unclaimed) is available as before', n == 6, n)
    sign_in(pg, *Bb); n = count(pg)
    ck('same account is not asked again and stays on its own workspace', n == 0)
    ctx.close()
    # fresh browser, no legacy keys: first account just uses the original names silently
    ctx = ctx_for(b, 1280, 800); pg = ctx.new_page(); q = []; pg.on('dialog', lambda d: (q.append(1), d.accept()))
    pg.goto(B + '/app/'); pg.wait_for_timeout(600); sign_in(pg, *A); pg.goto(B + '/app/#props'); pg.wait_for_timeout(1000)
    ck('fresh browser: no question asked, account A owns the original names', not q and pg.evaluate("()=>KlozeWS.id") == 'legacy')
    # the account page (migration reads local data) uses the same workspace as the app
    ctx = ctx_for(b, 1280, 800); pg = ctx.new_page(); pg.on('dialog', lambda d: d.accept())
    seed(pg, B); sign_in(pg, *A); pg.goto(B + '/app/'); pg.reload(); pg.wait_for_timeout(600); sign_in(pg, *Bb)
    pg.goto(B + '/account/'); pg.reload(); pg.wait_for_timeout(800)
    ck('account page: B reads B\'s own workspace (not A\'s legacy data)', pg.evaluate("()=>KlozeWS.id").startswith('u.') and pg.evaluate("()=>JSON.parse(localStorage.getItem('kloze.wsmap.v1')).owner")==A[0])
    ctx.close(); b.close()
bad = [n for n, c in R if not c]; print('\n%d/%d passed' % (len(R) - len(bad), len(R))); print('FAILED:', bad)
