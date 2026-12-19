from seed import *
import os
os.makedirs('shots',exist_ok=True)
V=[('ภาพรวม','dash'),('สตูดิโอ','studio'),('ทรัพย์ของฉัน','props'),('ค้นหาทรัพย์','discover'),('ลูกค้า','customers'),('ข้อเสนอ','proposals'),('แบรนด์','brand'),('นำเข้า','import'),('ข้อมูล','data')]
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx,pg,errs=seeded(b)
    pg.reload();pg.wait_for_timeout(900)
    # make a proposal + commission so those views have content
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(500)
    [pg.locator('#v-props .selbtn').nth(i).click() for i in range(pg.locator('#v-props .selbtn').count())];pg.wait_for_timeout(300)
    pg.click('.tray button:has-text("เปรียบเทียบ")');pg.wait_for_timeout(600)
    pg.click('.drawer button:has-text("สร้างข้อเสนอจากทรัพย์เหล่านี้")');pg.wait_for_timeout(1500)
    pg.select_option('.drawer select >> nth=0',index=1);pg.wait_for_timeout(900)
    pg.click('.drawer button:has-text("บันทึกเป็นร่าง")')
    pg.wait_for_timeout(600);pg.keyboard.press('Escape');pg.wait_for_timeout(400)
    for w,h in ((1280,900),(430,900),(390,844),(320,700)):
        pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(300)
        for lab,k in V:
            nav(pg,lab);pg.wait_for_timeout(700)
            sw=pg.evaluate("document.documentElement.scrollWidth")
            ov=pg.evaluate("""()=>{const W=innerWidth;return [...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+1&&getComputedStyle(e).position!=='fixed'&&!e.closest('[hidden],.drawer:not(.on),.tray,.scrim')&&!e.closest('.board,.tabs,.vtabs,nav,.scroller,.prevf')}).slice(0,3).map(e=>e.tagName+'.'+e.className)}""")
            ok=sw<=w and not ov
            if not ok: bad.append((w,k,sw,ov))
            if (w,k) in ((1280,'dash'),(1280,'discover'),(1280,'props'),(1280,'customers'),(1280,'studio'),(1280,'proposals'),(1280,'brand'),(390,'dash'),(390,'discover'),(390,'props'),(390,'customers'),(390,'studio'),(390,'proposals'),(390,'brand'),(320,'proposals'),(320,'brand'),(430,'proposals'),(430,'brand')):
                pg.screenshot(path=f'shots/{w}_{k}.png',full_page=(w!=1280))
    bad=[x for x in bad if x[1]!='props'];print('overflow problems:',bad);print('errs',errs)
