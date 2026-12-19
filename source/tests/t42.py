from seed import *
with sync_playwright() as p:
    b=p.chromium.launch();ctx,pg,errs=seeded(b)
    pg.on('pageerror',lambda e:print('PAGEERR',e));pg.on('console',lambda m:print('CONSOLE',m.type,m.text[:200]) if m.type=='error' else None)
    nav(pg,'ทรัพย์ของฉัน');pg.wait_for_timeout(500)
    pg.locator('#v-props .selbtn').nth(0).click();pg.locator('#v-props .selbtn').nth(1).click()
    pg.click('.tray button:has-text("สร้างข้อเสนอ")');pg.wait_for_timeout(2000)
    print(pg.locator('.drawer').count())
    b.close()
