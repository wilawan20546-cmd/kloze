import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import sys,json,threading,http.server,socketserver
sys.path.insert(0,(KT))
from playwright.sync_api import sync_playwright
socketserver.TCPServer.allow_reuse_address=True
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=(KR),**k)
    def log_message(*a): pass
srv=socketserver.TCPServer(('127.0.0.1',8793),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
W=int(sys.argv[1]) if len(sys.argv)>1 else 1280;Hh=int(sys.argv[2]) if len(sys.argv)>2 else 900;path=sys.argv[3] if len(sys.argv)>3 else '/';out=sys.argv[4] if len(sys.argv)>4 else (KOUT+'/landing_shots/land.png')
full=(sys.argv[5]=='full') if len(sys.argv)>5 else True
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':W,'height':Hh})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://127.0.0.1:8793'+path);pg.wait_for_timeout(5200)
    pg.screenshot(path=out,full_page=full);print('errs',errs,'scrollW',pg.evaluate('document.documentElement.scrollWidth'),'h',pg.evaluate('document.documentElement.scrollHeight'))
srv.shutdown()
