from t20 import *
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900});pg,errs=setup(ctx)
    pg.goto(APP);pg.wait_for_timeout(400)
    pg.fill('#paste',open('fx/line.txt',encoding='utf-8').read());pg.click('#paste-go');pg.wait_for_timeout(1200)
    nav(pg,'ข้อมูล')
    pg.click('#sample');pg.wait_for_timeout(500);print('sample -> studio visible',pg.is_visible('main'))
    nav(pg,'ข้อมูล');pg.click('#open-lists');pg.wait_for_timeout(500);pg.click('#lists-body button:has-text("เปิดแก้ไข")');pg.wait_for_timeout(900)
    print('dialog open -> studio visible',pg.is_visible('main'),pg.input_value('#name'))
    pg.goto(APP+'#props');pg.wait_for_timeout(600);print('deep link #props visible',pg.is_visible('#v-props'),pg.is_visible('main'))
    print([e for e in errs if 'ERR_FAILED' not in e])
    b.close()
