import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
# usage: rec2.py <label> <root> <port> <scenario: switch|full>
import sys,os,asyncio,base64,time,json,shutil
sys.path.insert(0,(KT))
import vserve
from playwright.async_api import async_playwright
label,root,port,scen=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4]
srv=vserve.start(port,root);B='http://127.0.0.1:%d'%port
W,H=int(os.environ.get('REC_W',1366)),int(os.environ.get('REC_H',768));DSF=int(os.environ.get('REC_DSF',1));PHOTOS=os.environ.get('B1_PHOTOS')=='1'
OUT=(KOUT+'/rec_%s_%s')%(label,scen);shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT)
CUR=open((KT+'/../tools/rec_cursor.js')).read() if os.path.exists((KT+'/../tools/rec_cursor.js')) else ''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':W,'height':H},device_scale_factor=DSF,reduced_motion='no-preference',accept_downloads=True)
        await ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.abort())
        await ctx.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=''))
        await ctx.route('**/fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
        pg=await ctx.new_page()
        await pg.goto(B+'/app/#data');await pg.wait_for_timeout(1200)
        await pg.set_input_files('#v-data input[type=file]',(KFIX+'/demo_backup.json'))
        async with pg.expect_download(): await pg.click('text=ตรวจและกู้คืน')
        await pg.wait_for_timeout(800)
        if scen=='b1':
            import b1_seed
            await pg.goto(B+'/app/#discover');await pg.wait_for_timeout(900)
            await pg.click('#v-discover summary:has-text("เชื่อมต่อแหล่งข้อมูล")');await pg.fill('#v-discover details input[type=text]','พาร์ตเนอร์ตัวอย่าง');await pg.check('#v-discover details input[type=checkbox]')
            await pg.set_input_files('#v-discover input[type=file]',KT+'/fx/feed.json');await pg.click('button:has-text("อ่านไฟล์ฟีด")');await pg.wait_for_timeout(900)
            await pg.click('#v-discover button:has-text("ยืนยันบันทึก")');await pg.wait_for_timeout(700)
            await pg.evaluate(b1_seed.EDIT)
            if PHOTOS:
                import b1_photos
                await pg.evaluate(b1_photos.EDIT_PHOTOS,b1_photos.photo_sets(os.environ.get('B1_REAL_PHOTO')))
        await pg.evaluate("localStorage.removeItem('kloze.sidebar')")
        await pg.goto('about:blank')
        cdp=await ctx.new_cdp_session(pg);frames=[]
        def on_frame(ev):
            frames.append((ev['metadata']['timestamp'],ev['data']))
            asyncio.ensure_future(cdp.send('Page.screencastFrameAck',{'sessionId':ev['sessionId']}))
        cdp.on('Page.screencastFrame',on_frame)
        await cdp.send('Page.startScreencast',{'format':'jpeg','quality':92,'maxWidth':W*DSF,'maxHeight':H*DSF,'everyNthFrame':1})
        t0=time.time();T=lambda:round(time.time()-t0,1)
        async def mark(s): print(T(),s,flush=True)
        async def glide(sel,steps=16):
            try: await pg.locator(sel).first.scroll_into_view_if_needed(timeout=3000)
            except Exception: pass
            bb=await pg.locator(sel).first.bounding_box();await pg.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2,steps=steps)
        async def click(sel,after=0,steps=16):
            await glide(sel,steps);await pg.wait_for_timeout(90);await pg.mouse.down();await pg.wait_for_timeout(50);await pg.mouse.up();await pg.wait_for_timeout(after)
        async def hover(sel,ms=700): await glide(sel);await pg.wait_for_timeout(ms)
        async def wheel(total,step=60,gap=16):
            for _ in range(abs(total)//step): await pg.mouse.wheel(0,step if total>0 else -step);await pg.wait_for_timeout(gap)
        tab=(lambda v:'.vtab[data-v=%s]'%v) if W>=1024 else (lambda v:'.dk[data-v=%s]'%v)
        await mark('open');await pg.goto(B+'/app/');await pg.evaluate(CUR);await pg.mouse.move(700,420);await pg.wait_for_timeout(3000)
        if scen=='switch':
            await mark('menu switching, normal pace')
            for v in ['studio','props','discover','customers','proposals','dash']: await click(tab(v),1700)
            await mark('fast switching (350 ms between clicks)')
            for v in ['props','customers','discover','dash','props','customers']: await click(tab(v),0,steps=8);await pg.wait_for_timeout(200)
            await pg.wait_for_timeout(1800)
            await mark('back and forth')
            for v in ['dash','props','dash','customers','props','dash']: await click(tab(v),950)
            await mark('collapse sidebar and switch');await click('#sb-toggle',1500)
            for v in ['props','customers','dash']: await click(tab(v),1100)
            await click('#sb-toggle',1500)
        elif scen=='b1':
            await click(tab('props'),2200)
            await mark('card hover / press');await hover('#v-props .gcard:nth-child(2)',900);await hover('#v-props .gcard:nth-child(3)',700);await hover('#v-props .gcard:nth-child(2) .btn.ib',1100)
            await mark('filter panel + chip');await click('#v-props .fbtn',900)
            pg_sel=pg.locator('#v-props select[aria-label="สถานะ"]');await glide('#v-props select[aria-label="สถานะ"]');await pg_sel.select_option('sold');await pg.wait_for_timeout(1500)
            await click('#v-props .fchip',1200);await click('#v-props .segx button:has-text("ให้เช่า")',1300);await click('#v-props .segx button:has-text("ทั้งหมด")',1200)
            await click('#v-props .fbtn',900);await mark('empty state');await click('#v-props input[type=search]',300);await pg.keyboard.type('ไม่มีทางเจอ',delay=60);await pg.wait_for_timeout(1500)
            await click('#v-props .empty-state button:has-text("ล้างตัวกรอง")',1500)
            await mark('grid <-> list');await click('.vt button[aria-label="แสดงแบบรายการ"]',1800);await click('.vt button[aria-label="แสดงแบบการ์ด"]',1800)
            await mark('detail drawer')
            try: await pg.wait_for_selector('#v-props .gcard:nth-child(1) button:has-text("รายละเอียด")',timeout=4000)
            except Exception: await pg.screenshot(path='/tmp/rec_fail.png');print('NO CARD',await pg.evaluate("document.body.getAttribute('data-view')+' '+document.querySelectorAll('#v-props .gcard').length"),flush=True)
            await click('#v-props .gcard:nth-child(1) button:has-text("รายละเอียด")',1800)
            await glide('aside.drawer.on .dbody',10);await wheel(900,45,20);await pg.wait_for_timeout(700);await wheel(-900,45,20)
            await click('aside.drawer.on button[aria-label=ปิด]',1200)
            await mark('compare');await click('#v-props .gcard:nth-child(1) .selbtn',250);await click('#v-props .gcard:nth-child(2) .selbtn',250);await click('#v-props .gcard:nth-child(4) .selbtn',700)
            await click('button:has-text("เปรียบเทียบ")',2600);await pg.keyboard.press('Escape');await pg.wait_for_timeout(900)
            await mark('discover');await click(tab('discover'),2000);await click('#v-discover .gcard button:has-text("ดูด่วน")',2200);await pg.keyboard.press('Escape');await pg.wait_for_timeout(800)
            await mark('fast switching')
            for v in ['props','customers','discover','props','dash','props']: await click(tab(v),0,steps=8);await pg.wait_for_timeout(220)
            await pg.wait_for_timeout(1800)
        else:
            await mark('scroll dashboard');await wheel(1100);await pg.wait_for_timeout(800);await wheel(-1100);await pg.wait_for_timeout(600)
            await mark('menus')
            for v in ['studio','props']: await click(tab(v),1800)
            await hover('#v-props .favbtn',500);await hover('#v-props button:has-text("เลือก")',500)
            await click('#v-props button:has-text("รายละเอียด")',2300)
            await click('aside.drawer.on button[aria-label=ปิด]',1100)
            for v in ['discover','customers']: await click(tab(v),1800)
            await click('#v-customers button:has-text("เพิ่มลูกค้า")',2000);await pg.keyboard.press('Escape');await pg.wait_for_timeout(900)
            await click(tab('proposals'),1800)
            await mark('quick add (top bar)');await click(tab('dash'),1300);await click('#top-add',1800);await click('.qmenu .q-it:has-text("ลูกค้าใหม่")',1800);await pg.keyboard.press('Escape');await pg.wait_for_timeout(700)
            await mark('fast switching')
            for v in ['props','customers','discover','dash']: await click(tab(v),0,steps=8);await pg.wait_for_timeout(200)
            await pg.wait_for_timeout(1500)
            await mark('collapse/expand sidebar');await click('#sb-toggle',1500);await hover(tab('props'),1000);await click(tab('props'),1400);await click('#sb-toggle',1500)
            await click(tab('dash'),1500);await mark('scroll');await wheel(1300);await pg.wait_for_timeout(700);await wheel(-1300);await pg.wait_for_timeout(1000)
        total=T();await mark('end')
        await cdp.send('Page.stopScreencast');await pg.wait_for_timeout(300);await b.close()
    for i,(ts,d) in enumerate(frames): open(f'{OUT}/f{i:05d}.jpg','wb').write(base64.b64decode(d))
    with open(f'{OUT}/list.txt','w') as f:
        for i,(ts,d) in enumerate(frames):
            dur=(frames[i+1][0]-ts) if i+1<len(frames) else 0.04
            f.write(f"file 'f{i:05d}.jpg'\nduration {dur:.5f}\n")
        f.write(f"file 'f{len(frames)-1:05d}.jpg'\n")
    span=frames[-1][0]-frames[0][0];gaps=sorted(frames[i+1][0]-frames[i][0] for i in range(len(frames)-1))
    late=sum(1 for g in gaps if g<0.1 and g>0.025)/max(1,sum(1 for g in gaps if g<0.1))
    print('frames',len(frames),'span %.1fs avg %.1f fps; median gap %.1f ms; p95 %.1f ms; late(>25ms) %.1f%%'%(span,len(frames)/span,gaps[len(gaps)//2]*1000,gaps[int(len(gaps)*.95)]*1000,late*100))
    json.dump({'frames':len(frames),'span':span,'late':late},open(OUT+'/meta.json','w'))
asyncio.run(main())
