from t20 import *
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900})
    pg,errs=setup(ctx)
    pg.goto(APP);pg.wait_for_timeout(600)
    nav(pg,'นำเข้า')
    pg.fill('#v-import textarea',open('fx/line.txt',encoding='utf-8').read())
    pg.click('button:has-text("แยกข้อมูลจากข้อความ")');pg.wait_for_timeout(500)
    print(pg.inner_text('#v-import')[-600:])
    print(errs)
    b.close()
