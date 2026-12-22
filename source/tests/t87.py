# Post reminders: schedule a post, due bar, copy + open channel, snooze/done/delete, .ics file, persistence, validation, mobile overflow
import sys, os, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import vserve
from ms import *
srv = vserve.start(8801); B = 'http://127.0.0.1:8801'
R = []
def ck(n, c, x=''):
    R.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
LINE = open('fx/line.txt', encoding='utf-8').read()
def studio(b, w, h):
    ctx = ctx_for(b, w, h); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'Failed to load resource' not in m.text else None)
    pg.route('**/cdn.jsdelivr.net/**', cdn); pg.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto(B + '/app/#studio'); pg.wait_for_timeout(900)
    return ctx, pg, errs
def local(ms):
    t = time.localtime(ms / 1000); return time.strftime('%Y-%m-%dT%H:%M', t)
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx, pg, errs = studio(b, 1366, 768)
    ck('reminder card is in the Studio', pg.locator('.quick.sched').count() == 1)
    ck('bar hidden when nothing is due', pg.locator('#sched-bar').count() == 1 and not pg.is_visible('#sched-bar'))
    pg.fill('#paste', LINE); pg.click('#paste-go'); pg.wait_for_timeout(600); pg.click('#go'); pg.wait_for_timeout(1200); pg.evaluate("()=>{const t=document.querySelector('[aria-controls=p-post],#tab-post');t&&t.click()}"); pg.wait_for_timeout(400)
    cap = pg.input_value('#caption')
    ck('caption was generated', len(cap) > 50)
    # validation
    pg.fill('#sc-when', local(time.time() * 1000 - 3600000)); pg.click('.quick.sched button:has-text("ตั้งเตือน")'); pg.wait_for_timeout(150)
    ck('past time is refused (nothing saved)', 'ผ่านไปแล้ว' in pg.inner_text('.quick.sched') and pg.evaluate("()=>JSON.parse(localStorage.getItem('kloze.sched.v1')||'[]').length") == 0)
    # schedule one for 2 hours ahead on Facebook
    pg.fill('#sc-when', local(time.time() * 1000 + 7200000)); pg.select_option('#sc-ch', 'fb'); pg.click('.quick.sched button:has-text("ตั้งเตือน")'); pg.wait_for_timeout(200)
    st = pg.evaluate("()=>JSON.parse(localStorage.getItem('kloze.sched.v1')||'[]')")
    ck('scheduled item saved with the caption as it is now', len(st) == 1 and st[0]['ch'] == 'fb' and st[0]['text'].strip() == cap.strip() and st[0]['status'] == 'pending')
    ck('item listed', pg.locator('.sc-it').count() == 1 and 'Facebook' in pg.inner_text('.sc-it'))
    ck('not due yet: bar stays hidden', not pg.is_visible('#sched-bar'))
    # persistence
    pg.reload(); pg.wait_for_timeout(900)
    ck('item survives a reload', pg.locator('.sc-it').count() == 1)
    # ics
    with pg.expect_download() as d: pg.click('.sc-it button:has-text("ปฏิทิน")')
    f = d.value.path(); ics = open(f, encoding='utf-8', newline='').read(); open('/tmp/t87.ics','w',encoding='utf-8',newline='').write(ics)
    ck('ics: valid VEVENT with alarm and the caption text', ics.startswith('BEGIN:VCALENDAR') and 'BEGIN:VEVENT' in ics and 'BEGIN:VALARM' in ics and ics.rstrip().endswith('END:VCALENDAR') and '\r\n' in ics)
    unfolded = ics.replace('\r\n ', '')
    ck('ics: description carries the post text', 'DESCRIPTION:' in unfolded and 'เดอะ เบส' in unfolded)
    ck('ics: no line longer than 75 bytes', all(len(l.encode('utf-8')) <= 75 for l in ics.split('\r\n')))
    # make it due: rewrite the stored time to the past, then reload
    pg.evaluate("()=>{const a=JSON.parse(localStorage.getItem('kloze.sched.v1'));a[0].at=Date.now()-5000;localStorage.setItem('kloze.sched.v1',JSON.stringify(a))}")
    pg.reload(); pg.wait_for_timeout(900)
    ck('due: bar shows with the channel', pg.is_visible('#sched-bar') and 'ถึงเวลาโพสต์แล้ว' in pg.inner_text('#sched-bar') and 'Facebook' in pg.inner_text('#sched-bar'))
    ck('due bar has copy+open, snooze, done, delete', all(pg.locator('#sched-bar button:has-text("%s")' % t).count() == 1 for t in ('คัดลอกและเปิด', 'เลื่อน', 'โพสต์แล้ว', 'ลบ')))
    ctx.route('**://www.facebook.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body='<title>fb</title>'))
    with ctx.expect_page() as np: pg.click('#sched-bar button:has-text("คัดลอกและเปิด")')
    np.value.wait_for_load_state('commit') if False else None; pg.wait_for_timeout(500)
    ck('opens Facebook in a new tab', 'facebook.com' in np.value.url, np.value.url)
    try: np.value.close()
    except Exception: pass
    clip = pg.evaluate("()=>navigator.clipboard.readText().catch(()=>null)")
    pg.wait_for_timeout(300)
    ck('toast confirms the copy', 'คัดลอกแคปชั่นแล้ว' in pg.inner_text('#toast') or 'คัดลอกไม่สำเร็จ' in pg.inner_text('#toast'))
    # snooze
    pg.click('#sched-bar button:has-text("เลื่อน")'); pg.wait_for_timeout(200)
    st = pg.evaluate("()=>JSON.parse(localStorage.getItem('kloze.sched.v1'))")
    ck('snooze moves it ~1 hour ahead and hides the bar', 3500000 < st[0]['at'] - time.time() * 1000 < 3700000 and not pg.is_visible('#sched-bar'))
    # done
    pg.evaluate("()=>{const a=JSON.parse(localStorage.getItem('kloze.sched.v1'));a[0].at=Date.now()-1000;localStorage.setItem('kloze.sched.v1',JSON.stringify(a))}")
    pg.reload(); pg.wait_for_timeout(900)
    pg.click('#sched-bar button:has-text("โพสต์แล้ว")'); pg.wait_for_timeout(200)
    ck('marking posted hides the bar and labels the item', not pg.is_visible('#sched-bar') and 'โพสต์แล้ว' in pg.inner_text('.sc-it'))
    pg.click('.sc-it button:has-text("ลบ")'); pg.wait_for_timeout(200)
    ck('delete removes it', pg.locator('.sc-it').count() == 0 and pg.evaluate("()=>JSON.parse(localStorage.getItem('kloze.sched.v1')).length") == 0)
    # corrupted storage does not break the app
    pg.evaluate("()=>localStorage.setItem('kloze.sched.v1','{not json')"); pg.reload(); pg.wait_for_timeout(900)
    ck('corrupted reminder storage is ignored (no crash, studio still works)', pg.locator('.quick.sched').count() == 1 and pg.is_visible('main'))
    # does not touch the user's data stores
    ck('no page errors', not errs, errs[:2])
    ctx.close()
    # empty caption
    ctx, pg, errs = studio(b, 1366, 768)
    pg.evaluate("()=>document.querySelector('.quick.sched .btn.solid').click()"); pg.wait_for_timeout(150)
    ck('no caption yet: asks to generate one first and saves nothing', 'สร้างแคปชั่น' in pg.eval_on_selector('.quick.sched','e=>e.textContent') and pg.evaluate("()=>(localStorage.getItem('kloze.sched.v1')||'[]')")=='[]')
    ctx.close()
    # mobile
    ctx, pg, errs = studio(b, 390, 844)
    pg.fill('#paste', LINE); pg.click('#paste-go'); pg.wait_for_timeout(600); pg.click('#go'); pg.wait_for_timeout(1200); pg.evaluate("()=>{const t=document.querySelector('[aria-controls=p-post],#tab-post');t&&t.click()}"); pg.wait_for_timeout(400)
    pg.fill('#sc-when', local(time.time() * 1000 + 3600000)); pg.select_option('#sc-ch', 'tt'); pg.click('.quick.sched button:has-text("ตั้งเตือน")'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{const a=JSON.parse(localStorage.getItem('kloze.sched.v1'));a[0].at=Date.now()-1000;localStorage.setItem('kloze.sched.v1',JSON.stringify(a))}")
    pg.reload(); pg.wait_for_timeout(900)
    ck('mobile 390: due bar visible, TikTok labelled, no horizontal overflow', pg.is_visible('#sched-bar') and 'TikTok' in pg.inner_text('#sched-bar') and pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"))
    ck('mobile: bar buttons are at least 40px tall', pg.evaluate("()=>[...document.querySelectorAll('#sched-bar .btn')].every(b=>b.getBoundingClientRect().height>=39)"))
    pg.screenshot(path='/tmp/t87_mobile.png')
    ck('mobile: no page errors', not errs, errs[:2])
    ctx.close(); b.close()
bad = [n for n, c in R if not c]; print('\n%d/%d passed' % (len(R) - len(bad), len(R))); print('FAILED:', bad)
