import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import json,base64,io,time,sys
sys.path.insert(0,(KL))
from illus import *
from playwright.sync_api import sync_playwright
from PIL import Image
def jpg(svg,w=800,h=600):
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_page(viewport={'width':w,'height':h})
        pg.set_content('<body style="margin:0">'+svg);pg.wait_for_timeout(200)
        png=pg.screenshot(clip={'x':0,'y':0,'width':w,'height':h})
    im=Image.open(io.BytesIO(png)).convert('RGB');o=io.BytesIO();im.save(o,'JPEG',quality=80,optimize=True)
    return 'data:image/jpeg;base64,'+base64.b64encode(o.getvalue()).decode()
KIND=['condo','house','town','land','condo','shop']
photos=[jpg(listing_scene(k,seed=i+1)) for i,k in enumerate(KIND)]
now=int(time.time()*1000)
def L(i,**k):
    d=dict(id=f'demo-l{i}',deal='sale',ptype='คอนโด',name='',price='',size='',unit='ตร.ม.',bed='',bath='',floor='',hall='',kitchen='',high='',photos=[photos[i]],value='',rent='',rate='3.5',promoYears='',rate2='',years='30',down='0',showYield=False,showPay=True,badge=0,caption='',prov='กรุงเทพ',dist='',posted='2026-12-14',updatedAt=now-i*3600000,createdAt=now-i*3600000-1000,priceHistory=[])
    d.update(k);d['priceHistory']=[{'t':d['createdAt'],'price':d['price']}];return d
listings=[
 L(0,name='เดอะลิฟวิ่ง ตัวอย่าง สุขุมวิท 77',price='3,590,000',size='34.5',bed='1',bath='1',floor='18',high='ใกล้ BTS อ่อนนุช เดิน 5 นาที\nเฟอร์นิเจอร์ครบ',rent='16,000',dist='วัฒนา',fav=True),
 L(1,ptype='บ้านเดี่ยว',unit='ตร.ว.',name='สวนตัวอย่าง ลาดพร้าว',price='7,900,000',size='62',bed='4',bath='3',high='จอดรถ 2 คัน หลังมุม สวนหลังบ้าน',rent='35,000',dist='ลาดพร้าว'),
 L(2,ptype='ทาวน์โฮม',unit='ตร.ว.',name='ทาวน์โฮมตัวอย่าง บางนา',price='4,250,000',size='22',bed='3',bath='3',high='3 ชั้น ต่อเติมครัวแล้ว',rent='20,000',dist='บางนา'),
 L(3,ptype='ที่ดิน',unit='ตร.ว.',name='ที่ดินเปล่าตัวอย่าง นนทบุรี',price='5,500,000',size='100',high='ติดถนนซอย กว้าง 8 ม.',prov='นนทบุรี',dist='บางใหญ่'),
 L(4,deal='rent',name='ตัวอย่างเรสซิเดนซ์ สาทร',price='22,000',size='45',bed='1',bath='1',floor='22',high='ใกล้ BTS ช่องนนทรี วิวเมือง',dist='สาทร',showPay=False),
 L(5,ptype='ทาวน์โฮม',unit='ตร.ว.',name='โฮมออฟฟิศตัวอย่าง ศรีนครินทร์',price='9,800,000',size='40',bed='4',bath='4',high='2 คูหา หน้ากว้าง ติดถนนใหญ่',rent='45,000',dist='ประเวศ'),
]
def C(i,name,**k):
    d=dict(id=f'demo-c{i}',name=name,phone='',deal='sale',ptype='',bmin='',bmax='',loc='',bed='',bath='',extra='',notes='',stage='new',follow='',updatedAt=now-i*60000,createdAt=now-i*60000-100)
    d.update(k);return d
customers=[
 C(0,'ลูกค้าตัวอย่าง ก.',ptype='คอนโด',bmax='4,000,000',loc='อ่อนนุช',bed='1',stage='viewing',follow='2026-12-18'),
 C(1,'ลูกค้าตัวอย่าง ข.',ptype='บ้านเดี่ยว',bmax='8,500,000',loc='ลาดพร้าว',bed='4',stage='nego',follow='2026-12-17'),
 C(2,'ลูกค้าตัวอย่าง ค.',deal='rent',ptype='คอนโด',bmax='25,000',loc='สาทร',bed='1',stage='new'),
 C(3,'ลูกค้าตัวอย่าง ง.',ptype='ทาวน์โฮม',bmax='4,500,000',loc='บางนา',stage='won',dealProp='demo-l2',dealValue='4250000',commRate='3',coShare='30',received='40000',recvDate='2026-12-10'),
 C(4,'ลูกค้าตัวอย่าง จ.',ptype='ที่ดิน',bmax='6,000,000',loc='นนทบุรี',stage='contact',follow='2026-12-20'),
]
settings={'proagent.contact.v1':json.dumps({'n':'ตัวแทนตัวอย่าง','p':'02-000-0000','l':'kloze.demo','c':'Kloze Demo Realty'},ensure_ascii=False),
 'kloze.brand.v1':json.dumps({'color':'#2F7F7A','wm':'Kloze Demo Realty','wmOn':True,'bio':'ข้อมูลตัวอย่างสำหรับการสาธิต','pub':['demo-l0','demo-l1','demo-l2'],'showPhone':True,'showLine':True,'tmpl':'mint'},ensure_ascii=False)}
bk=dict(app='kloze',schema_version=2,exportedAt='2026-12-16T00:00:00.000Z',listings=listings,customers=customers,feed=[],settings=settings)
json.dump(bk,open((KFIX+'/demo_backup.json'),'w'),ensure_ascii=False)
# also thumbnails for landing (webp)
import os
os.makedirs((KR+'/site/img'),exist_ok=True)
for i,ph in enumerate(photos):
    im=Image.open(io.BytesIO(base64.b64decode(ph.split(',')[1]))).convert('RGB');im.save(f'{KOUT}/landing_out/photo{i}.png')
print('ok',os.path.getsize((KFIX+'/demo_backup.json'))//1024,'KB')
