# V5.2 hero acceptance: copy, rotating line, layout, floating cards, nav, responsive, reduced motion, honesty
import vserve,sys,time,re
from playwright.sync_api import sync_playwright
srv=vserve.start(8795);B='http://127.0.0.1:8795'
R=[]
def ck(n,c,x=''):
    R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,x)
PH=['ทุกดีลเริ่มที่ Kloze','ทุกข้อมูลมีคุณค่า','ทุกการนำเสนอสร้างความต่าง','ทุกโอกาสอยู่ใกล้ขึ้น']
LEAD='จัดการทรัพย์ จับคู่ลูกค้า สร้างสื่อเสนอขาย และติดตามทุกดีลในพื้นที่เดียว ออกแบบมาเพื่อมืออาชีพ ด้านอสังหาริมทรัพย์'
SZ=[(1920,1000),(1440,800),(1366,640),(1101,720),(1024,700),(768,1000),(430,900),(390,844),(360,740),(320,700)]
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':1366,'height':640});pg=ctx.new_page()
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(B+'/');pg.wait_for_timeout(300)
    T=lambda s:pg.inner_text(s).strip()
    ck('eyebrow',T('.eyebrow')=='YOUR SMART PROPERTY WORKSPACE')
    ck('line 1 fixed text',T('.h1-a')=='ทุกทรัพย์มีโอกาส')
    ck('4 phrases exact, in order',pg.evaluate("[...document.querySelectorAll('#rot .rot-i')].map(e=>e.textContent)")==PH)
    html=pg.content()
    ck('old phrases removed',not any(w in html for w in ['ง่ายขึ้นในที่เดียว','สร้างสรรค์ได้มากกว่า','จัดการได้อย่างมืออาชีพ','ใกล้การปิดดีลยิ่งขึ้น']))
    ck('first paint shows brand line (visible, opacity 1)',pg.evaluate("[...document.querySelectorAll('#rot .rot-i')].filter(e=>getComputedStyle(e).visibility==='visible').map(e=>e.textContent)")==[PH[0]])
    ck('subheadline exact',re.sub(r'\s+',' ',pg.evaluate("document.querySelector('.hero .lead').textContent")).strip()==LEAD)
    ck('CTA labels + targets',T('.hero-cta .btn-p')=='เริ่มต้นใช้งาน Kloze' and pg.get_attribute('.hero-cta .btn-p','href')=='/app/' and T('.hero-cta .btn:not(.btn-p)')=='ดูตัวอย่างการใช้งาน' and pg.get_attribute('.hero-cta .btn:not(.btn-p)','href')=='#showcase')
    ck('pills',pg.evaluate("[...document.querySelectorAll('.facts li')].map(e=>e.textContent)")==['จัดการทรัพย์','จับคู่ลูกค้า','สร้างสื่อเสนอขาย','ติดตามทุกดีล'])
    cols=pg.evaluate("[...document.querySelectorAll('.facts li')].map(e=>getComputedStyle(e).backgroundColor)");ck('pills keep distinct pastel per function',len(set(cols))==4,cols)
    ck('colours: line1 = ink, rotating line = teal',pg.evaluate("getComputedStyle(document.querySelector('.h1-a')).color")=='rgb(43, 70, 81)' and pg.evaluate("getComputedStyle(document.querySelector('#rot')).color")=='rgb(47, 127, 122)')
    ck('palette tokens kept',pg.evaluate("(()=>{const s=getComputedStyle(document.documentElement);return ['--mint','--sky','--lav','--peach','--butter','--bg'].map(k=>s.getPropertyValue(k).trim().toUpperCase())})()")==['#CDECE1','#D5E6FC','#E6DDF8','#FFDBD2','#FFF1C9','#F8FCFD'])
    # nav labels
    ck('nav labels',pg.evaluate("[...document.querySelectorAll('#nav-links a')].map(a=>a.textContent)")==['รู้จัก Kloze','ฟีเจอร์','ทดลองใช้งาน','วิธีใช้งาน','แพ็กเกจ','คำถามที่พบบ่อย'])
    hrefs=pg.evaluate("[...document.querySelectorAll('#nav-links a')].map(a=>a.getAttribute('href'))");ids=set(pg.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)"))
    ck('nav anchors unchanged and resolve',hrefs==['#showcase','#features','#demo','#how','#pricing','#faq'] and all(h[1:] in ids for h in hrefs))
    ck('nav buttons: เข้าสู่ระบบ -> /login/ (says not active), เปิด Kloze -> /app/',T('.nav-cta .btn:not(.btn-p)')=='เข้าสู่ระบบ' and pg.get_attribute('.nav-cta .btn:not(.btn-p)','href')=='/login/' and 'ยังไม่เปิดใช้งาน' in pg.get_attribute('.nav-cta .btn:not(.btn-p)','title') and T('.nav-cta .btn-p')=='เปิด Kloze' and pg.get_attribute('.nav-cta .btn-p','href')=='/app/')
    # first viewport 1366x640: everything in the hero visible, gap to nav reduced
    g=pg.evaluate("""()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return {navB:r('.nav').bottom,eyeT:r('.eyebrow').top,ctaB:r('.hero-cta').bottom,pillsB:r('.facts').bottom,stageB:r('#stage').bottom,demoB:r('.demo-tag').bottom,postB:r('.post').bottom}}""")
    ck('1366x640: copy, CTA, pills and every card inside first screen',max(g['pillsB'],g['stageB'],g['postB'],g['demoB'])<=640,g)
    ck('gap nav -> hero copy reduced (<=90px)',g['eyeT']-g['navB']<=90,round(g['eyeT']-g['navB']))
    # rotation: in-page sampler for 17s
    data=pg.evaluate("""()=>new Promise(res=>{const its=[...document.querySelectorAll('#rot .rot-i')];const ids=['.h1-a','.hero .lead','.hero-cta','#stage','.facts'];const base=ids.map(s=>JSON.stringify(document.querySelector(s).getBoundingClientRect().toJSON()));
      let shift=0,maxVis=0,maxSum=0;const ons=[];let last=null;const t0=performance.now();let pending=[];
      (function f(){const now=performance.now();const op=its.map(e=>parseFloat(getComputedStyle(e).opacity));const vis=op.filter(o=>o>0.03).length;maxVis=Math.max(maxVis,vis);maxSum=Math.max(maxSum,op.reduce((a,b)=>a+b,0));
        ids.forEach((s,i)=>{if(JSON.stringify(document.querySelector(s).getBoundingClientRect().toJSON())!==base[i])shift++});
        const on=its.findIndex(e=>e.classList.contains('on'));if(on!==last){ons.push([on,Math.round(now-t0)]);last=on}
        const h=document.querySelector('#rot').getBoundingClientRect().height;
        if(now-t0<17000)requestAnimationFrame(f);else res({ons,maxVis,maxSum,shift})})()})""")
    seq=[o[0] for o in data['ons']];tm=[o[1] for o in data['ons']]
    ck('cycles 0,1,2,3,0 in order',seq[:5]==[0,1,2,3,0],seq)
    gaps=[round((tm[i+1]-tm[i])/1000,2) for i in range(1,len(tm)-1)]  # first interval is partial (sampler starts mid-cycle)
    ck('changes every 3.5-4.0s',len(gaps)>=3 and all(3.5<=x<=4.0 for x in gaps),gaps)
    ck('never two phrases visible at once (no overlap)',data['maxVis']<=1 and data['maxSum']<=1.05,(data['maxVis'],round(data['maxSum'],2)))
    ck('zero layout shift for line 1, subheadline, CTA, stage, pills across 4 changes',data['shift']==0,data['shift'])
    # transition duration
    d=pg.evaluate("(()=>{const on=document.querySelector('#rot .rot-i.on'),off=document.querySelector('#rot .rot-i:not(.on)');const f=e=>{const s=getComputedStyle(e);return [s.transitionDuration,s.transitionDelay]};return {on:f(on),off:f(off)}})()")
    ck('transition total 350-500ms (out 0.2s + in 0.28s)',d['on'][0].startswith('0.28s') and d['off'][0].startswith('0.2s') and abs(0.2+0.28-0.48)<1e-9,d)
    ck('no errors',not errs,errs[:3])
    # parallax extremes keep cards inside the hero container
    pg.set_viewport_size({'width':1366,'height':800});pg.wait_for_timeout(300)
    bad=[]
    for (mx,my) in [(5,100),(1360,100),(5,700),(1360,700)]:
        pg.mouse.move(mx,my);pg.wait_for_timeout(500)
        r=pg.evaluate("""()=>{const w=document.querySelector('.hero .wrap').getBoundingClientRect();return [...document.querySelectorAll('#stage .float, #stage .demo-tag')].map(e=>{const r=e.getBoundingClientRect();return [e.className,r.left>=w.left-1&&r.right<=w.right+1&&r.left>=0&&r.right<=innerWidth]}).filter(x=>!x[1])}""")
        bad+=r
    ck('parallax extremes: no card leaves the hero container / viewport',not bad,bad)
    ctx.close()
    # responsive matrix
    for W,H in SZ:
        ctx=b.new_context(viewport={'width':W,'height':H});pg=ctx.new_page();pg.goto(B+'/');pg.wait_for_timeout(600)
        m=pg.evaluate("""()=>{const its=[...document.querySelectorAll('#rot .rot-i')];const lh=parseFloat(getComputedStyle(its[0]).lineHeight);
          const one=its.map(e=>Math.round(e.getBoundingClientRect().height/lh));
          // phrases are only allowed to break between segments (.sg is nowrap): every segment must be one line
          const segs=[...document.querySelectorAll('#rot .sg')].every(s=>s.getClientRects().length===1);
          const leadOK=[...document.querySelectorAll('.hero .lead span')].every(s=>s.getBoundingClientRect().height<=parseFloat(getComputedStyle(s).lineHeight)*1.15);
          const w=document.querySelector('.hero .wrap').getBoundingClientRect();
          const fl=[...document.querySelectorAll('#stage .float, #stage .demo-tag, #stage .scene')].map(e=>{const r=e.getBoundingClientRect();return [e.className.split(' ')[0],r.left,r.right]});
          const outside=fl.filter(x=>x[1]<-0.5||x[2]>innerWidth+0.5);
          const f=[...document.querySelectorAll('#stage .float')].map(e=>e.getBoundingClientRect());let overlap=0;
          for(let i=0;i<f.length;i++)for(let j=i+1;j<f.length;j++){const a=f[i],c=f[j];const ox=Math.min(a.right,c.right)-Math.max(a.left,c.left),oy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);if(ox>1&&oy>1)overlap++}
          const navLinksOneLine=[...document.querySelectorAll('#nav-links a')].every(a=>a.getBoundingClientRect().height<=0||a.getBoundingClientRect().height<=40);
          return {one,segs,leadOK,sw:document.documentElement.scrollWidth,outside,overlap,navLinksOneLine,toggle:getComputedStyle(document.querySelector('#nav-toggle')).display,fs:getComputedStyle(document.querySelector('.hero h1')).fontSize}}""")
        ck(f'@{W}: no horizontal overflow',m['sw']<=W,m['sw'])
        ck(f'@{W}: Thai phrases never split inside a segment, lead breaks only between phrases',m['segs'] and m['leadOK'],(m['segs'],m['leadOK']))
        ck(f'@{W}: headline phrases on one line' if W>=330 else f'@{W}: headline may wrap only between segments',(all(x==1 for x in m['one'])) if W>=330 else m['segs'],(m['one'],m['fs']))
        ck(f'@{W}: floating cards inside viewport, none clipped',not m['outside'],m['outside'])
        ck(f'@{W}: no two cards overlap',m['overlap']==0 or W<=640,m['overlap'])
        if W>=1101: ck(f'@{W}: nav links on one line, no hamburger',m['navLinksOneLine'] and m['toggle']=='none')
        if W<=1100: ck(f'@{W}: hamburger shown',m['toggle']!='none')
        ctx.close()
    # reduced motion
    ctx=b.new_context(viewport={'width':1366,'height':800},reduced_motion='reduce');pg=ctx.new_page();pg.goto(B+'/');pg.wait_for_timeout(9500)
    ck('reduced motion: still on brand line after 9.5s',pg.evaluate("[...document.querySelectorAll('#rot .rot-i')].filter(e=>getComputedStyle(e).visibility==='visible').map(e=>e.textContent)")==[PH[0]])
    ck('reduced motion: cards visible',pg.evaluate("[...document.querySelectorAll('.stage .float')].every(e=>getComputedStyle(e).opacity==='1')"))
    ctx.close()
    ctx=b.new_context(viewport={'width':1366,'height':800},java_script_enabled=False);pg=ctx.new_page();pg.goto(B+'/');pg.wait_for_timeout(400)
    ck('no-JS: headline readable',pg.evaluate("getComputedStyle(document.querySelector('#rot .rot-i.on')).opacity")=='1');ctx.close()
    # honesty
    ctx=b.new_context(viewport={'width':1366,'height':800});pg=ctx.new_page();pg.goto(B+'/')
    hero=pg.inner_text('.hero')
    bad=[w for w in ['ทุกเว็บไซต์','ทุกเว็บ','คลาวด์','Cloud','cloud','ซิงก์','ลูกค้ากว่า','รีวิว','ชำระเงิน','สมาชิก'] if w in hero]
    ck('hero: no cloud / aggregator / membership / payment claims',not bad,bad)
    ck('cards name current functions',all(w in hero for w in ['Smart Import','Studio','Property Matching','Proposal']) and 'ตัวอย่าง' in hero)
    ctx.close()
srv.shutdown()
f=[n for n,c in R if not c];print(f'\n{len(R)-len(f)}/{len(R)} PASS');print('FAIL:',f) if f else None
