from seed import *
with sync_playwright() as p:
    b=p.chromium.launch();ctx,pg,errs=seeded(b)
    print('ls',pg.evaluate("localStorage.getItem('proagent.contact.v1')"))
    pg.reload();pg.wait_for_timeout(800);nav(pg,'แบรนด์');pg.wait_for_timeout(700)
    print('vals',pg.locator('#v-brand input[type=text], #v-brand input:not([type])').evaluate_all('e=>e.map(x=>x.value)'))
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(500)
    [pg.locator('#v-props .selbtn').nth(i).click() for i in range(2)];pg.wait_for_timeout(300)
    pg.click('.tray button:has-text("เปรียบเทียบ")');pg.wait_for_timeout(600)
    pg.click('.drawer button:has-text("สร้างข้อเสนอจากทรัพย์เหล่านี้")');pg.wait_for_timeout(1500)
    print([x for x in pg.locator('.drawer button').all_inner_texts()])
    print('ls after',pg.evaluate("localStorage.getItem('proagent.contact.v1')"))
    nav(pg,'แบรนด์') if False else None
