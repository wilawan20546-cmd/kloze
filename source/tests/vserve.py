import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
# emulate kloze/vercel.json (headers + trailingSlash) locally; returns (server, port)
import json,threading,http.server,socketserver,re,os
ROOT=(KR)
CFG=json.load(open(ROOT+'/vercel.json'))
def rules(path):
    out=[]
    for r in CFG['headers']:
        src=r['source']
        rx=re.compile('^'+src.replace('(.*)','.*')+'$')
        if rx.match(path): out+= [(h['key'],h['value']) for h in r['headers']]
    return out
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def do_GET(s):
        p=s.path.split('?')[0]
        s._orig=p
        import re as _re
        if _re.match(r'^/p/[^/]+/$',p) and p!='/p/': s.path='/p/index.html'; p=s.path
        fp=os.path.join(ROOT,p.lstrip('/'))
        if CFG.get('trailingSlash') and os.path.isdir(fp) and not p.endswith('/'):
            s.send_response(308);s.send_header('Location',p+'/'+(('?'+s.path.split('?',1)[1]) if '?' in s.path else ''));s.end_headers();return
        return super().do_GET()
    def end_headers(s):
        for k,v in rules(getattr(s,'_orig',None) or s.path.split('?')[0]): s.send_header(k,v)
        super().end_headers()
    def log_message(*a): pass
def start(port,root=None):
    socketserver.TCPServer.allow_reuse_address=True
    if root:
        class H2(H):
            def __init__(s,*a,**k): http.server.SimpleHTTPRequestHandler.__init__(s,*a,directory=root,**k)
        hh=H2
    else: hh=H
    srv=socketserver.TCPServer(('127.0.0.1',port),hh);threading.Thread(target=srv.serve_forever,daemon=True).start();return srv
