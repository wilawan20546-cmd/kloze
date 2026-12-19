import os
HERE=os.path.dirname(os.path.abspath(__file__))
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
BUILD=os.path.join(HERE,'.build')
os.makedirs(BUILD,exist_ok=True)
import re
p=BUILD+'/v2_out.html'
s=open(HERE+'/base_v2.html',encoding='utf-8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:60],s.count(old))
    s=s.replace(old,new)

# 1. DB v2 (adds stores; existing 'listings' store and its data are untouched)
rep("var r=indexedDB.open('proagent.listings',1);\n      r.onupgradeneeded=function(){r.result.createObjectStore('listings',{keyPath:'id'})};",
"var r=indexedDB.open('proagent.listings',2);\n      r.onupgradeneeded=function(){var d=r.result,n=d.objectStoreNames; // additive only: v1 data is never touched\n        if(!n.contains('listings'))d.createObjectStore('listings',{keyPath:'id'});\n        if(!n.contains('customers'))d.createObjectStore('customers',{keyPath:'id'});\n        if(!n.contains('feed'))d.createObjectStore('feed',{keyPath:'id'});};")

# 2. meta-preserving autosave + helpers
rep("function stamp(ms){",
"""function getListing(id){
  return openDb().then(function(db){
    if(!db)return mem[id]||null;
    return idb('readonly',function(s){return s.get(id)}).then(function(r){return r||null});
  });
}
// fields owned by My Properties, kept when the Studio autosaves over a record
var META=['fav','status','cat','source','sourceUrl','posted','prov','dist','area','owner','ownerPhone','priceHistory','notes','createdAt','importedFrom'];
function mergeMeta(rec,old){
  var pn=function(v){return toNum(String(v==null?'':v))};
  if(old){
    META.forEach(function(k){if(old[k]!==undefined)rec[k]=old[k]});
    var hist=(old.priceHistory&&old.priceHistory.length)?old.priceHistory.slice():(pn(old.price)>0?[{t:old.updatedAt||Date.now(),price:old.price}]:[]);
    if(pn(rec.price)>0&&(!hist.length||pn(hist[hist.length-1].price)!==pn(rec.price)))hist.push({t:rec.updatedAt,price:rec.price});
    rec.priceHistory=hist;if(!rec.createdAt)rec.createdAt=old.updatedAt||rec.updatedAt;
  }else{rec.priceHistory=pn(rec.price)>0?[{t:rec.updatedAt,price:rec.price}]:[];rec.createdAt=rec.updatedAt}
  return rec;
}
function patchListing(id,patch){
  return getListing(id).then(function(r){if(!r)return null;Object.assign(r,patch,{updatedAt:Date.now()});return putListing(r).then(function(){return r})});
}
function putMany(arr){
  return openDb().then(function(db){
    if(!db){arr.forEach(function(r){mem[r.id]=r});return}
    return new Promise(function(res,rej){var t=db.transaction('listings','readwrite'),o=t.objectStore('listings');arr.forEach(function(r){o.put(r)});t.oncomplete=res;t.onerror=t.onabort=function(){rej(t.error||new Error('tx'))}});
  });
}
function stamp(ms){""")
rep("  return putListing(rec).then(function(){\n    lastSavedAt=rec.updatedAt;",
"  return getListing(rec.id).then(function(old){return putListing(mergeMeta(rec,old))}).then(function(){\n    lastSavedAt=rec.updatedAt;")

# 3. bridge for the V2 module
rep("if(!window.indexedDB)dbOK=false;\nrefreshCount();",
"""if(!window.indexedDB)dbOK=false;
refreshCount();
var showViewFn=function(){};
window.KlozeCore={parseListing:parseListing,openDb:openDb,allListings:allListings,putMany:putMany,patchListing:patchListing,flushNow:flushNow,toast:toast,refreshCount:refreshCount,readImage:readImage,photoUrl:photoUrl,
  setShowView:function(f){showViewFn=f},
  openInStudio:function(rec){return flushNow().then(function(){return openListing(rec)}).then(function(){showViewFn('studio');selectTab(tabs[0]);window.scrollTo({top:0});toast('เปิดในสตูดิโอแล้ว สร้างโบรชัวร์ได้เลย')})},
  newInStudio:function(){return flushNow().then(function(){resetProperty();showViewFn('studio');$('name').focus()})},
  deleteListing:function(id){if(id===curId){curId=null;clearTimeout(saveTimer);dirty=false;idleStatus()}return delListing(id)}};""")

# 4. nav + view containers
rep("</header>\n<main>","</header>\n<nav id=\"views\" class=\"views\" aria-label=\"เมนูหลัก\"></nav>\n<main>")
rep("<footer class=\"appnote\">","""<section class="view" id="v-props" hidden aria-label="ทรัพย์ของฉัน"></section>
<section class="view" id="v-import" hidden aria-label="นำเข้า"></section>
<section class="view" id="v-customers" hidden aria-label="ลูกค้า"></section>
<section class="view" id="v-discover" hidden aria-label="ค้นหาทรัพย์"></section>
<section class="view" id="v-data" hidden aria-label="ข้อมูลและสำรอง"></section>
<footer class="appnote">""")

css=r"""
/* ---------- V2: navigation and views ---------- */
.views{max-width:1280px;margin:6px auto 0;padding:0 16px;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.views::-webkit-scrollbar{display:none}
.vtab{flex:none;border:1px solid var(--line2);background:var(--card);border-radius:999px;padding:6px 16px;min-height:44px;font-size:14px;font-weight:500;white-space:nowrap;transition:background-color .25s var(--ease),border-color .25s var(--ease)}
.vtab:hover{border-color:var(--ink)}
.vtab[aria-current="page"]{background:var(--accent);border-color:var(--accent);color:var(--on);font-weight:600}
.view{max-width:1280px;margin:0 auto;padding:12px 16px 40px}
.vwrap{display:grid;gap:14px;max-width:880px;margin:0 auto}
.vwrap h3{font-size:16px;font-weight:600}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px;display:grid;gap:12px;box-shadow:0 2px 12px rgba(0,0,0,.04)}
.filters,.grid2{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.f.wide{grid-column:1/-1}
.chk{display:flex;gap:8px;align-items:center;font-size:14px;min-height:44px}
.chk input{width:20px;height:20px;accent-color:var(--aink);flex:none}
.bar{display:flex;gap:8px;flex-wrap:wrap}
.plist,.pv,.mlist,.ready{list-style:none;display:grid;gap:10px}
.plist .empty{text-align:center;color:var(--sub);padding:28px 8px}
.pcard{position:relative;display:grid;grid-template-columns:72px minmax(0,1fr);gap:6px 12px;border:1px solid var(--line);border-radius:var(--r);padding:12px;background:var(--card)}
.pcard.done{opacity:.72}
.pcard .th{width:72px;height:72px;border-radius:6px;background:var(--tint);object-fit:cover;display:grid;place-items:center;color:var(--aink);font-size:12px;text-align:center}
.pcard.cust{grid-template-columns:minmax(0,1fr)}
.pmain{min-width:0;padding-right:36px}
.pmain b{font-weight:600;line-height:1.5;overflow-wrap:anywhere}
.meta{font-size:13.5px;color:var(--sub);line-height:1.65;overflow-wrap:anywhere}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
.chip{font-size:12.5px;line-height:1.5;padding:2px 10px;border-radius:999px;background:var(--tint);color:var(--aink);border:1px solid var(--line)}
.chip.warn{background:#fff4e5;color:#7a4300;border-color:#f1d3a6}
.chip.ok{background:#eaf7ee;color:#1d5a32;border-color:#bfe3cb}
.chip.st-sold,.chip.st-rented{background:#eee;color:#444;border-color:#ccc}
.star{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;background:none;font-size:24px;color:#c28a00;line-height:1}
.pcard .btns{grid-column:1/-1;display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap}
.pcard .btns .btn{min-height:44px;padding:6px 16px;font-size:14px}
.pcard .ask{margin-right:auto;font-size:14px;font-weight:500}
.pdetail{grid-column:1/-1;display:grid;gap:12px;border-top:1px dashed var(--line2);padding-top:12px}
.phist ul{list-style:none;font-size:13.5px;color:var(--sub);line-height:1.8;margin-top:4px}
.hint.priv{color:var(--aink);font-weight:500}
.pv li{display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;border:1px solid var(--line);border-radius:var(--r);padding:10px;align-items:start}
.pvf{display:grid;gap:8px;min-width:0}
.chk.sel{min-height:44px;justify-content:center}
.mlist li{display:grid;grid-template-columns:44px minmax(0,1fr);gap:8px;border-top:1px solid var(--line);padding-top:10px}
.mlist .btns{display:flex;gap:8px;flex-wrap:wrap}
.matches{grid-column:1/-1;display:grid;gap:10px}
.warnbox{background:#fff4e5;border:1px solid #f1d3a6;color:#7a4300;border-radius:var(--r);padding:12px 14px;font-size:14px;line-height:1.75}
.srcrow{display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap;font-size:14px}
.imp summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
.imp[open]{display:grid;gap:12px}
.ready li{display:grid;gap:4px;border-bottom:1px solid var(--line);padding-bottom:10px}
.ready li b{font-weight:600}
.ready .chip{justify-self:start}
.prev:empty{display:none}
.prev{display:grid;gap:10px}
"""
rep("@media (prefers-reduced-motion:reduce)",css+"@media (prefers-reduced-motion:reduce)")


# 5. opening a saved listing from the header dialog must return to the Studio view
rep("closeLists();selectTab(tabs[0]);window.scrollTo({top:0,behavior:'smooth'});","closeLists();showViewFn('studio');selectTab(tabs[0]);window.scrollTo({top:0,behavior:'smooth'});")

mod=open(BUILD+'/kloze_mod.js',encoding='utf-8').read()
rep("</script>\n</body>","</script>\n<script>\n"+mod+"</script>\n</body>")
open(p,'w',encoding='utf-8').write(s)
print('ok',len(s))
