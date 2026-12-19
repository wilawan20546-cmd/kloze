from t20 import *
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':900})
    pg,errs=setup(ctx)
    pg.goto(APP);pg.wait_for_timeout(800)
    print(errs)
    print(pg.evaluate("typeof window.KlozeCore+' '+typeof window.KlozeV2+' '+document.getElementById('views').children.length"))
    b.close()
