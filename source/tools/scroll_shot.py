import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,threading,http.server,socketserver
from playwright.sync_api import sync_playwright
socketserver.TCPServer.allow_reuse_address=True
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=(KR),**k)
    def log_message(*a): pass
srv=socketserver.TCPServer(('127.0.0.1',8794),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
W=int(sys.argv[1]);Hh=int(sys.argv[2]);out=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':W,'height':Hh},device_scale_factor=1)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.on('requestfailed',lambda r:errs.append('REQFAIL '+r.url))
    pg.goto('http://127.0.0.1:8794/');pg.wait_for_timeout(3000)
    h=pg.evaluate('document.documentElement.scrollHeight')
    y=0
    while y<h: pg.evaluate(f'window.scrollTo(0,{y})');pg.wait_for_timeout(120);y+=Hh//2
    pg.evaluate('window.scrollTo(0,0)');pg.wait_for_timeout(400)
    pg.screenshot(path=out,full_page=True)
    print('errs',errs,'sw',pg.evaluate('document.documentElement.scrollWidth'),'h',h)
srv.shutdown()
