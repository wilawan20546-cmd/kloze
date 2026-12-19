import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
import json,html,re
posts=json.load(open((KL+'/posts.json'),encoding='utf-8'))
def tidy(t): return t.strip()
DEMO=[]
for x in posts:
    f=x['fields']
    chips=[]
    chips.append(x['label'])
    if f['name']: chips.append('ชื่อ: '+f['name'])
    if f['price']: chips.append('ราคา: '+f['price']+' บาท')
    if f['size']: chips.append('ขนาด: '+f['size']+' '+f['unit'])
    if f['bed']: chips.append('นอน: '+f['bed'])
    if f['bath']: chips.append('น้ำ: '+f['bath'])
    if f['floor']: chips.append('ชั้น: '+f['floor'])
    if f['high']: chips.append('จุดเด่น: '+str(len([l for l in f['high'].split('\n') if l.strip()]))+' ข้อ')
    DEMO.append({'label':x['label'],'note':x['note'],'chips':chips,'post':tidy(x['outs'][4])})
open((KR+'/site/demo-data.js'),'w',encoding='utf-8').write('/* Real output captured from the Kloze app (Studio) for these sample notes. Sample data only. */\nwindow.KLOZE_DEMO='+json.dumps(DEMO,ensure_ascii=False,indent=1)+';\n')
note=DEMO[0]['note']
post_lines=DEMO[0]['post'].split('\n')
lines_html=''.join('<span>%s</span>'%html.escape(l) for l in post_lines)
T=open((KL+'/landing.tpl.html'),encoding='utf-8').read()
T=T.replace('{{NOTE}}',html.escape(note)).replace('{{POSTLINES}}',lines_html)
open((KR+'/index.html'),'w',encoding='utf-8').write(T)
print('ok',len(T))
