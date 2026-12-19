import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,json,os;sys.path.insert(0,(KT))
from t20 import *
S=(KOUT+'/landing_shots/')
NOTE=json.load(open((KL+'/posts.json'),encoding='utf-8'))[0]['note']
def restore(pg):
    nav(pg,'ข้อมูล');pg.wait_for_timeout(400)
    pg.set_input_files('#v-data input[type=file]',(KFIX+'/demo_backup.json'))
    with pg.expect_download(): pg.click('button:has-text("ตรวจและกู้คืน")')
    pg.wait_for_timeout(1200);pg.reload();pg.wait_for_timeout(1000)
def fresh(b,w,h,dpr):
    ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,accept_downloads=True);pg,errs=setup(ctx)
    pg.goto(('file://'+KT+'/blank.html'));pg.evaluate("localStorage.clear()")
    pg.evaluate("""()=>new Promise(res=>{const d=indexedDB.deleteDatabase('proagent.listings');d.onsuccess=d.onerror=d.onblocked=()=>res()})""")
    pg.goto(APP);pg.wait_for_timeout(600);restore(pg);return ctx,pg,errs
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx,pg,errs=fresh(b,1280,820,1.5)
    nav(pg,'ภาพรวม');pg.wait_for_timeout(900);pg.screenshot(path=S+'d_dash.png')
    try: pg.locator('#v-dash .flow-l').first.screenshot(path=S+'c_flow.png')
    except Exception as e: print('flow',e)
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(900);pg.screenshot(path=S+'d_props.png')
    pg.locator('#v-props .gcard').first.screenshot(path=S+'c_card.png')
    nav(pg,'ลูกค้า');pg.wait_for_timeout(500)
    pg.click('#v-customers button[aria-label*="บอร์ด"]');pg.wait_for_timeout(700);pg.screenshot(path=S+'d_board.png')
    pg.click('#v-customers button[aria-label*="รายการ"]');pg.wait_for_timeout(500)
    # matching drawer for customer ก.
    pg.locator('#v-customers button:has-text("จับคู่")').first.click();pg.wait_for_timeout(600)
    pg.click('.drawer button:has-text("จับคู่ทรัพย์")');pg.wait_for_timeout(1200);pg.screenshot(path=S+'d_match.png')
    pg.keyboard.press('Escape');pg.wait_for_timeout(400)
    # commission: open customer ง.
    pg.locator('#v-customers').get_by_text('ลูกค้าตัวอย่าง ง.').first.click();pg.wait_for_timeout(700)
    try:
        pg.locator('.drawer .comm').first.scroll_into_view_if_needed();pg.wait_for_timeout(300);pg.locator('.drawer .comm').first.screenshot(path=S+'c_comm.png')
    except Exception as e: print('comm',e)
    pg.screenshot(path=S+'d_cust_drawer.png');pg.keyboard.press('Escape');pg.wait_for_timeout(400)
    # compare + proposal
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(600)
    for i in (0,1,2): pg.locator('#v-props .selbtn').nth(i).click()
    pg.wait_for_timeout(400);pg.locator('.tray').first.screenshot(path=S+'c_tray.png')
    pg.click('.tray button:has-text("เปรียบเทียบ")');pg.wait_for_timeout(900);pg.screenshot(path=S+'d_compare.png')
    pg.click('.drawer button:has-text("สร้างข้อเสนอจากทรัพย์เหล่านี้")');pg.wait_for_timeout(1500)
    pg.select_option('.drawer select >> nth=0',index=1);pg.wait_for_timeout(1000);pg.screenshot(path=S+'d_proposal.png')
    with pg.expect_download() as dl: pg.click('.drawer button:has-text("ดาวน์โหลดไฟล์ข้อเสนอ")')
    open((KR+'/demo/proposal-sample.html'),'w',encoding='utf-8').write(open(dl.value.path(),encoding='utf-8').read())
    pg.click('.drawer button:has-text("บันทึกเป็นร่าง")');pg.wait_for_timeout(600);pg.keyboard.press('Escape');pg.wait_for_timeout(5000)
    nav(pg,'ข้อเสนอ');pg.wait_for_timeout(700);pg.screenshot(path=S+'d_proposals.png')
    nav(pg,'แบรนด์');pg.wait_for_timeout(900);pg.screenshot(path=S+'d_brand.png')
    print('desktop errs',errs)
    # studio (separate fresh ctx so auto-saved listing does not touch the demo set)
    ctx2=b.new_context(viewport={'width':1280,'height':1080},device_scale_factor=1.5);pg2,e2=setup(ctx2)
    pg2.goto(('file://'+KT+'/blank.html'));pg2.evaluate("localStorage.clear()")
    pg2.evaluate("localStorage.setItem('proagent.contact.v1',JSON.stringify({n:'ตัวแทนตัวอย่าง',p:'02-000-0000',l:'kloze.demo',c:'Kloze Demo Realty'}))")
    pg2.goto(APP+'#studio');pg2.wait_for_timeout(700)
    pg2.set_input_files('#photos',[(KOUT+'/landing_out/photo0.png')]);pg2.wait_for_timeout(500)
    pg2.fill('#paste',NOTE);pg2.click('#paste-go');pg2.wait_for_timeout(1500)
    pg2.set_input_files('#photos',[(KOUT+'/landing_out/photo0.png')]);pg2.wait_for_timeout(5500)
    pg2.screenshot(path=S+'d_studio.png')
    pg2.click('button:has-text("โพสต์และสคริปต์")');pg2.wait_for_timeout(700);pg2.screenshot(path=S+'d_studio_post.png')
    print('studio errs',e2)
    # mobile
    ctx3,pm,e3=fresh(b,390,844,2)
    for lab,k in (('ภาพรวม','dash'),('ทรัพย์ของฉัน','props'),('ลูกค้า','customers'),('แบรนด์','brand')):
        nav(pm,lab);pm.wait_for_timeout(900);pm.screenshot(path=S+f'm_{k}.png')
    nav(pm,'ทรัพย์ของฉัน');pm.wait_for_timeout(500)
    pm.locator('#v-props .selbtn').nth(0).click();pm.locator('#v-props .selbtn').nth(1).click();pm.wait_for_timeout(300)
    pm.click('.tray button:has-text("เปรียบเทียบ")');pm.wait_for_timeout(900);pm.screenshot(path=S+'m_compare.png')
    print('mobile errs',e3)
