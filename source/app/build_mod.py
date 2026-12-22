import os
HERE=os.path.dirname(os.path.abspath(__file__))
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
BUILD=os.path.join(HERE,'.build')
os.makedirs(BUILD,exist_ok=True)
import re
old=open(HERE+'/kloze_mod_v2.js',encoding='utf-8').read()
rd=lambda n:open(HERE+'/'+n,encoding='utf-8').read()
def between(s,a,b,incl_b=False):
    i=s.index(a);j=s.index(b,i)
    return s[i:j+(len(b) if incl_b else 0)]
head=old[:old.index('/* ---------- views / navigation ---------- */')]
# props helpers kept from V2
props_old=between(old,'/* ---------- MY PROPERTIES ---------- */','RENDER.props=renderProps;',True)
keep_fns=between(props_old,'function statusText','function renderProps')
detail_fn=between(props_old,'function detail(r,reload){','RENDER.props=renderProps;')
imp=between(old,'/* ---------- IMPORT (shared preview used by Import and Discover) ---------- */','/* ---------- CUSTOMERS + MATCHING ---------- */')
cust_old=between(old,'/* ---------- CUSTOMERS + MATCHING ---------- */','RENDER.customers=renderCustomers;',True)
cust_keep=between(cust_old,'function contact()','function renderCustomers')
data=between(old,'/* ---------- DATA: backup, restore, readiness ---------- */','/* ---------- boot ---------- */')
boot=old[old.index('/* ---------- boot ---------- */'):]
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:60],s.count(a));return s.replace(a,b)
# --- import tweaks
imp=rep(imp,"box=h('div',{class:'vwrap'});root.appendChild(box);\n  box.appendChild(h('h2',{text:'Smart Import · นำเข้าทรัพย์'}));\n  box.appendChild(h('p',{class:'hint',text:'ข้อมูลที่นำเข้าจะถูกแยกลงช่องเดียวกับฟอร์มในสตูดิโอ แล้วให้คุณตรวจก่อนบันทึกทุกครั้ง ไฟล์ Excel ใช้เป็นช่องทางนำเข้าเท่านั้น'}));",
 "box=h('div',{class:'vwrap'});root.appendChild(box);\n  box.appendChild(vhead('import','Smart Import · นำเข้าทรัพย์','ข้อมูลที่นำเข้าจะถูกแยกลงช่องเดียวกับฟอร์มในสตูดิโอ แล้วให้คุณตรวจก่อนบันทึกทุกครั้ง ไฟล์ Excel ใช้เป็นช่องทางนำเข้าเท่านั้น','import'));")
imp=rep(imp,"function toastDone(n,target){K.toast(","function toastDone(n,target){celebrate(document.querySelector('.prev button.solid')||null);K.toast(")
# inventory save: no remote image list
imp=rep(imp,"    var r=Object.assign({},x.rec,x.meta);\n    r.id=uid('l');","    var r=Object.assign({},x.rec,x.meta);delete r.images;\n    r.id=uid('l');")
# --- data tweaks
data=rep(data,"box=h('div',{class:'vwrap'});root.appendChild(box);\n  box.appendChild(h('h2',{text:'ข้อมูล & สำรอง'}));","box=h('div',{class:'vwrap'});root.appendChild(box);\n  box.appendChild(vhead('data','ข้อมูล & สำรอง','ข้อมูลทั้งหมดอยู่ในเบราว์เซอร์เครื่องนี้ สำรองและกู้คืนได้จากหน้านี้','dash'));")
data=rep(data,"download('kloze-backup-'+stampName()+'.json',JSON.stringify(b));msg.textContent='ดาวน์โหลดไฟล์สำรองแล้ว'","download('kloze-backup-'+stampName()+'.json',JSON.stringify(b));try{localStorage.setItem('kloze.lastBackup',String(Date.now()))}catch(e){}msg.textContent='ดาวน์โหลดไฟล์สำรองแล้ว';celebrate(document.querySelector('#v-data .btn.solid'))")
# --- head: images alias + meta
head=rep(head,"var ALIAS=[['ownerPhone'","var ALIAS=[['images',/รูป|ภาพ|image|photo|img|thumbnail|picture/i],['ownerPhone'")
head=rep(head,"  m.sourceUrl=safeUrl(t('url'));","  m.sourceUrl=safeUrl(t('url'));\n  var ims=t('images').split(/[|\\s;]+|,(?=https?:)/).map(safeUrl).filter(Boolean).slice(0,8);if(ims.length)m.images=ims;")
data=rep(data,"'proagent.hook.v1'];","'proagent.hook.v1','kloze.brand.v1','kloze.proposals.v1'];")
i0=data.index("  var R=[['สมัครสมาชิก")
i1=data.index("RENDER.data=renderData;")
data=data[:i0]+rd('ready_new.js')+data[i1:]
# --- boot
boot=rep(boot,"showView(hv);else showView('studio');","showView(hv);else showView('dash');")
boot=rep(boot,"||'studio';if(v==='studio'||","||'dash';if(v==='studio'||v==='dash'||")
boot=rep(boot,"RENDER[hv]&&FLAGS[hv])","(RENDER[hv]||hv==='studio')&&FLAGS[hv]!==0)")
# hv==='studio' has no FLAGS entry -> undefined !== 0 passes
out=head+rd('ui3_helpers.js')+'\n'+rd('ui3_nav_dash.js')+'\n'+keep_fns+'\n'+detail_fn+'\n'+rd('ui3_props.js')+'\n'+imp+'\n/* ---------- CUSTOMERS + MATCHING ---------- */\n'+cust_keep+'\n'+rd('ui3_cust.js')+'\n'+rd('ui3_disc.js')+'\n'+rd('ui4.js')+'\n'+rd('ui5_shell.js')+'\n'+rd('ui5_dash.js')+'\n'+rd('ui6_prop.js')+'\n'+rd('ui7_sched.js')+'\n'+data+boot
open(BUILD+'/kloze_mod.js','w',encoding='utf-8').write(out)
print(len(out))
