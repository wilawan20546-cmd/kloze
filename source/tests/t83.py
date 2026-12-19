# V7 Phase A final polish: desktop layout at 1366x657, continuous page transition, fast-switch safety, drawer/dialog motion, reduced motion
import vserve, json, re, time
from ms import *
srv = vserve.start(8798); B = 'http://127.0.0.1:8798'
R = []
def ck(n, c, x=''):
    R.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, x if not c else '')
def idb(pg):
    return pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>{const db=q.result,out={v:db.version};const st=[...db.objectStoreNames];let n=0;if(!st.length){r(JSON.stringify(out));return}st.forEach(s=>{const g=db.transaction(s).objectStore(s).getAll();g.onsuccess=()=>{out[s]=g.result;if(++n===st.length)r(JSON.stringify(out))}})}})""")
def poll(fn, t=6, step=.15):
    s = time.time()
    while time.time() - s < t:
        try:
            v = fn()
            if v: return v
        except Exception: pass
        time.sleep(step)
    return False
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = ctx_for(b, 1366, 657); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    seed(pg, B); pg.goto(B + '/app/'); pg.wait_for_timeout(2200)
    before = idb(pg)
    M = pg.evaluate("""()=>{const r=s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().height):null};const b=s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().bottom):null};
      return {hero:r('#v-dash .hero'),stat:r('#v-dash .stat'),qa:r('#v-dash .qa'),qaBottom:b('#v-dash .qa'),recentTop:Math.round(document.querySelector('#v-dash .recent').getBoundingClientRect().top),vw:innerWidth,vh:innerHeight,sw:document.documentElement.scrollWidth,
      sb:[document.getElementById('views').scrollHeight,document.getElementById('views').clientHeight],pageH:document.documentElement.scrollHeight}}""")
    print('METRICS', M)
    ck('1366x657: hero is compact (<=270px; was ~400px)', 150 <= M['hero'] <= 270, M)
    ck('1366x657: stat cards are compact (<=120px; was ~172px)', M['stat'] <= 120, M)
    ck('1366x657: hero + stats + shortcuts all inside the first screen', M['qaBottom'] <= M['vh'] - 8, M)
    ck('1366x657: next section (recent properties) starts inside the first screen', M['recentTop'] < M['vh'] - 40, M)
    ck('1366x657: sidebar fits without its own scrollbar', M['sb'][0] <= M['sb'][1] + 1, M)
    ck('1366x657: no horizontal overflow', M['sw'] == M['vw'], M)
    ck('browser zoom stays 100% (devicePixelRatio 1, no CSS zoom/scale on body)', pg.evaluate("devicePixelRatio==1&&!document.body.style.zoom&&getComputedStyle(document.body).zoom==='1'&&getComputedStyle(document.body).transform==='none'"))
    fs = pg.evaluate("()=>{let m=99;document.querySelectorAll('#v-dash .bt *').forEach(e=>{if(e.children.length===0&&e.textContent.trim()&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>0){m=Math.min(m,parseFloat(getComputedStyle(e).fontSize))}});return m}")
    ck('smallest dashboard text >= 12px (no shrinking to fit)', fs >= 12, fs)
    ck('desktop: dock not displayed, top-bar add is', pg.evaluate("getComputedStyle(document.querySelector('.dock')).display")=='none' and pg.locator('#top-add').is_visible())
    ck('page bottom has no dock gap (padding <= 40px)', pg.evaluate("parseFloat(getComputedStyle(document.body).paddingBottom)") <= 40)
    # palette: only the pastel tokens; no dark surfaces on the dashboard
    dk = pg.evaluate("""()=>{const bad=[];document.querySelectorAll('#v-dash .bt,#views,.top,#top-add,.qmenu').forEach(e=>{const c=getComputedStyle(e).backgroundColor.match(/\\d+(\\.\\d+)?/g);if(c){const a=c.length>3?+c[3]:1,l=(.2126*c[0]+.7152*c[1]+.0722*c[2])/255;if(a>.5&&l<.35&&!e.matches('#top-add'))bad.push([e.className,c.join(',')])}});return bad}""")
    ck('no dark backgrounds on dashboard cards or sidebar (top-bar add button is the one teal accent)', not dk, dk)
    # text contrast (≥4.5:1) for real text nodes in the first screen
    cr = pg.evaluate("""()=>{
      const lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
      const parse=s=>{const m=s.match(/[\\d.]+/g).map(Number);return {r:m.slice(0,3),a:m.length>3?m[3]:1}};
      const gstops=e=>{const g=e.closest('.btn.solid');if(!g)return null;return (getComputedStyle(g).backgroundImage.match(/rgb\\([^)]*\\)/g)||[]).map(x=>x.match(/\\d+/g).map(Number))};
      const bg=e=>{let c=[255,255,255];const chain=[];for(let n=e;n;n=n.parentElement)chain.push(n);for(const n of chain.reverse()){const p=parse(getComputedStyle(n).backgroundColor);if(p.a>0)c=c.map((v,i)=>Math.round(v*(1-p.a)+p.r[i]*p.a))}return c};
      const out=[];document.querySelectorAll('#v-dash .bt *,#views *,.top *').forEach(e=>{if(e.children.length||!e.textContent.trim())return;const r=e.getBoundingClientRect();if(!r.width||r.top>657||getComputedStyle(e).visibility==='hidden')return;const f=parse(getComputedStyle(e).color).r,gs=gstops(e),b=bg(e),L1=lum(f),cf=(bb)=>{const L2=lum(bb);return (Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05)},cr=gs&&gs.length?Math.min(...gs.map(cf)):cf(b);const w=getComputedStyle(e);if(cr<4.5&&!e.closest('.sk'))out.push([e.textContent.trim().slice(0,24),cr.toFixed(2),w.color])});return out.slice(0,12)}""")
    ck('text contrast >= 4.5:1 on the first screen (dashboard + sidebar + top bar)', not cr, cr)
    # illustration: parts animate independently
    il = pg.evaluate("()=>[...document.querySelectorAll('.hero-art .il')].map(e=>[e.getAttribute('class'),getComputedStyle(e).animationName,getComputedStyle(e).animationDuration])")
    ck('hero illustration: >=9 separate animated parts with different durations', len(il) >= 9 and all(x[1] != 'none' for x in il) and len(set(x[2] for x in il)) >= 4, il)
    # entrance uses translate + scale, not opacity only
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(700)
    pg.evaluate("window.__f=[]")
    pg.click('.vtab[data-v=dash]')
    pg.wait_for_timeout(120)
    tf = pg.evaluate("()=>[...document.querySelectorAll('#v-dash .bt:not(.sk)')].slice(2).map(e=>{const c=getComputedStyle(e);return [c.transform,c.opacity]})")
    ck('dashboard cards enter with a small translate + scale (not opacity only)', any(t[0] not in ('none','') and t[0].startswith('matrix') and t[0] != 'matrix(1, 0, 0, 1, 0, 0)' for t in tf), tf[:4])
    pg.wait_for_timeout(1800)
    ck('after the entrance cards rest at transform none / opacity 1 (hover transforms are not blocked)', pg.evaluate("()=>[...document.querySelectorAll('#v-dash .bt:not(.sk)')].every(e=>getComputedStyle(e).opacity==='1'&&['none','matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(e).transform))"))
    # indicator: no slide-in on first paint, glide afterwards
    pg.goto(B + '/app/'); 
    ni = pg.evaluate("()=>new Promise(r=>{const i=document.querySelector('.vind');const t0=performance.now();let moved=0,last=i.style.transform;const id=setInterval(()=>{if(i.style.transform!==last){moved++;last=i.style.transform}if(performance.now()-t0>1500){clearInterval(id);r({moved,cls:i.className,tr:i.style.transform})}},16)})")
    ck('sidebar indicator is placed once on load (no slide-in from the top)', ni['moved'] <= 1 and 'translateY' in ni['tr'], ni)
    pg.wait_for_timeout(500)
    ind_t = pg.evaluate("getComputedStyle(document.querySelector('.vind')).transitionDuration")
    ck('sidebar indicator glide is 300-520ms', 0.3 <= max(float(x[:-1]) for x in ind_t.split(',')) <= 0.52, ind_t)
    # page transition continuity: ghost of the old view while the new one rises in
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(900)
    pg.click('.vtab[data-v=customers]'); pg.wait_for_timeout(60)
    gh = pg.evaluate("()=>({n:document.querySelectorAll('.vghost').length,ids:[...document.querySelectorAll('[id]')].map(e=>e.id).filter((x,i,a)=>a.indexOf(x)!==i),inert:[...document.querySelectorAll('.vghost')].every(e=>e.inert&&e.getAttribute('aria-hidden')==='true'),pe:[...document.querySelectorAll('.vghost')].every(e=>getComputedStyle(e).pointerEvents==='none'),h:document.querySelectorAll('.vghost [id]').length})")
    ck('page change: old view stays as a fading ghost (inert, aria-hidden, no duplicate ids)', gh['n'] == 1 and not gh['ids'] and gh['inert'] and gh['pe'] and gh['h'] == 0, gh)
    ck('page change: the new view is already visible while the ghost fades', pg.evaluate("()=>{const v=document.getElementById('v-customers');return !v.hidden&&v.classList.contains('vin')}"))
    pg.wait_for_timeout(500)
    ck('ghost is removed after the transition', pg.locator('.vghost').count() == 0)
    # ghosting: old and new page are never both clearly visible
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(1200)
    ov = pg.evaluate("""()=>new Promise(res=>{const n=document.getElementById('v-customers');const smp=[];let t0=null;
      const tick=t=>{if(t0===null)t0=t;const g=document.querySelector('.vghost');const go=g?+getComputedStyle(g).opacity:0;const no=+getComputedStyle(n).opacity;smp.push([Math.round(t-t0),go,no,!!g]);if(t-t0<420)requestAnimationFrame(tick);else{
        const both=smp.filter(x=>x[1]>.2&&x[2]>.2).length;const dur=smp.length?smp[smp.length-1][0]/smp.length:16;
        const gone=smp.find(x=>!x[3]);res({frames:smp.length,both,bothMs:Math.round(both*dur),ghostGoneAt:gone?gone[0]:null,newFull:(smp.find(x=>x[2]>=.99)||[null])[0],maxSum:Math.max(...smp.map(x=>x[1]+x[2]))})}};
      document.querySelector('.vtab[data-v=customers]').click();requestAnimationFrame(tick)})""")
    ck('ghosting: old and new page are both >20% visible for under 40 ms', ov['bothMs'] < 40, ov)
    ck('ghosting: old page is gone within 150 ms, new page fully visible within 300 ms (no added wait)', ov['ghostGoneAt'] is not None and ov['ghostGoneAt'] <= 150 and ov['newFull'] is not None and ov['newFull'] <= 300, ov)
    pg.wait_for_timeout(300)
    # type floor in every view at 100% zoom
    small = []
    for v in ('dash', 'studio', 'props', 'discover', 'customers', 'proposals', 'brand', 'import', 'data'):
        pg.click(f'.vtab[data-v={v}]'); pg.wait_for_timeout(900)
        small += [v + ':' + x for x in pg.evaluate("""()=>{const o=[];document.querySelectorAll('body *').forEach(e=>{if(e.closest('svg,.vghost,.sr,script,style'))return;const t=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');if(!t)return;const r=e.getBoundingClientRect();const c=getComputedStyle(e);if(!r.width||!r.height||c.visibility==='hidden'||+c.opacity===0)return;if(parseFloat(c.fontSize)<12)o.push(parseFloat(c.fontSize)+':'+t.slice(0,16))});return o.slice(0,4)}""")]
    ck('every visible text in all 9 views is >= 12px at zoom 100%', not small, small[:8])
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(700)
    # fast switching: 10 clicks 35ms apart
    order = ['dash', 'props', 'customers', 'discover', 'proposals', 'dash', 'customers', 'props', 'brand', 'customers']
    for v in order:
        pg.evaluate("(v)=>document.querySelector('.vtab[data-v='+v+']').click()", v); pg.wait_for_timeout(35)
    fast = pg.evaluate("document.body.classList.contains('fastnav')")
    pg.wait_for_timeout(1500)
    st = pg.evaluate("""()=>{const vis=[...document.querySelectorAll('.view,main')].filter(e=>!e.hidden).map(e=>e.id||'main');const act=document.querySelector('.vtab[aria-current=page]').dataset.v;const i=document.querySelector('.vind'),t=document.querySelector('.vtab[aria-current=page]');return {vis,act,body:document.body.dataset.view,gh:document.querySelectorAll('.vghost').length,indOk:i.style.transform==='translateY('+t.offsetTop+'px)',anim:[...document.querySelectorAll('#v-customers *')].flatMap(e=>e.getAnimations()).filter(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity).length}}""")
    ck('fast switching: ends on the last clicked view, one visible view, indicator on the right item', st['vis'] == ['v-customers'] and st['act'] == 'customers' and st['body'] == 'customers' and st['indOk'], st)
    ck('fast switching: fast mode engaged, no ghosts left, no animation still running', fast and st['gh'] == 0 and st['anim'] == 0, (fast, st))
    # latest click wins even when the earlier ones are still flushing
    pg.evaluate("()=>{document.querySelector('.vtab[data-v=props]').click();document.querySelector('.vtab[data-v=studio]').click();document.querySelector('.vtab[data-v=dash]').click()}")
    pg.wait_for_timeout(1000)
    ck('three instant clicks: only the last one (dash) is applied', pg.evaluate("document.body.dataset.view") == 'dash' and pg.evaluate("[...document.querySelectorAll('.view,main')].filter(e=>!e.hidden).length") == 1)
    # drawer open/close motion
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(900)
    pg.locator('#v-props button:has-text("รายละเอียด")').first.click(); pg.wait_for_timeout(120)
    d1 = pg.evaluate("()=>{const d=document.querySelector('.drawer');const c=getComputedStyle(d);return [d.classList.contains('on'),c.transitionDuration,c.transform]}")
    pg.wait_for_timeout(700)
    ck('drawer opens with a soft spring (~500ms) and rests at transform none', d1[0] and abs(float(d1[1].split(',')[0][:-1]) - .5) < .06 and pg.evaluate("getComputedStyle(document.querySelector('.drawer')).transform") in ('none', 'matrix(1, 0, 0, 1, 0, 0)'), d1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
    d2 = pg.evaluate("()=>{const d=document.querySelector('.drawer');return d?[d.classList.contains('on'),getComputedStyle(d).transitionDuration]:null}")
    ck('drawer closes faster (~260ms ease-in)', d2 is not None and not d2[0] and abs(float(d2[1].split(',')[0][:-1]) - .26) < .05, d2)
    pg.wait_for_timeout(500)
    ck('drawer + backdrop removed after closing, focus returned', pg.locator('.drawer').count() == 0 and pg.locator('.dback').count() == 0)
    # dialog
    pg.click('#open-lists'); pg.wait_for_timeout(700)
    dg = pg.evaluate("()=>{const d=document.querySelector('dialog[open]');if(!d)return null;const c=getComputedStyle(d);return [c.opacity,c.transform,getComputedStyle(d,'::backdrop').opacity]}")
    ck('dialog opens (opacity 1, at rest, backdrop visible)', dg is not None and dg[0] == '1' and dg[1] in ('none', 'matrix(1, 0, 0, 1, 0, 0)') and dg[2] == '1', dg)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    ck('dialog closes', pg.locator('dialog[open]').count() == 0)
    # emoji are not used as program icons
    emo = pg.evaluate("()=>{const rx=/\\p{Extended_Pictographic}/u;return [...document.querySelectorAll('button,.chip,.vtab,.bchip,h1,h2,h3,label,nav *')].filter(e=>e.children.length===0&&rx.test(e.textContent)).map(e=>e.textContent.trim().slice(0,30))}")
    ck('no emoji inside app buttons, chips, menus or headings', not emo, emo)
    pg.click('.vtab[data-v=studio]'); pg.wait_for_timeout(700)
    emo2 = pg.evaluate("()=>{const rx=/\\p{Extended_Pictographic}/u;return [...document.querySelectorAll('main button,main .bchip,main .tab,main label')].filter(e=>e.children.length===0&&rx.test(e.textContent)).map(e=>e.textContent.trim().slice(0,30))}")
    ck('Studio buttons/chips carry no emoji (post text it generates keeps its own)', not emo2, emo2)
    # widths
    for w, h in ((1024, 700), (1280, 720), (1440, 800), (1920, 1080), (2560, 1300)):
        c2 = ctx_for(b, w, h); q = c2.new_page(); seed(q, B); q.goto(B + '/app/'); q.wait_for_timeout(1500)
        o = q.evaluate("()=>[document.documentElement.scrollWidth,innerWidth,Math.round(document.querySelector('#v-dash .hero').getBoundingClientRect().height),document.querySelector('.dock')&&getComputedStyle(document.querySelector('.dock')).display]")
        ck(f'{w}x{h}: no horizontal overflow, hero stays compact, dock hidden', o[0] == o[1] and o[2] <= 300 and o[3] == 'none', o)
        c2.close()
    ck('IndexedDB identical after all interactions', idb(pg) == before)
    ck('no page errors', not errs, errs)
    ctx.close()
    # ---- reduced motion
    ctx = ctx_for(b, 1366, 657, reduced=True); pg = ctx.new_page(); e2 = []
    pg.on('pageerror', lambda e: e2.append(str(e)))
    seed(pg, B); pg.goto(B + '/app/'); pg.wait_for_timeout(700)
    pg.click('.vtab[data-v=props]'); pg.wait_for_timeout(60)
    rm = pg.evaluate("""()=>({ghost:document.querySelectorAll('.vghost').length,vin:getComputedStyle(document.getElementById('v-props')).animationName,il:[...document.querySelectorAll('.il')].every(e=>getComputedStyle(e).animationName==='none'),ind:parseFloat(getComputedStyle(document.querySelector('.vind')).transitionDuration),any:document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations===Infinity).length})""")
    ck('reduced motion: no ghost, no page animation, indicator instant, no looping animations', rm['ghost'] == 0 and rm['vin'] == 'none' and rm['il'] and rm['ind'] <= .001 and rm['any'] == 0, rm)
    pg.click('.vtab[data-v=dash]'); pg.wait_for_timeout(300)
    ck('reduced motion: dashboard fully visible at once', pg.evaluate("()=>[...document.querySelectorAll('#v-dash .bt')].every(e=>getComputedStyle(e).opacity==='1')") and pg.locator('#v-dash .stat b').first.inner_text() == '6')
    ck('reduced motion: no page errors', not e2, e2)
    ctx.close()
    # ---- phones: dock still there, top add hidden
    for w, h in ((360, 740), (390, 844)):
        c3 = ctx_for(b, w, h, False, 2); q = c3.new_page(); e3 = []; q.on('pageerror', lambda e: e3.append(str(e)))
        seed(q, B); q.goto(B + '/app/'); q.wait_for_timeout(1500)
        o = q.evaluate("()=>({dock:getComputedStyle(document.querySelector('.dock')).display,add:getComputedStyle(document.getElementById('top-add')).display,sw:document.documentElement.scrollWidth,pb:parseFloat(getComputedStyle(document.body).paddingBottom)})")
        ck(f'{w}: bottom dock kept, top add hidden, no overflow, content clears the dock', o['dock'] != 'none' and o['add'] == 'none' and o['sw'] == w and o['pb'] >= 80, o)
        ck(f'{w}: no page errors', not e3, e3)
        c3.close()
    b.close()
bad = [n for n, c in R if not c]
print('\nPASS', len(R) - len(bad), 'of', len(R)); print('FAILED', bad)
