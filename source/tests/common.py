import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import base64
def face(fam,pkg,w,sub,rng):
    b=base64.b64encode(open(f'{KT}/node_modules/@fontsource/{pkg}/files/{pkg}-{sub}-{w}-normal.woff2','rb').read()).decode()
    return f"@font-face{{font-family:'{fam}';font-weight:{w};src:url(data:font/woff2;base64,{b}) format('woff2');unicode-range:{rng}}}"
css=''
css+=face('Inter','inter',700,'latin','U+0000-00FF,U+2000-206F')
for w in (300,400,500,600):
    css+=face('IBM Plex Sans Thai','ibm-plex-sans-thai',w,'thai','U+0E01-0E5B,U+200C-200D,U+25CC')
    css+=face('IBM Plex Sans Thai','ibm-plex-sans-thai',w,'latin','U+0000-00FF,U+2000-206F')
    css+=face('Inter','inter',w,'latin','U+0000-00FF,U+2000-206F')
for w in (500,600,700,800):
    css+=face('Plus Jakarta Sans','plus-jakarta-sans',w,'latin','U+0000-00FF,U+2000-206F')
def fonts(pg):
    pg.route('**/fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=css,headers={'access-control-allow-origin':'*'}))
