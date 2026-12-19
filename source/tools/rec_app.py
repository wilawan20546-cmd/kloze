import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,os,asyncio,base64,time,json,shutil
sys.path.insert(0,(KT))
import vserve
from playwright.async_api import async_playwright
srv=vserve.start(8860);B='http://127.0.0.1:8860'
W,H=1366,768
OUT=(KOUT+'/rec_app');shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT)
CUR="""(()=>{const d=document.createElement('div');d.id='rec-cur';d.style.cssText='position:fixed;z-index:2147483647;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:rgba(243,120,160,.5);border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.3);pointer-events:none;left:-40px;top:-40px;transition:transform 80ms';document.documentElement.appendChild(d);addEventListener('mousemove',e=>{d.style.left=e.clientX+'px';d.style.top=e.clientY+'px'},true);addEventListener('mousedown',()=>{d.style.transform='scale(.65)'},true);addEventListener('mouseup',()=>{d.style.transform=''},true)})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':W,'height':H},device_scale_factor=1,reduced_motion='no-preference',accept_downloads=True)
        await ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.abort())
        await ctx.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=''))
        await ctx.route('**/fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
        pg=await ctx.new_page()
        # separate sample data (never real user data): restore the demo backup into this throw-away profile
        await pg.goto(B+'/app/#data');await pg.wait_for_timeout(1200)
        await pg.set_input_files('#v-data input[type=file]',(KFIX+'/demo_backup.json'))
        async with pg.expect_download(): await pg.click('text=ตรวจและกู้คืน')
        await pg.wait_for_timeout(800)
        await pg.evaluate("localStorage.removeItem('kloze.sidebar')")
        await pg.goto('about:blank')
        cdp=await ctx.new_cdp_session(pg);frames=[]
        def on_frame(ev):
            frames.append((ev['metadata']['timestamp'],ev['data']))
            asyncio.ensure_future(cdp.send('Page.screencastFrameAck',{'sessionId':ev['sessionId']}))
        cdp.on('Page.screencastFrame',on_frame)
        await cdp.send('Page.startScreencast',{'format':'jpeg','quality':92,'maxWidth':W,'maxHeight':H,'everyNthFrame':1})
        t0=time.time()
        def T(): return round(time.time()-t0,1)
        log=[]
        async def mark(s): log.append((T(),s));print(T(),s,flush=True)
        async def glide(sel,steps=18):
            bb=await pg.locator(sel).first.bounding_box();await pg.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2,steps=steps)
        async def click(sel,after=0):
            await glide(sel);await pg.wait_for_timeout(120);await pg.mouse.down();await pg.wait_for_timeout(60);await pg.mouse.up();await pg.wait_for_timeout(after)
        async def hover(sel,ms=700):
            await glide(sel);await pg.wait_for_timeout(ms)
        async def wheel(total,step=60,gap=16):
            n=abs(total)//step
            for _ in range(n): await pg.mouse.wheel(0,step if total>0 else -step);await pg.wait_for_timeout(gap)
        await mark('open /app/ (dashboard first open)')
        await pg.goto(B+'/app/');await pg.evaluate(CUR);await pg.mouse.move(700,420)
        await pg.wait_for_timeout(4200)
        await mark('scroll dashboard');await wheel(900);await pg.wait_for_timeout(800);await wheel(-900);await pg.wait_for_timeout(700)
        await mark('studio');await click('.vtab[data-v=studio]',2800)
        await mark('props');await click('.vtab[data-v=props]',2300)
        await mark('hover/click card buttons');await hover('#v-props .favbtn',500);await hover('#v-props button:has-text("เลือก")',500)
        await click('#v-props button:has-text("รายละเอียด")',2600)
        await mark('close drawer');await click('aside.drawer.on button[aria-label=ปิด], aside.drawer.on button:has-text("ปิด")',1200)
        await mark('search in props');await click('#v-props input.in');await pg.keyboard.type('คอนโด',delay=130);await pg.wait_for_timeout(1500)
        await pg.keyboard.press('Control+A');await pg.keyboard.press('Backspace');await pg.wait_for_timeout(900)
        await mark('discover');await click('.vtab[data-v=discover]',2800)
        await mark('customers');await click('.vtab[data-v=customers]',2300)
        await hover('#v-customers button:has-text("จับคู่") >> nth=0',600)
        await mark('add customer drawer');await click('#v-customers button:has-text("เพิ่มลูกค้า")',2200)
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(1000)
        await mark('proposals');await click('.vtab[data-v=proposals]',2300)
        await mark('switch back and forth')
        for v in ['dash','props','customers','dash','studio','props','proposals','dash']:
            await click(f'.vtab[data-v={v}]',900)
        await mark('collapse sidebar');await click('#sb-toggle',1600)
        await hover('.vtab[data-v=props]',1100);await click('.vtab[data-v=props]',1500)
        await mark('expand sidebar');await click('#sb-toggle',1600)
        await mark('scroll props');await wheel(1200);await pg.wait_for_timeout(700);await wheel(-1200);await pg.wait_for_timeout(1200)
        total=T();await mark('end')
        await cdp.send('Page.stopScreencast');await pg.wait_for_timeout(300)
        await b.close()
    print('frames',len(frames),'dur',total)
    # write frames + concat list with the REAL timestamps (no retiming, no speed-up)
    lst=[]
    for i,(ts,d) in enumerate(frames):
        fn=f'{OUT}/f{i:05d}.jpg';open(fn,'wb').write(base64.b64decode(d))
    with open(f'{OUT}/list.txt','w') as f:
        for i,(ts,d) in enumerate(frames):
            dur=(frames[i+1][0]-ts) if i+1<len(frames) else 0.04
            f.write(f"file 'f{i:05d}.jpg'\nduration {dur:.5f}\n")
        f.write(f"file 'f{len(frames)-1:05d}.jpg'\n")
    span=frames[-1][0]-frames[0][0]
    print('capture span %.1fs, avg %.1f fps'%(span,len(frames)/span))
    gaps=sorted([frames[i+1][0]-frames[i][0] for i in range(len(frames)-1)])
    print('median frame gap ms %.1f, p95 %.1f, max %.1f'%(gaps[len(gaps)//2]*1000,gaps[int(len(gaps)*.95)]*1000,gaps[-1]*1000))
    json.dump({'log':log,'frames':len(frames),'span':span},open(OUT+'/meta.json','w'))
asyncio.run(main())
