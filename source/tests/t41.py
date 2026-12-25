from seed import *

def nvclick(pg,sel):
    # phones/tablets: the menu is a sheet opened by #menu-btn; desktop: the sidebar is always visible
    if not pg.is_visible(sel):
        pg.click('#menu-btn');pg.wait_for_timeout(450)
    pg.click(sel)
import json,re
R=[]
def ck(n,c,extra=''):
    R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    b=p.chromium.launch();ctx,pg,errs=seeded(b)
    # tag a private marker on a property: must NEVER appear in a proposal
    pg.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>{const db=q.result;const t=db.transaction('listings','readwrite');const s=t.objectStore('listings');const g=s.getAll();g.onsuccess=()=>{g.result.forEach(x=>{x.owner='เจ้าของลับ-SECRETOWNER';x.ownerPhone='0999999999';x.notes='โน้ตลับ-SECRETNOTE';x.rent=x.deal==='sale'?'18000':x.rent;s.put(x)})};t.oncomplete=()=>r()}})""")
    pg.reload();pg.wait_for_timeout(700)
    print('tabs',pg.eval_on_selector_all('.vtab','e=>e.map(x=>x.textContent)'))
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(600)
    n=pg.locator('#v-props .gcard').count();ck('props cards',n>=3,n)
    [pg.locator('#v-props .selbtn').nth(i).click() for i in range(4)];pg.wait_for_timeout(300)
    ck('tray appears with 4',pg.locator('.tray').count()==1 and '4' in pg.inner_text('.tray'))
    pg.reload();pg.wait_for_timeout(600);nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(600)
    ck('basket survives reload',pg.locator('.tray').count()==1)
    # compare
    pg.click('.tray button:has-text("เปรียบเทียบ")');pg.wait_for_timeout(700)
    ck('compare drawer + table',pg.locator('.drawer.on table.cmp').count()==1)
    txt=pg.inner_text('.drawer')
    ck('compare shows missing data honestly','ไม่มีข้อมูล' in txt)
    ck('compare lists assumptions','ดอกเบี้ย' in txt and 'ไม่ใช่การอนุมัติสินเชื่อ' in txt)
    print(txt[:700].replace('\n',' | '))
    pg.fill('.drawer .as input >> nth=0','5');pg.press('.drawer .as input >> nth=0','Tab');pg.wait_for_timeout(300)
    ck('assumption edit recalculates','ดอกเบี้ย 5%' in pg.inner_text('.drawer'))
    pg.screenshot(path='p_compare.png')
    # proposal builder from compare
    pg.click('.drawer button:has-text("สร้างข้อเสนอจากทรัพย์เหล่านี้")');pg.wait_for_timeout(1500)
    ck('builder open with preview iframe',pg.locator('.drawer .prevf').count()==1)
    pg.select_option('.drawer select >> nth=0',index=1);pg.wait_for_timeout(1200)
    ck('title auto-filled from customer','คุณ' in pg.input_value('.drawer input[type=text] >> nth=0'))
    pg.screenshot(path='p_builder.png')
    with pg.expect_download() as dl: pg.click('.drawer button:has-text("ดาวน์โหลดไฟล์ข้อเสนอ")')
    html=open(dl.value.path(),encoding='utf-8').read()
    ck('html exported',html.startswith('<!doctype html>') and len(html)>5000,len(html))
    ck('no private owner data in file','SECRETOWNER' not in html and '0999999999' not in html and 'SECRETNOTE' not in html)
    ck('no scripts in file','<script' not in html.lower())
    ck('agent contact in file','081-234-5678' in html and 'line.me' in html)
    ck('QR svg in file','<svg' in html and 'QR Code' in html)
    ck('comparison table in file','เปรียบเทียบทรัพย์' in html)
    ck('has images',html.count('data:image/jpeg')>=1 or html.count('https://')>3)
    open('proposal_out.html','w',encoding='utf-8').write(html)
    pg.click('.drawer button:has-text("ส่งให้ลูกค้าแล้ว")');pg.wait_for_timeout(900)
    ck('mark sent sets follow-up msg','ตั้งนัดติดตาม' in pg.inner_text('.drawer'))
    pg.keyboard.press('Escape');pg.wait_for_timeout(400)
    nav(pg,'ข้อเสนอ');pg.wait_for_timeout(500)
    ck('proposal listed as sent','ส่งแล้ว' in pg.inner_text('#v-proposals'))
    pg.screenshot(path='p_list.png')
    # customer follow-up changed
    nav(pg,'ลูกค้า');pg.wait_for_timeout(500)
    # reverse match from a property
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(500)
    pg.locator('#v-props .gcard button:has-text("ลูกค้าที่เหมาะ")').first.click();pg.wait_for_timeout(800)
    ck('reverse match drawer',pg.locator('.drawer.on').count()==1)
    pg.screenshot(path='p_rev.png');pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    # brand
    nav(pg,'แบรนด์');pg.wait_for_timeout(600)
    pg.screenshot(path='p_brand.png',full_page=True)
    ck('brand shows contact','nan.agent' in pg.locator('#v-brand input').evaluate_all('e=>e.map(x=>x.value).join(" ")'))
    pg.click('#v-brand .swb >> nth=1');pg.wait_for_timeout(200)
    bk=pg.evaluate("JSON.parse(localStorage.getItem('kloze.brand.v1'))");ck('brand colour saved',bk['color']=='#2F67A8')
    pg.check('#v-brand label:has-text("ใส่ลายน้ำ") input');pg.fill('#v-brand input[placeholder^="เช่น ชื่อคุณ"]','WMTEST');pg.press('#v-brand input[placeholder^="เช่น ชื่อคุณ"]','Tab');pg.wait_for_timeout(300)
    ck('watermark saved',pg.evaluate("JSON.parse(localStorage.getItem('kloze.brand.v1')).wm")=='WMTEST')
    pg.click('#v-brand .tcard >> nth=2');pg.wait_for_timeout(300)
    ck('template -> studio theme',pg.evaluate("JSON.parse(localStorage.getItem('proagent.theme.v1')).id")=='mint')
    # profile
    pg.locator('#v-brand .pk input[type=checkbox]').nth(0).check();pg.locator('#v-brand .pk input[type=checkbox]').nth(1).check()
    with pg.expect_download() as dl2: pg.click('#v-brand button:has-text("ดาวน์โหลดไฟล์โปรไฟล์")')
    h2=open(dl2.value.path(),encoding='utf-8').read();ck('profile html',len(h2)>3000 and 'SECRETOWNER' not in h2 and 'SECRETNOTE' not in h2 and '<script' not in h2.lower())
    # watermark on brochure: studio renders without error
    nvclick(pg,'.vtab[data-v=studio]');pg.wait_for_timeout(1500)
    # commission
    nav(pg,'ลูกค้า');pg.wait_for_timeout(500)
    pg.locator('#v-customers .crow').first.click();pg.wait_for_timeout(600)
    pg.select_option('.drawer .grid2 select >> nth=0','won')
    pg.locator('.drawer details.comm summary').click() if not pg.locator('.drawer details.comm[open]').count() else None
    pg.fill('.drawer input[placeholder="มูลค่าดีล (บาท)"]','3000000');pg.fill('.drawer input[placeholder="ค่าคอม %"]','3');pg.fill('.drawer input[placeholder="แบ่ง co-agent %"]','30');pg.fill('.drawer input[placeholder="ได้รับแล้ว (บาท)"]','30000')
    fig=pg.inner_text('.drawer .comm-fig');print(fig.replace('\n',' | '))
    ck('commission math: total 90,000',('90,000' in fig))
    ck('commission co-agent 27,000','27,000' in fig)
    ck('commission mine 63,000','63,000' in fig)
    ck('outstanding 33,000','33,000' in fig)
    ck('status partial','รับบางส่วน' in fig)
    pg.click('.drawer button:has-text("บันทึกลูกค้า")');pg.wait_for_timeout(800)
    nav(pg,'ภาพรวม');pg.wait_for_timeout(700)
    d=pg.inner_text('#v-dash');ck('dash commission tile','คอมมิชชัน' in d and 'ค้างรับ' in d);ck('dash flow strip','เส้นทางงานขาย' in d)
    pg.screenshot(path='p_dash.png',full_page=True)
    print('errs',[e for e in errs if 'ERR_FAILED' not in e and 'ERR_FILE_NOT_FOUND' not in e]);ck('no page errors',not [e for e in errs if 'ERR_FAILED' not in e and 'ERR_FILE_NOT_FOUND' not in e])
    b.close()
print('FAILED',[n for n,c in R if not c])
