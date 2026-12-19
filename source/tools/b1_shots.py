# usage: b1_shots.py <label> <root> <port> [sizes: d=1366x768,d2=1440x900,d3=1920x1080,m=390x844 ...]
import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'))
from kws import KT,KOUT
_s.path.insert(0,KT)
import sys,os,vserve,ms,b1_seed,b1_photos
REAL=os.environ.get('B1_REAL_PHOTO')  # optional: crop this local photo into the test shapes (never committed)
PHOTOS=os.environ.get('B1_PHOTOS')=='1'
from playwright.sync_api import sync_playwright
label,root,port=sys.argv[1],sys.argv[2],int(sys.argv[3])
SIZES={'d':(1366,768),'d2':(1440,900),'d3':(1920,1080),'m320':(320,640),'m':(390,844),'m430':(430,932)}
want=sys.argv[4].split(',') if len(sys.argv)>4 else ['d','m']
O=KOUT+'/b1/'+label+'/';os.makedirs(O,exist_ok=True)
vserve.start(port,root);B='http://127.0.0.1:%d'%port
def go(pg,v,w=1300):
    pg.goto(B+'/app/#'+v);pg.reload();pg.wait_for_timeout(w)
def tryclick(pg,sel,w=700):
    try: pg.click(sel,timeout=2500);pg.wait_for_timeout(w);return True
    except Exception as e: print('  skip click',sel);return False
with sync_playwright() as p:
    b=p.chromium.launch()
    for s in want:
        W,H=SIZES[s];ctx=ms.ctx_for(b,W,H);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        b1_seed.seed_b1(pg,B)
        if PHOTOS: b1_photos.apply(pg,B,REAL)
        def shot(n,full=False): pg.screenshot(path=O+f'{s}_{n}.png',full_page=full)
        go(pg,'props');shot('props_grid')
        tryclick(pg,'.vt button[aria-label="แสดงแบบรายการ"]');pg.wait_for_timeout(500);shot('props_list')
        tryclick(pg,'.vt button[aria-label="แสดงแบบการ์ด"]')
        # filters in use
        pg.evaluate("localStorage.setItem('kloze.pview','grid')")
        go(pg,'props',900)
        try:
            if pg.locator('#v-props .fbtn').count(): pg.click('#v-props .fbtn');pg.wait_for_timeout(500)
            pg.select_option('#v-props select[aria-label="สถานะ"]','sold');pg.wait_for_timeout(700)
        except Exception as e: print('  no status select (maybe in panel)',e.__class__.__name__)
        shot('props_filtered')
        go(pg,'props',900)
        try: pg.fill('#v-props input[type=search]','ไม่มีทางเจอ');pg.wait_for_timeout(700)
        except Exception: pass
        shot('props_empty')
        go(pg,'props',900)
        # drawer
        if tryclick(pg,'#v-props .gcard:nth-child(1) button:has-text("รายละเอียด")',1000): shot('detail');pg.evaluate("document.querySelector('.drawer .dbody').scrollTo(0,9999)");pg.wait_for_timeout(300);shot('detail_bottom')
        pg.keyboard.press('Escape');pg.wait_for_timeout(500)
        # compare
        go(pg,'props',900)
        for i in (1,2,4): tryclick(pg,f'#v-props .gcard:nth-child({i}) .selbtn',150)
        shot('props_selected')
        if tryclick(pg,'.tray button:has-text("เปรียบเทียบ")',1100): shot('compare')
        pg.keyboard.press('Escape');pg.wait_for_timeout(500)
        # discover
        go(pg,'discover');shot('disc_feed')
        tryclick(pg,'.segx button:has-text("คลังของฉัน")',800);shot('disc_mine')
        tryclick(pg,'.segx button:has-text("ฟีดที่เชื่อมต่อ")',500)
        if tryclick(pg,'#v-discover .gcard:nth-child(1) button:has-text("ดูด่วน")',1000): shot('disc_quick')
        pg.keyboard.press('Escape');pg.wait_for_timeout(500)
        try: pg.fill('#v-discover input[type=search]','ไม่มีทางเจอ');pg.wait_for_timeout(700)
        except Exception: pass
        shot('disc_empty')
        # studio form (add property)
        go(pg,'studio');shot('form_studio',full=False);shot('form_studio_full',full=True)
        print(s,'errors:',errs)
        ctx.close()
    b.close()
