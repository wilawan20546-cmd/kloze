from t20 import *
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':390,'height':844});pg,errs=setup(ctx)
    pg.goto(APP);pg.wait_for_timeout(400)
    nvclick(pg,'.vtab[data-v=customers]');pg.wait_for_timeout(400)
    pg.click('#v-customers button:has-text("เพิ่มลูกค้า")');pg.wait_for_timeout(450)
    pg.fill('.drawer input[placeholder="ชื่อลูกค้า"]','คุณทดสอบ');pg.click('.drawer button:has-text("บันทึกลูกค้า")');pg.wait_for_timeout(700)
    pg.click('.vt button[aria-label="แสดงแบบบอร์ด"]');pg.wait_for_timeout(500)
    print(pg.evaluate("""()=>{const o=[];for(const e of document.querySelectorAll('#v-customers, #v-customers *')){const r=e.getBoundingClientRect();if(r.width>392)o.push(e.tagName+'.'+e.className+' '+Math.round(r.width))}return [document.documentElement.scrollWidth,o.slice(0,8)]}"""))
    b.close()
