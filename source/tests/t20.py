import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import json,sys,io,csv

def nvclick(pg,sel):
    # phones/tablets: the menu is a sheet opened by #menu-btn; desktop: the sidebar is always visible
    pg.wait_for_timeout(120)
    if not pg.is_visible(sel):
        pg.click('#menu-btn');pg.wait_for_timeout(450)
    pg.click(sel)
from playwright.sync_api import sync_playwright
from common import fonts
APP=('file://'+KR+'/app/index.html')
QR=open((KT+'/node_modules/qrcode-generator/qrcode.js'),'rb').read()
XL=open((KT+'/node_modules/xlsx/dist/xlsx.full.min.js'),'rb').read()
PDF=open((KT+'/node_modules/pdfjs-dist/build/pdf.min.js'),'rb').read()
PDFW=open((KT+'/node_modules/pdfjs-dist/build/pdf.worker.min.js'),'rb').read()
def route(r):
    u=r.request.url
    if 'qrcode' in u: b=QR
    elif 'xlsx' in u: b=XL
    elif 'pdf.worker' in u: b=PDFW
    elif 'pdfjs' in u: b=PDF
    else: return r.abort()
    r.fulfill(status=200,content_type='application/javascript',body=b)
def setup(ctx):
    pg=ctx.new_page();fonts(pg)
    pg.route('**/cdn.jsdelivr.net/**',route)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    return pg,errs
def nav(pg,label):
    nvclick(pg,f'.vtab:has-text("{label}")');pg.wait_for_timeout(300)
