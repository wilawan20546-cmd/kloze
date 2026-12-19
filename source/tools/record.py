import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,os,glob,shutil
sys.path.insert(0,(KT))
import vserve
from playwright.sync_api import sync_playwright
mode=sys.argv[1]            # desktop | mobile
srv=vserve.start(8830 if mode=='desktop' else 8831);B=f'http://127.0.0.1:{8830 if mode=="desktop" else 8831}'
W,H=(1280,720) if mode=='desktop' else (390,844)
out=f'{KOUT}/vid_{mode}';shutil.rmtree(out,ignore_errors=True);os.makedirs(out)
STUB="""KlozeAuth.configure({name:'stub',signIn:async d=>{await new Promise(r=>setTimeout(r,500));return d.password==='correct-horse'?{user:{email:d.email}}:{error:'invalid_credentials',message:'อีเมลหรือรหัสผ่านไม่ถูกต้อง'}},signUp:async d=>({notice:'ส่งอีเมลยืนยันแล้ว'})})"""
OVER="""(()=>{if(document.getElementById('rec-cap'))return;const c=document.createElement('div');c.id='rec-cap';c.style.cssText='position:fixed;left:50%;__POS__;transform:translateX(-50%);z-index:99999;max-width:92vw;padding:10px 18px;border-radius:999px;background:rgba(255,253,248,.97);color:#2B4651;font:600 __FS__px/1.4 Prompt,system-ui,sans-serif;box-shadow:0 10px 30px -10px rgba(60,60,120,.5);text-align:center;pointer-events:none';c.textContent='';document.body.appendChild(c);const d=document.createElement('div');d.id='rec-cur';d.style.cssText='position:fixed;z-index:99999;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(243,120,160,.55);border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25);pointer-events:none;left:-40px;top:-40px';document.body.appendChild(d);addEventListener('mousemove',e=>{d.style.left=e.clientX+'px';d.style.top=e.clientY+'px'},true);addEventListener('mousedown',()=>{d.style.transform='scale(.7)'},true);addEventListener('mouseup',()=>{d.style.transform=''},true)})()""".replace("__POS__","top:14px" if mode=="desktop" else "bottom:12px").replace("__FS__",str(15 if mode=='desktop' else 13))
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':W,'height':H},record_video_dir=out,record_video_size={'width':W,'height':H},reduced_motion='no-preference')
    ctx.route('**/cdn.jsdelivr.net/**',lambda r:r.abort())
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=''))
    ctx.route('**/fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
    pg=ctx.new_page()
    def cap(t): pg.evaluate("t=>{const c=document.getElementById('rec-cap');if(c){c.textContent=t;c.style.display=t?'block':'none'}}",t)
    def glide(sel,dy=0):
        bb=pg.locator(sel).bounding_box();pg.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2+dy,steps=22);pg.wait_for_timeout(120)
    def click(sel): glide(sel);pg.mouse.down();pg.wait_for_timeout(70);pg.mouse.up()
    pg.goto(B+'/login/');pg.evaluate(OVER);pg.mouse.move(W*.75,H*.2)
    cap('เปิดหน้า Login: นกบินจากตัวเมืองมาเกาะขอบการ์ด · รถ คน จักรยาน เมฆ นก ต้นไม้ น้ำในสระ เคลื่อนไหวจริง')
    pg.wait_for_timeout(8000)
    cap('พิมพ์อีเมล: นกเอียงหัวและมองตามตัวอักษร');click('#f-email');pg.keyboard.type('somchai@example.com',delay=95);pg.wait_for_timeout(700)
    cap('พิมพ์รหัสผ่าน: นกหันหลังให้ ไม่แอบดู');click('#f-pw');pg.keyboard.type('correct-horse',delay=95);pg.wait_for_timeout(1400)
    cap('กดปุ่มดูรหัสผ่าน: นกยกปีกปิดตา');click('#lc-eye');pg.wait_for_timeout(2200)
    cap('กดซ่อนอีกครั้ง: นกหันหลังกลับ');click('#lc-eye');pg.wait_for_timeout(1500)
    cap('ตอนนี้ยังไม่ได้เชื่อมระบบบัญชีจริง กดเข้าสู่ระบบ: นกสะดุ้ง และข้อความบอกตามจริง');click('#auth-submit');pg.wait_for_timeout(2600)
    pg.evaluate(STUB)
    cap('ต่อจากนี้ใช้ provider จำลอง "ในเบราว์เซอร์ทดสอบเท่านั้น" เพื่อแสดงผลสำเร็จ/ล้มเหลว เพราะยังไม่มี Supabase จริง')
    pg.wait_for_timeout(2600)
    click('#f-pw');pg.keyboard.type('wrong-pass',delay=80);cap('ใส่รหัสผิด → เข้าสู่ระบบล้มเหลว: นกสะดุ้ง ไม่มีหัวใจ');click('#auth-submit');pg.wait_for_timeout(2800)
    click('#f-pw');pg.keyboard.type('correct-horse',delay=80);cap('ใส่รหัสถูก → ระบบตอบสำเร็จ: นกกระโดดดีใจ มีหัวใจ 3 มิติลอยขึ้น');click('#auth-submit');pg.wait_for_timeout(4200)
    cap('สลับ Login → สมัครสมาชิก ในการ์ดเดิม พิมพ์ต่อได้ทันที ไม่ต้องรอแอนิเมชัน');click('#lc-switch');pg.wait_for_timeout(250);click('#f-name');pg.keyboard.type('สมชาย ใจดี',delay=90);pg.wait_for_timeout(1800)
    cap('กลับไปหน้าเข้าสู่ระบบอีกครั้ง');click('#lc-switch');pg.wait_for_timeout(2200)
    cap('ปุ่มหยุดการเคลื่อนไหว: เมือง รถ คน นก หยุดนิ่งทันที แต่ฟอร์มยังใช้งานได้');click('#lc-motion');pg.wait_for_timeout(3200)
    cap('กดอีกครั้งเพื่อเปิดการเคลื่อนไหวต่อ');click('#lc-motion');pg.wait_for_timeout(3800)
    cap('');pg.wait_for_timeout(300)
    ctx.close();b.close()
vid=glob.glob(out+'/*.webm')[0];print(vid)
os.system(f'ffmpeg -y -loglevel error -i {vid} -c:v libx264 -preset veryfast -crf 24 -pix_fmt yuv420p -movflags +faststart {KOUT}/kloze_living_city_{mode}.mp4')
os.system(f'ffprobe -v error -show_entries format=duration,size -of csv=p=0 {KOUT}/kloze_living_city_{mode}.mp4')
