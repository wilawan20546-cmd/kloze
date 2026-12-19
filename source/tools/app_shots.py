import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys;sys.path.insert(0,(KT))
import vserve,ms
from playwright.sync_api import sync_playwright
label,root,port=sys.argv[1],sys.argv[2],int(sys.argv[3])
srv=vserve.start(port,root);B='http://127.0.0.1:%d'%port;O=(KOUT+'/shots_%s/')%label
with sync_playwright() as p:
    b=p.chromium.launch()
    for (w,h,tag) in [(1366,657,'d657'),(1366,768,'d768')]:
        ctx=ms.ctx_for(b,w,h);pg=ctx.new_page();ms.seed(pg,B)
        pg.goto(B+'/app/');pg.wait_for_timeout(2500)
        pg.screenshot(path=O+'dash_%s.png'%tag)
        if tag=='d657':
            pg.screenshot(path=O+'dash_full.png',full_page=True)
            print('dash scrollHeight',pg.evaluate('document.documentElement.scrollHeight'))
            for v in ['props','customers','proposals','studio','discover']:
                pg.click('.vtab[data-v=%s]'%v);pg.wait_for_timeout(1800);pg.screenshot(path=O+'%s_d657.png'%v)
        ctx.close()
    ctx=ms.ctx_for(b,390,844,False,2);pg=ctx.new_page();ms.seed(pg,B)
    pg.goto(B+'/app/');pg.wait_for_timeout(2500);pg.screenshot(path=O+'m_dash.png')
    pg.screenshot(path=O+'m_dash_full.png',full_page=True)
    pg.click('#menu-btn');pg.wait_for_timeout(700);pg.screenshot(path=O+'m_menu.png');pg.keyboard.press('Escape');pg.wait_for_timeout(400)
    pg.click('.dk[data-v=props]');pg.wait_for_timeout(1800);pg.screenshot(path=O+'m_props.png')
    b.close()
