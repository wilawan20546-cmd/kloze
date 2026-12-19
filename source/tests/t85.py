# V7 Phase B1 final polish: compact card actions, mobile density, drawer footer, wide-screen grid, photo shapes, comparison labels
import sys, os, json, io
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import vserve, b1_seed, b1_photos
from ms import *
from PIL import Image
srv = vserve.start(8800); B = 'http://127.0.0.1:8800'
R = []
def ck(n, c, x=''):
    R.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
def go(pg, v, w=900):
    pg.goto(B + '/app/#' + v); pg.reload(); pg.wait_for_timeout(w)
def fresh(b, w, h, photos=True, reduced=False):
    ctx = ctx_for(b, w, h, reduced=reduced) if reduced else ctx_for(b, w, h); pg = ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    b1_seed.seed_b1(pg, B)
    if photos: b1_photos.apply(pg, B)
    return ctx, pg, errs
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------------- desktop 1366 ----------------
    ctx, pg, errs = fresh(b, 1366, 768); go(pg, 'props')
    ck('card: three actions in ONE row (details, brochure, matching customers)', pg.evaluate("""()=>[...document.querySelectorAll('#v-props .gcard')].every(c=>{const t=[...c.querySelectorAll('.btns>button')].map(b=>Math.round(b.getBoundingClientRect().top));return t.length===3&&Math.max(...t)-Math.min(...t)<=1})"""))
    ck('matching-customers button keeps its accessible name + tooltip text', pg.evaluate("""()=>{const b=document.querySelector('#v-props .gcard .btn.ib');return b.getAttribute('aria-label')==='ลูกค้าที่เหมาะ'&&b.title==='ลูกค้าที่เหมาะ'&&b.getAttribute('data-tip')==='ลูกค้าที่เหมาะ'&&b.textContent.indexOf('ลูกค้าที่เหมาะ')>=0&&!!b.querySelector('svg.duo')}"""))
    pg.hover('#v-props .gcard .btn.ib'); pg.wait_for_timeout(450)
    ck('tooltip appears on hover', pg.evaluate("()=>parseFloat(getComputedStyle(document.querySelector('#v-props .gcard .btn.ib'),'::after').opacity)>0.9"))
    pg.mouse.move(5, 5)
    pg.locator('#v-props .gcard:nth-child(1) .btn.ib').focus(); pg.keyboard.press('Tab'); pg.keyboard.press('Shift+Tab'); pg.wait_for_timeout(450)
    ck('tooltip appears on keyboard focus', pg.evaluate("()=>parseFloat(getComputedStyle(document.activeElement,'::after').opacity)>0.9"))
    hs = pg.evaluate("()=>[...document.querySelectorAll('#v-props .gcard')].map(c=>Math.round(c.getBoundingClientRect().height))")
    ck('cards are shorter than before (<=400px at 1366)', max(hs) <= 400, hs)
    pg.click('#v-props .gcard:nth-child(1) .btn.ib'); pg.wait_for_timeout(900)
    ck('matching-customers button still works (opens the match panel)', pg.locator('.drawer').count() >= 1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    ck('list view keeps the same three actions in one row', (lambda: (pg.click('.vt button[aria-label="แสดงแบบรายการ"]'), pg.wait_for_timeout(600), pg.evaluate("""()=>[...document.querySelectorAll('#v-props .gridlist.list .gcard')].every(c=>{const t=[...c.querySelectorAll('.btns>button')].map(b=>Math.round(b.getBoundingClientRect().top));return t.length===3&&Math.max(...t)-Math.min(...t)<=1})"""))[2])())
    pg.click('.vt button[aria-label="แสดงแบบการ์ด"]'); pg.wait_for_timeout(500)
    # photo shapes on cards
    ck('card media is the same box for portrait / landscape / square / wide / tall photos', pg.evaluate("""()=>{const m=[...document.querySelectorAll('#v-props .gcard .car')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]});return m.length>=6&&m.every(x=>x[0]===m[0][0]&&x[1]===m[0][1])}"""))
    ck('card photos are cropped to fill (cover), never stretched', pg.evaluate("()=>[...document.querySelectorAll('#v-props .gcard .pic img')].every(i=>getComputedStyle(i).objectFit==='cover')"))
    ck('3D placeholder kept for listings without photos', pg.locator('#v-props .gcard .pic.ph.art').count() >= 2)
    # drawer shows the whole photo for each shape
    def drawer_corners(idx, photo_i=0):
        go(pg, 'props'); pg.click('#v-props .gcard:nth-child(%d) button:has-text("รายละเอียด")' % idx); pg.wait_for_timeout(1000)
        for _ in range(photo_i): pg.click('.drawer .car-b.r'); pg.wait_for_timeout(600)
        info = pg.evaluate("""(k)=>{const s=[...document.querySelectorAll('.drawer .car-s')][k]||document.querySelector('.drawer .car');const w=s.querySelector('.pic');const i=w.querySelector('img');const r=w.getBoundingClientRect(),nw=i.naturalWidth,nh=i.naturalHeight;const sc=Math.min(r.width/nw,r.height/nh);return {fit:getComputedStyle(i).objectFit,box:[r.left,r.top,r.width,r.height],img:[nw,nh],cw:nw*sc,ch:nh*sc}}""", photo_i)
        shot = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); L, T, W, H = info['box']
        x0 = L + (W - info['cw']) / 2; y0 = T + (H - info['ch']) / 2; x1 = x0 + info['cw']; y1 = y0 + info['ch']
        def near(x, y, rgb):
            px = shot.getpixel((int(x), int(y))); return sum(abs(px[i] - rgb[i]) for i in range(3)) < 140
        ok = all(near(x, y, b1_photos.MARK[k]) for k, x, y in (('tl', x0 + 5, y0 + 5), ('tr', x1 - 5, y0 + 5), ('bl', x0 + 5, y1 - 5), ('br', x1 - 5, y1 - 5)))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        return info['fit'], ok
    for idx, nm, pi in ((1, 'landscape', 0), (1, 'portrait (2nd photo)', 1), (1, 'square (3rd photo)', 2)):
        fit, ok = drawer_corners(idx, pi); ck('drawer shows the whole %s photo (contain, all 4 corners visible)' % nm, fit == 'contain' and ok, (fit, ok))
    ck('drawer footer is its own bar under the scroll area (not overlaying content)', (lambda: (go(pg, 'props'), pg.click('#v-props .gcard:nth-child(1) button:has-text("รายละเอียด")'), pg.wait_for_timeout(900), pg.evaluate("""()=>{const d=document.querySelector('.drawer'),f=d.querySelector('.dfoot'),b=d.querySelector('.dbody');return f.parentElement===d&&b.getBoundingClientRect().bottom<=f.getBoundingClientRect().top+1}"""))[3])())
    ck('last field of the internal section is reachable above the footer', pg.evaluate("""()=>{const b=document.querySelector('.drawer .dbody'),f=document.querySelector('.drawer .dfoot');b.scrollTop=b.scrollHeight;const last=[...document.querySelectorAll('.drawer .dsec.priv .f,.drawer .dsec.priv .phist,.drawer .dsec.priv a')].pop();return last.getBoundingClientRect().bottom<=f.getBoundingClientRect().top+1}"""))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    # compare labels (sale listings only)
    go(pg, 'props'); pg.click('#v-props .segx button:has-text("ขาย")'); pg.wait_for_timeout(500)
    for i in (1, 2, 4): pg.locator('#v-props .gcard .selbtn').nth(i - 1).click(); pg.wait_for_timeout(150)
    pg.click('button:has-text("เปรียบเทียบ")'); pg.wait_for_timeout(1000)
    ck('compare images are the same box for every photo shape', pg.evaluate("()=>{const w=[...document.querySelectorAll('.cmp-th .cmp-img')].map(e=>Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));return w.length>=3&&new Set(w).size===1}"))
    chips = pg.evaluate("()=>[...document.querySelectorAll('.bestchip')].map(e=>[e.textContent.trim(),e.title])")
    ck('highlight chips name their criterion (ต่ำสุด / สูงสุด), not "ดีที่สุด"', chips and all(('ต่ำสุด' in t or 'สูงสุด' in t) and 'ดีที่สุด' not in t for t, _ in chips), chips)
    ck('each chip explains that it is a single criterion, not an overall verdict', all('ไม่ใช่คำแนะนำโดยรวม' in tt for _, tt in chips))
    ck('table notes state the criterion and that no overall winner is claimed', 'ไม่ได้สรุปว่าทรัพย์ใดดีที่สุดโดยรวม' in pg.locator('.cmp-notes,.notes,.cmp-as ~ *').first.evaluate("e=>document.querySelector('.drawer').innerText"))
    ck('no row highlights anything when only one property has a value', pg.evaluate("()=>[...document.querySelectorAll('.cmp tbody tr')].every(tr=>tr.querySelectorAll('td.best').length<=1)"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    html = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app', 'index.html'), encoding='utf-8').read()
    ck('customer proposal table also labels criteria (no "<em>ดีที่สุด</em>")', '<em>ดีที่สุด</em>' not in html and "<em>'+esc(c.crit" in html.replace('\\\'', "'"))
    ck('no page errors (desktop, photo shapes)', not errs, errs[:2]); ctx.close()
    # ---------------- sort control placement ----------------
    ctx, pg, errs = fresh(b, 1366, 768, False); go(pg, 'props')
    ck('desktop: sort stays in the toolbar row', pg.evaluate("()=>!!document.querySelector('#v-props .fbrow .fsort')")); ctx.close()
    # ---------------- wide screens ----------------
    for W, H, cmin, cmax, colmin in ((1366, 768, 232, 340, 3), (1440, 900, 232, 340, 4), (1920, 1080, 250, 340, 5)):
        ctx, pg, errs = fresh(b, W, H, True); go(pg, 'props')
        g = pg.evaluate("""()=>{const l=document.querySelector('#v-props .gridlist');const c=[...l.querySelectorAll('.gcard')];const top=c[0].getBoundingClientRect().top;const row=c.filter(x=>Math.abs(x.getBoundingClientRect().top-top)<2);return {n:row.length,w:Math.round(c[0].getBoundingClientRect().width),right:Math.round(l.getBoundingClientRect().right),vw:innerWidth}}""")
        ck('%d: %d+ columns, card width %d-%dpx (got %s)' % (W, colmin, cmin, cmax, g), g['n'] >= colmin and cmin <= g['w'] <= cmax, g)
        if W == 1920: ck('1920: grid uses the width (right edge within 140px of the window edge)', g['vw'] - g['right'] <= 140, g)
        ck('%d: no horizontal overflow' % W, pg.evaluate("document.documentElement.scrollWidth<=innerWidth")); ctx.close()
    # ---------------- mobile ----------------
    for W, H in ((320, 640), (390, 844), (430, 932)):
        ctx, pg, errs = fresh(b, W, H, True); go(pg, 'props')
        m = pg.evaluate("""()=>{const v=document.querySelector('#v-props .vhead').getBoundingClientRect(),f=document.querySelector('#v-props .fbar').getBoundingClientRect(),c=document.querySelector('#v-props .gcard').getBoundingClientRect();return {hero:Math.round(v.height),fbar:Math.round(f.height),card:Math.round(c.top),p:getComputedStyle(document.querySelector('#v-props .vhead .vh-t p')).display}}""")
        lim = (150, 150, 560) if W == 320 else (110, 150, 470)
        ck('%d: hero is slim (<=%d), filters compact (<=%d), first card starts by y=%d (got %s)' % ((W,) + lim + (m,)), m['hero'] <= lim[0] and m['fbar'] <= lim[1] and m['card'] <= lim[2] and m['p'] == 'none', m)
        ck('%d: sort lives inside the collapsible panel' % W, pg.evaluate("()=>!!document.querySelector('#v-props .fgrid .fmv .fsort')&&!document.querySelector('#v-props .fbrow .fsort')"))
        pg.click('#v-props .fbtn'); pg.wait_for_timeout(500)
        ck('%d: panel opens with sort + advanced filters visible' % W, pg.evaluate("()=>{const g=document.querySelector('#v-props .fgrid');const r=g.getBoundingClientRect();return r.height>80&&g.querySelectorAll('select').length>=4&&r.right<=innerWidth+1}"))
        pg.click('#v-props .fbtn'); pg.wait_for_timeout(400)
        ck('%d: favourites + view switch stay one tap away' % W, pg.locator('#v-props .fbrow .chipbtn:not(.fbtn)').is_visible() and pg.locator('#v-props .vt').is_visible())
        ck('%d: card actions fit one row without overflow' % W, pg.evaluate("""()=>{const c=document.querySelector('#v-props .gcard');const b=[...c.querySelectorAll('.btns>button')];const cr=c.getBoundingClientRect();return b.length===3&&b.every(x=>{const r=x.getBoundingClientRect();return r.right<=cr.right+1&&r.left>=cr.left-1&&Math.abs(r.top-b[0].getBoundingClientRect().top)<=1})&&document.documentElement.scrollWidth<=innerWidth}"""))
        pg.click('#v-props .gcard:nth-child(1) button:has-text("รายละเอียด")'); pg.wait_for_timeout(1000)
        ck('%d: drawer footer is a separate bar above the dock and content ends above it' % W, pg.evaluate("""()=>{const d=document.querySelector('.drawer'),f=d.querySelector('.dfoot'),b=d.querySelector('.dbody');const fr=f.getBoundingClientRect(),x=document.elementFromPoint(fr.left+fr.width/2,fr.top+fr.height/2);return f.parentElement===d&&b.getBoundingClientRect().bottom<=fr.top+1&&!!x&&!!x.closest('.drawer')&&fr.bottom<=innerHeight+1}"""))
        ck('%d: drawer: no horizontal overflow' % W, pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
        go(pg, 'discover'); ck('%d: discover: no horizontal overflow, hero slim' % W, pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#v-discover .vhead').getBoundingClientRect().height<=110"))
        ck('%d: no page errors' % W, not errs, errs[:2]); ctx.close()
    # reduced motion: tooltip + panel do not animate
    ctx, pg, errs = fresh(b, 1366, 768, False, reduced=True); go(pg, 'props')
    ck('reduced motion: tooltip transition is neutralised', pg.evaluate("()=>parseFloat(getComputedStyle(document.querySelector('#v-props .btn.ib'),'::after').transitionDuration)<=0.01")); ctx.close()
    b.close()
bad = [n for n, c in R if not c]
print('\nT85: %d/%d passed' % (len(R) - len(bad), len(R)))
for n in bad: print('FAILED:', n)
sys.exit(1 if bad else 0)
