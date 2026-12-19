from seed import *
import re,json
SKIP=re.compile(r'ลบ|ล้าง|กู้คืน|นำเข้าไฟล์สำรอง|รีเซ็ต')
with sync_playwright() as p:
    b=p.chromium.launch();ctx,pg,errs=seeded(b)
    bad=[]
    for v,lab in (('dash','ภาพรวม'),('studio','สตูดิโอ'),('props','ทรัพย์ของฉัน'),('discover','ค้นหาทรัพย์'),('customers','ลูกค้า'),('import','นำเข้า'),('data','ข้อมูล')):
        nav(pg,lab);pg.wait_for_timeout(500)
        sel=f'#v-{v} button, #v-{v} a[href]' if v!='studio' else 'main button, main a[href]'
        n=pg.locator(sel).count();print(v,'controls',n)
        for i in range(n):
            nav(pg,lab) if pg.get_attribute('body','data-view')!=v else None
            el=pg.locator(sel).nth(i)
            try:
                if not el.is_visible() or el.is_disabled(): continue
                txt=(el.inner_text() or el.get_attribute('aria-label') or '').strip()[:40]
                if SKIP.search(txt+(el.get_attribute('aria-label') or '')): continue
                if el.get_attribute('type')=='submit' and v=='studio': pass
                before=pg.evaluate("document.body.innerText.length+'|'+document.querySelectorAll('.drawer,.toast,dialog[open],.confetti').length+'|'+location.hash+'|'+document.body.dataset.view+'|'+document.querySelectorAll('[aria-pressed=true],[aria-selected=true],:checked').length+'|'+document.body.innerHTML.length")
                dl=[];pg.once('download',lambda d:dl.append(1));pop=[];pg.once('popup',lambda d:pop.append(1))
                el.click(timeout=2500);pg.wait_for_timeout(350)
                after=pg.evaluate("document.body.innerText.length+'|'+document.querySelectorAll('.drawer,.toast,dialog[open],.confetti').length+'|'+location.hash+'|'+document.body.dataset.view+'|'+document.querySelectorAll('[aria-pressed=true],[aria-selected=true],:checked').length+'|'+document.body.innerHTML.length")
                if before==after and not dl and not pop: bad.append((v,i,txt,'no visible effect'))
                pg.keyboard.press('Escape');pg.wait_for_timeout(200)
                if pg.get_attribute('body','data-view')!=v: nav(pg,lab);pg.wait_for_timeout(300)
            except Exception as e:
                bad.append((v,i,(el.inner_text() if el.count() else '')[:30],'ERR '+str(e)[:90]))
                try: pg.keyboard.press('Escape')
                except: pass
    print('\n'.join(map(str,bad)));print('page errors',[e for e in errs if 'ERR_FAILED' not in e])
    b.close()
