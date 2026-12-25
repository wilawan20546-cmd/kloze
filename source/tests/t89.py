# Features merged from main: LINE-by-phone, every highlight in the caption, post queue (schedule, due dialog), queue per account
import sys, os, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import vserve
from ms import *
srv = vserve.start(8804); B = 'http://127.0.0.1:8804'
R = []
def ck(n, c, x=''):
    R.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
LINE = open('fx/line.txt', encoding='utf-8').read()
def local(ms): return time.strftime('%Y-%m-%dT%H:%M', time.localtime(ms / 1000))
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = ctx_for(b, 1366, 900); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.route('**/cdn.jsdelivr.net/**', cdn); pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto(B + '/app/#studio'); pg.wait_for_timeout(900)
    ck('only one scheduler on the page (no duplicate reminder card)', pg.locator('#sched').count() == 1 and pg.locator('.quick.sched').count() == 0 and pg.locator('#open-queue').count() == 1)
    pg.fill('#paste', LINE); pg.click('#paste-go'); pg.wait_for_timeout(600)
    pg.fill('#a-name', 'เบียร์'); pg.fill('#a-phone', '0812345678'); pg.fill('#a-line', '')
    pg.check('#a-line-byphone')
    pg.fill('#high', '\n'.join('จุดเด่นข้อ %d' % i for i in range(1, 12)))
    pg.click('#go'); pg.wait_for_timeout(1200)
    pg.evaluate("()=>{const t=document.querySelector('[aria-controls=p-post],#tab-post');t&&t.click()}"); pg.wait_for_timeout(300)
    cap = pg.input_value('#caption')
    ck('caption: LINE searchable by the phone number', 'ค้นหาด้วยเบอร์ 0812345678' in cap, cap[-200:])
    ck('caption: all 11 highlights (10 = 🔟, 11 = keycap digits), none dropped', '🔟 จุดเด่นข้อ 10' in cap and '1️⃣1️⃣ จุดเด่นข้อ 11' in cap and 'จุดเด่นข้อ 9' in cap)
    # schedule
    pg.fill('#sch-at', local(time.time() * 1000 - 3600000)); pg.click('#sch-add'); pg.wait_for_timeout(200)
    ck('past time refused', 'ผ่านไปแล้ว' in pg.inner_text('#sch-msg'))
    pg.fill('#sch-at', local(time.time() * 1000 + 7200000)); pg.click('#sch-add'); pg.wait_for_timeout(700)
    st = pg.evaluate("()=>JSON.parse(localStorage.getItem('kloze.schedule.v1')||'[]')")
    ck('queued with the current caption', len(st) == 1 and st[0]['caption'].strip() == cap.strip() and st[0]['fb'] is True, st)
    ck('queue button shows 1 pending', 'คิวโพสต์ (1)' in pg.inner_text('#open-queue'))
    pg.click('#open-queue'); pg.wait_for_timeout(300)
    ck('queue dialog lists it with calendar buttons', pg.locator('#queue-body .qitem').count() == 1 and 'Google Calendar' in pg.inner_text('#queue-body'))
    pg.click('#queue-close'); pg.wait_for_timeout(200)
    # make it due, reload: the due dialog opens by itself
    pg.evaluate("()=>{const s=JSON.parse(localStorage.getItem('kloze.schedule.v1'));s[0].at=Date.now()-60000;s[0].alerted=false;localStorage.setItem('kloze.schedule.v1',JSON.stringify(s))}")
    pg.reload(); pg.wait_for_timeout(1800)
    ck('due: the "ถึงเวลาโพสต์" dialog opens with the caption', pg.is_visible('#due') and cap.strip()[:30] in pg.input_value('#due-text'))
    pg.click('#due-done'); pg.wait_for_timeout(900)
    ck('mark posted: dialog closes, queue count 0', not pg.is_visible('#due') and 'คิวโพสต์ (0)' in pg.inner_text('#open-queue'), (pg.is_visible('#due'), pg.inner_text('#open-queue')))
    pg.click('#open-queue'); pg.wait_for_timeout(200)
    pg.click('#queue-body .qitem button:has-text("ลบ")'); pg.wait_for_timeout(300)
    ck('delete from queue', pg.locator('#queue-body .qitem').count() == 0)
    ck('no page errors', not errs, errs[:2])
    ctx.close()
    # queue belongs to the account: another account on the same browser has an empty queue
    def tok(u, e): return json.dumps({'access_token': 'x', 'refresh_token': 'y', 'expires_at': 4102444800, 'user': {'id': u, 'email': e}})
    ctx = ctx_for(b, 1366, 900); pg = ctx.new_page(); pg.on('dialog', lambda d: d.accept()); pg.route('**/cdn.jsdelivr.net/**', cdn)
    pg.goto(B + '/app/'); pg.wait_for_timeout(500)
    pg.evaluate("()=>localStorage.setItem('kloze.schedule.v1',JSON.stringify([{id:'pA',at:Date.now()+9e6,fb:true,tt:false,name:'A',caption:'x',script:'',done:false,alerted:false,created:1,pics:0}]))")
    A = ('aaaaaaaa-0000-4000-8000-000000000001', 'a@test'); Bb = ('bbbbbbbb-0000-4000-8000-000000000002', 'b@test')
    pg.evaluate("([k,v])=>localStorage.setItem(k,v)", ['sb-testproj-auth-token', tok(*A)]); pg.goto(B + '/app/#studio'); pg.reload(); pg.wait_for_timeout(1200)
    ck('account A (owner of the existing data) sees its queue', 'คิวโพสต์ (1)' in pg.inner_text('#open-queue'))
    pg.evaluate("([k,v])=>localStorage.setItem(k,v)", ['sb-testproj-auth-token', tok(*Bb)]); pg.goto(B + '/app/#studio'); pg.reload(); pg.wait_for_timeout(1200)
    ck('account B has an empty queue', 'คิวโพสต์ (0)' in pg.inner_text('#open-queue'), pg.inner_text('#open-queue'))
    ctx.close(); b.close()
bad = [n for n, c in R if not c]; print('\n%d/%d passed' % (len(R) - len(bad), len(R))); print('FAILED:', bad)
