/* ===== Kloze V2 modules: navigation, My Properties, Smart Import, Customers + Matching, Discover, Backup =====
   Everything here reads and writes the same IndexedDB the Studio uses (via window.KlozeCore). No data is simulated. */
(function(){
'use strict';
var K=window.KlozeCore;if(!K)return;
var parseListing=K.parseListing;
var $=function(id){return document.getElementById(id)};
var SCHEMA=2;
var FLAGS={props:1,import:1,customers:1,discover:1,data:1};
try{var fo=JSON.parse(localStorage.getItem('kloze.flags'));if(fo)Object.keys(fo).forEach(function(k){FLAGS[k]=fo[k]?1:0})}catch(e){}

/* ---------- small helpers ---------- */
function h(tag,p,kids){
  var e=document.createElement(tag);p=p||{};
  Object.keys(p).forEach(function(k){
    var v=p[k];
    if(k==='class')e.className=v;else if(k==='text')e.textContent=v;
    else if(k.slice(0,2)==='on')e[k]=v;
    else if(k==='value'||k==='checked'||k==='disabled'||k==='hidden'||k==='selected')e[k]=v;
    else if(v!==false&&v!=null)e.setAttribute(k,v);
  });
  (kids||[]).forEach(function(c){if(c!=null)e.appendChild(typeof c==='string'?document.createTextNode(c):c)});
  return e;
}
function clear(e){while(e.firstChild)e.removeChild(e.firstChild);return e}
function field(label,input,wide){var id='x'+Math.random().toString(36).slice(2,8);input.id=id;return h('div',{class:'f'+(wide?' wide':'')},[h('label',{for:id,text:label}),input])}
function inp(type,ph,val){return h('input',{class:'in',type:type,placeholder:ph||'',value:val==null?'':val})}
function sel(opts,val){var s=h('select',{class:'in'});opts.forEach(function(o){s.appendChild(h('option',{value:o[0],text:o[1]}))});s.value=val==null?opts[0][0]:val;return s}
function norm(s){return String(s||'').toLowerCase().replace(/[\s\-_.,()\/]+/g,'')}
function num(v){
  if(typeof v==='number')return isFinite(v)?v:NaN;
  var s=String(v==null?'':v).replace(/[๐-๙]/g,function(d){return '๐๑๒๓๔๕๖๗๘๙'.indexOf(d)}).replace(/,/g,'');
  var m=s.match(/(\d+\.?\d*|\.\d+)/);if(!m)return NaN;
  var n=parseFloat(m[1]);if(/ล้าน|mb?\b|million/i.test(s))n*=1e6;else if(/แสน/.test(s))n*=1e5;else if(/หมื่น/.test(s))n*=1e4;
  return n;
}
function money(n){return Math.round(n).toLocaleString('en-US')}
function dateStr(ms){try{return new Date(ms).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit'})}catch(e){return ''}}
function uid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function safeUrl(u){u=String(u||'').trim();return /^https?:\/\/[^\s]+$/i.test(u)?u:''}
function download(name,text,type){
  var b=new Blob([text],{type:type||'application/json'}),a=h('a',{href:URL.createObjectURL(b),download:name});
  document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);
}
function stampName(){var d=new Date(),p=function(n){return String(n).padStart(2,'0')};return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())}

/* ---------- extra stores (customers, feed) over the shared IndexedDB ---------- */
var memX={customers:{},feed:{}};
function tx(db,s,m,fn){return new Promise(function(res,rej){var t=db.transaction(s,m),r=fn(t.objectStore(s));t.oncomplete=function(){res(r&&r.result)};t.onerror=t.onabort=function(){rej(t.error||new Error('tx'))}})}
function xAll(s){return K.openDb().then(function(db){return db?tx(db,s,'readonly',function(o){return o.getAll()}):Object.keys(memX[s]).map(function(k){return memX[s][k]})}).then(function(l){return l||[]})}
function xPutMany(s,arr){
  return K.openDb().then(function(db){
    if(!db){arr.forEach(function(r){memX[s][r.id]=r});return}
    return new Promise(function(res,rej){var t=db.transaction(s,'readwrite'),o=t.objectStore(s);arr.forEach(function(r){o.put(r)});t.oncomplete=res;t.onerror=t.onabort=function(){rej(t.error||new Error('tx'))}});
  });
}
function xDel(s,id){return K.openDb().then(function(db){if(!db){delete memX[s][id];return}return tx(db,s,'readwrite',function(o){return o.delete(id)})})}

/* ---------- record building ---------- */
var PT=['คอนโด','บ้านเดี่ยว','ทาวน์โฮม','ที่ดิน'];
function normType(s){s=String(s||'');return /คอนโด|condo|ห้องชุด/i.test(s)?'คอนโด':/เดี่ยว|house|villa|วิลล่า|บ้านแฝด/i.test(s)?'บ้านเดี่ยว':/ทาวน์|town/i.test(s)?'ทาวน์โฮม':/ที่ดิน|land/i.test(s)?'ที่ดิน':''}
function blank(){return {deal:'sale',ptype:'คอนโด',name:'',price:'',size:'',unit:'ตร.ม.',bed:'',bath:'',floor:'',hall:'',kitchen:'',high:'',photos:[],value:'',rent:'',rate:'3.5',promoYears:'',rate2:'',years:'30',down:'0',showYield:false,showPay:true,badge:0,caption:''}}
function finishRec(r){
  var land=r.ptype==='ที่ดิน';
  if(land){r.bed=r.bath=r.hall=r.kitchen=r.floor=''}
  if(!r.unit)r.unit=r.ptype==='คอนโด'?'ตร.ม.':'ตร.ว.';
  return r;
}
function recFromParsed(p){
  var r=blank();
  r.deal=p.deal||'sale';r.ptype=p.ptype||'คอนโด';r.name=p.name||'';
  r.price=p.price>0?p.price.toLocaleString('en-US',{maximumFractionDigits:2}):'';
  r.size=p.size||'';r.unit=p.unit||'';r.bed=p.bed||'';r.bath=p.bath||'';r.floor=p.floor||'';r.hall=p.hall||'';r.kitchen=p.kitchen||'';
  r.high=(p.high||[]).join('\n');
  return finishRec(r);
}
var ALIAS=[['ownerPhone',/เบอร์|โทร|phone|tel|mobile/i],['owner',/เจ้าของ|owner|contact/i],['deal',/ประเภทประกาศ|ขาย\/เช่า|ขายเช่า|deal|listing.?type|purpose|for.?(sale|rent)|สถานะประกาศ/i],
  ['ptype',/ประเภท|property.?type|^type$|category/i],['unit',/หน่วย|^unit/i],['size',/พื้นที่|ขนาด|size|sqm|sq\.?m|ตร\.?ม|ตร\.?ว/i],['bed',/ห้องนอน|bed/i],['bath',/ห้องน้ำ|bath/i],
  ['floor',/ชั้น|floor/i],['hall',/ห้องโถง|ห้องนั่งเล่น|hall|living/i],['kitchen',/ห้องครัว|kitchen/i],['price',/ราคา|price|บาท|thb/i],['url',/ลิงก์|ลิงค์|url|link|href/i],
  ['source',/แหล่ง|ต้นทาง|source|เว็บไซต์|website/i],['posted',/วันที่|posted|date|ลงประกาศ|updated/i],['prov',/จังหวัด|province/i],['dist',/เขต|อำเภอ|district|amphoe/i],
  ['area',/ทำเล|ย่าน|location|neighbou?rhood|ซอย|แขวง|ตำบล|subdistrict/i],['high',/จุดเด่น|รายละเอียด|description|highlight|detail|desc/i],['notes',/หมายเหตุ|note|remark/i],['name',/ชื่อ|โครงการ|หัวข้อ|name|title|project/i]];
function mapHeaders(hdr){
  var map={},used={};
  hdr.forEach(function(t,i){
    t=String(t||'').trim();if(!t)return;
    for(var k=0;k<ALIAS.length;k++){var key=ALIAS[k][0];if(!used[key]&&ALIAS[k][1].test(t)){map[i]=key;used[key]=1;return}}
  });
  return {map:map,keys:Object.keys(used)};
}
function cellText(v){return v==null?'':(Array.isArray(v)?v.join('\n'):String(v)).trim()}
function recFromObject(o,fileName){ // o: {key: value} with Kloze keys
  var r=blank(),t=function(k){return cellText(o[k])};
  var nm=t('name'),hi=t('high'),guess=null;
  r.deal=/เช่า|rent/i.test(t('deal'))?'rent':'sale';
  r.ptype=normType(t('ptype'));
  if(!r.ptype){guess=parseListing(nm+'\n'+hi);r.ptype=guess.ptype||'คอนโด'}
  r.name=nm;
  var p=num(o.price);r.price=p>0?p.toLocaleString('en-US',{maximumFractionDigits:2}):'';
  var sz=num(o.size);r.size=sz>0?String(sz):'';
  r.unit=/ตร\.?ว|wah/i.test(t('unit')+t('size'))?'ตร.ว.':/ตร\.?ม|sqm|m2|sq\.?m/i.test(t('unit')+t('size'))?'ตร.ม.':'';
  ['bed','bath','floor','hall','kitchen'].forEach(function(k){var n=num(o[k]);r[k]=n>0?String(Math.round(n)):''});
  r.high=hi.split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean).join('\n');
  finishRec(r);
  var m={};
  ['prov','dist','area','source','posted','owner','ownerPhone','notes'].forEach(function(k){if(t(k))m[k]=t(k)});
  m.sourceUrl=safeUrl(t('url'));
  m.importedFrom=fileName||'';
  return {rec:r,meta:m};
}
function rowsFromTable(table,fileName){
  table=table.filter(function(r){return r.some(function(c){return cellText(c)})});
  if(!table.length)return [];
  var hm=mapHeaders(table[0]);
  if(hm.keys.length>=2&&(hm.keys.indexOf('name')>=0||hm.keys.indexOf('price')>=0)){
    return table.slice(1).map(function(row){
      var o={};Object.keys(hm.map).forEach(function(i){o[hm.map[i]]=row[i]});
      return recFromObject(o,fileName);
    }).filter(function(x){return x.rec.name||x.rec.price});
  }
  // no recognisable header: every row is free text (a copied LINE message in one cell, for example)
  var out=[];
  table.forEach(function(row){var x=rowFromText(row.map(cellText).filter(Boolean).join('\n'),fileName);if(x)out.push(x)});
  return out;
}
function rowsFromObjects(arr,fileName){
  var out=[];
  arr.forEach(function(it){
    if(!it||typeof it!=='object')return;
    var keys=Object.keys(it),hm=mapHeaders(keys),o={};
    Object.keys(hm.map).forEach(function(i){o[hm.map[i]]=it[keys[i]]});
    var x=recFromObject(o,fileName);if(x.rec.name||x.rec.price)out.push(x);
  });
  return out;
}
function rowFromText(text,fileName,extra){
  var p=parseListing(text);
  if(!p.signals)return null;
  var m=Object.assign({importedFrom:fileName||''},extra||{});
  return {rec:recFromParsed(p),meta:m};
}
function parseCSV(text){
  text=text.replace(/^﻿/,'');
  var first=text.split(/\r?\n/,1)[0]||'',cnt=function(c){return first.split(c).length-1};
  var d=cnt('\t')>cnt(',')&&cnt('\t')>=cnt(';')?'\t':cnt(';')>cnt(',')?';':',';
  var rows=[],row=[],cur='',q=false;
  for(var i=0;i<text.length;i++){
    var c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
    else if(c==='"')q=true;
    else if(c===d){row.push(cur);cur=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cur);cur='';rows.push(row);row=[]}
    else cur+=c;
  }
  if(cur!==''||row.length){row.push(cur);rows.push(row)}
  return rows;
}

/* ---------- external libraries, loaded only when a file type needs them ---------- */
var LIBS={
  xlsx:{url:'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',sri:'sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw',ok:function(){return window.XLSX}},
  pdf:{url:'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',sri:'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e',ok:function(){return window.pdfjsLib}},
  ocr:{url:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',sri:'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F',ok:function(){return window.Tesseract}}
};
var libP={};
function loadLib(k){
  var L=LIBS[k];if(L.ok())return Promise.resolve();
  return libP[k]||(libP[k]=new Promise(function(res,rej){
    var s=h('script',{src:L.url});if(L.sri){s.integrity=L.sri;s.crossOrigin='anonymous'}s.onload=function(){L.ok()?res():rej(new Error('lib'))};s.onerror=function(){libP[k]=null;rej(new Error('lib'))};document.head.appendChild(s);
  }));
}
var LIBERR='โหลดตัวอ่านไฟล์ไม่ได้ (ต้องเชื่อมอินเทอร์เน็ต) ลองอีกครั้ง';
function readAs(file,how){return new Promise(function(res,rej){var f=new FileReader();f.onload=function(){res(f.result)};f.onerror=function(){rej(f.error)};f[how](file)})}

/* ---------- OCR + PDF ---------- */
function ocrCanvas(cnv,say){
  return loadLib('ocr').then(function(){
    return window.Tesseract.recognize(cnv,'tha+eng',{logger:function(m){if(m&&m.status&&say)say('OCR: '+m.status+(m.progress?' '+Math.round(m.progress*100)+'%':''))}});
  }).then(function(r){return r.data.text||''});
}
// some PDF fonts store Thai tone marks / vowels as private-use glyph variants; map them back to standard Thai
function fixThaiPUA(s){
  return s.replace(/[\uf701-\uf71a]/g,function(c){
    var n=c.charCodeAt(0)-0xf700;
    if(n>=1&&n<=4)return String.fromCharCode(0x0e34+n-1);
    if(n>=5&&n<=9)return String.fromCharCode(0x0e48+n-5);
    if(n>=10&&n<=14)return String.fromCharCode(0x0e48+n-10);
    if(n===16)return '\u0e31';
    if(n===17)return '\u0e4d';
    if(n>=18&&n<=20)return String.fromCharCode(0x0e48+n-18);
    return '';
  }).replace(/\u0e4d([\u0e48-\u0e4b]?)\u0e32/g,'$1\u0e33'); // nikhahit + sara aa -> sara am (decomposed in some PDFs)
}
function pdfText(file,say){
  return Promise.all([loadLib('pdf'),readAs(file,'readAsArrayBuffer')]).then(function(a){
    var lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    return lib.getDocument({data:a[1]}).promise;
  }).then(function(doc){
    var n=Math.min(doc.numPages,8),i=1,out=[];
    function page(){
      if(i>n)return out.join('\n');
      return doc.getPage(i++).then(function(pg){
        return pg.getTextContent().then(function(tc){
          var s='',ly=null,pe=0;
          tc.items.forEach(function(it){
            var y=it.transform[5],x=it.transform[4];
            if(!it.str.trim()&&Math.abs(it.width||0)<1)return; // zero-width spacer pdf.js inserts around combining marks
            if(ly!==null&&Math.abs(y-ly)>2)s+='\n';
            else if(ly!==null&&s&&!/\s$/.test(s)&&!/^\s/.test(it.str)&&x-pe>(it.height||10)*0.3)s+=' '; // a real horizontal gap is a space
            s+=it.str;ly=y;pe=x+(it.width||0);
          });
          s=fixThaiPUA(s);
          if(s.replace(/\s/g,'').length>=20){out.push(s);return}
          // scanned page: draw it and read it with OCR
          say&&say('หน้า '+(i-1)+' เป็นภาพสแกน กำลังอ่านด้วย OCR…');
          var vp=pg.getViewport({scale:2}),cv=h('canvas');cv.width=vp.width;cv.height=vp.height;
          return pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise.then(function(){return ocrCanvas(cv,say)}).then(function(t){out.push(t)});
        });
      }).then(page);
    }
    return page();
  });
}

/* ---------- file -> preview rows ---------- */
function rowsFromFile(file,opt,say){
  var name=file.name||'ไฟล์',ext=(name.split('.').pop()||'').toLowerCase(),type=file.type||'';
  if(/^image\//.test(type)||/^(png|jpe?g|webp|heic|gif|bmp)$/.test(ext)){
    return readAs(file,'readAsDataURL').then(function(url){
      return K.readImage(url,2000).then(function(cv){
        say('กำลังอ่านข้อความจากรูปด้วย OCR (ครั้งแรกอาจนานเพราะโหลดตัวอ่านภาษาไทย)…');
        return ocrCanvas(cv,say).then(function(t){
          var x=rowFromText(t,name);
          if(!x)return {rows:[],note:name+': OCR อ่านได้แต่แยกข้อมูลทรัพย์ไม่ได้ ลองใช้รูปที่ชัดขึ้น หรือคัดลอกข้อความมาวางแทน',text:t};
          if(opt.usePhoto)x.rec.photos=[K.photoUrl(cv)];
          return {rows:[x],note:''};
        });
      });
    });
  }
  if(ext==='pdf'||type==='application/pdf'){
    return pdfText(file,say).then(function(t){
      var x=rowFromText(t,name);
      return x?{rows:[x],note:''}:{rows:[],note:name+': อ่านข้อความจาก PDF ได้ แต่ไม่พบข้อมูลทรัพย์ (ชื่อ/ราคา)'};
    });
  }
  if(ext==='xlsx'||ext==='xls'||ext==='xlsm'){
    return Promise.all([loadLib('xlsx'),readAs(file,'readAsArrayBuffer')]).then(function(a){
      var wb=window.XLSX.read(a[1],{type:'array'}),rows=[];
      wb.SheetNames.forEach(function(sn){rows=rows.concat(rowsFromTable(window.XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:'',raw:true}),name))});
      return {rows:rows,note:rows.length?'':name+': ไม่พบแถวที่มีชื่อหรือราคา ตรวจหัวตาราง (เช่น ชื่อโครงการ, ราคา)'};
    });
  }
  return readAs(file,'readAsText').then(function(t){
    if(ext==='json'){
      var j=JSON.parse(t);
      if(j&&j.app==='kloze'&&Array.isArray(j.listings))return {rows:[],note:name+': นี่คือไฟล์สำรองของ Kloze ใช้เมนู "ข้อมูล & สำรอง" > นำเข้าไฟล์สำรอง'};
      var arr=Array.isArray(j)?j:(j.items||j.listings||j.data||j.results||[]);
      var rows=rowsFromObjects(arr,name);
      return {rows:rows,note:rows.length?'':name+': ไม่พบรายการที่มีชื่อหรือราคาใน JSON'};
    }
    if(ext==='csv'||ext==='tsv'){
      var rows2=rowsFromTable(parseCSV(t),name);
      return {rows:rows2,note:rows2.length?'':name+': ไม่พบแถวที่มีชื่อหรือราคา ตรวจหัวตาราง (เช่น ชื่อโครงการ, ราคา)'};
    }
    var x=rowFromText(t,name);
    return {rows:x?[x]:[],note:x?'':name+': แยกข้อมูลทรัพย์ไม่ได้'};
  });
}

/* ---------- duplicate keys ---------- */
function dupKey(r){return [norm(r.name),r.deal,norm(r.size),r.bed||'',r.bath||''].join('|')}

/* ---------- views / navigation ---------- */
var VIEWS=[['studio','สตูดิโอ'],['props','ทรัพย์ของฉัน','props'],['import','นำเข้า','import'],['customers','ลูกค้า & จับคู่','customers'],['discover','ค้นหาทรัพย์','discover'],['data','ข้อมูล & สำรอง','data']];
var RENDER={},cur='studio',nav=$('views');
function showView(v){
  if(!RENDER[v]&&v!=='studio')v='studio';
  cur=v;
  document.querySelector('main').hidden=v!=='studio';
  VIEWS.forEach(function(x){var s=$('v-'+x[0]);if(s)s.hidden=x[0]!==v});
  Array.prototype.forEach.call(nav.children,function(b){b.setAttribute('aria-current',b.dataset.v===v?'page':'false')});
  try{history.replaceState(null,'',v==='studio'?location.pathname+location.search:'#'+v)}catch(e){}
  if(v!=='studio'){RENDER[v]();window.scrollTo({top:0})}
}
VIEWS.forEach(function(x){
  if(x[2]&&!FLAGS[x[2]])return;
  nav.appendChild(h('button',{type:'button',class:'vtab','data-v':x[0],text:x[1],onclick:function(){K.flushNow().then(function(){showView(x[0])})}}));
});
K.setShowView(showView);
// the header buttons (sample listing, saved listings dialog) act on the Studio, so bring it back first
$('sample').addEventListener('click',function(){showView('studio')});

/* ---------- MY PROPERTIES ---------- */
var P={q:'',type:'',deal:'',status:'',cat:'',fav:false,sort:'new'};
var openDetail={};
function statusText(r){var s=r.status||'ready';return s==='sold'?'ขายแล้ว':s==='rented'?'ให้เช่าแล้ว':(r.deal==='rent'?'พร้อมให้เช่า':'พร้อมขาย')}
function locText(r){return [r.area,r.dist,r.prov].filter(Boolean).join(' · ')}
function priceText(r){var p=num(r.price);return p>0?money(p)+' บาท'+(r.deal==='rent'?'/เดือน':''):'ไม่ระบุราคา'}
function sizeText(r){return r.size?r.size+' '+(r.unit||''):''}
function metaLine(r){return [(r.deal==='rent'?'ให้เช่า':'ขาย')+(r.ptype||''),priceText(r),sizeText(r),r.bed?r.bed+' นอน':'',r.bath?r.bath+' น้ำ':''].filter(Boolean).join(' · ')}
function renderProps(){
  var root=clear($('v-props'));
  var box=h('div',{class:'vwrap'});root.appendChild(box);
  box.appendChild(h('h2',{text:'ทรัพย์ของฉัน'}));
  box.appendChild(h('p',{class:'hint',text:'คลังทรัพย์ส่วนตัวของคุณ เก็บในเบราว์เซอร์เครื่องนี้ ทรัพย์ที่ทำในสตูดิโอจะเข้ามาที่นี่อัตโนมัติ ข้อมูลเจ้าของ โน้ตส่วนตัว และราคาย้อนหลังไม่ถูกใส่ในโบรชัวร์หรือโพสต์'}));
  K.allListings().then(function(all){
    var cats={};all.forEach(function(r){if(r.cat)cats[r.cat]=1});
    var q=inp('search','ชื่อโครงการ / ทำเล / จุดเด่น / เจ้าของ',P.q);q.oninput=function(){P.q=q.value;list()};
    var type=sel([['','ทุกประเภท']].concat(PT.map(function(t){return [t,t]})),P.type);type.onchange=function(){P.type=type.value;list()};
    var deal=sel([['','ขาย/เช่า'],['sale','ขาย'],['rent','ให้เช่า']],P.deal);deal.onchange=function(){P.deal=deal.value;list()};
    var st=sel([['','ทุกสถานะ'],['ready','พร้อมขาย/พร้อมให้เช่า'],['sold','ขายแล้ว'],['rented','ให้เช่าแล้ว']],P.status);st.onchange=function(){P.status=st.value;list()};
    var cat=sel([['','ทุกหมวด']].concat(Object.keys(cats).sort().map(function(c){return [c,c]})),P.cat);cat.onchange=function(){P.cat=cat.value;list()};
    var sort=sel([['new','แก้ไขล่าสุด'],['price','ราคาต่ำ→สูง'],['priceD','ราคาสูง→ต่ำ'],['name','ชื่อ ก-ฮ']],P.sort);sort.onchange=function(){P.sort=sort.value;list()};
    var fav=h('input',{type:'checkbox',checked:P.fav});fav.onchange=function(){P.fav=fav.checked;list()};
    box.appendChild(h('div',{class:'filters'},[field('ค้นหา',q,true),field('ประเภท',type),field('ขาย/เช่า',deal),field('สถานะ',st),field('หมวด',cat),field('เรียง',sort),
      h('label',{class:'chk'},[fav,' เฉพาะรายการโปรด'])]));
    var info=h('p',{class:'hint',role:'status'});box.appendChild(info);
    var ul=h('ul',{class:'plist'});box.appendChild(ul);
    box.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'+ ทรัพย์ใหม่ในสตูดิโอ',onclick:function(){K.newInStudio()}}),
      h('button',{type:'button',class:'btn',text:'นำเข้าทรัพย์',onclick:function(){showView('import')}})]));
    var dups={};all.forEach(function(r){var k=dupKey(r);(dups[k]=dups[k]||[]).push(r.id)});
    function list(){
      var q2=norm(P.q),rows=all.filter(function(r){
        if(P.type&&r.ptype!==P.type)return false;if(P.deal&&r.deal!==P.deal)return false;if(P.status&&(r.status||'ready')!==P.status)return false;
        if(P.cat&&r.cat!==P.cat)return false;if(P.fav&&!r.fav)return false;
        if(q2){var hay=norm([r.name,r.cat,locText(r),r.high,r.owner,r.ownerPhone,r.source,r.notes].join(' '));if(hay.indexOf(q2)<0)return false}
        return true;
      });
      rows.sort(function(a,b){return P.sort==='price'?(num(a.price)||1e15)-(num(b.price)||1e15):P.sort==='priceD'?(num(b.price)||0)-(num(a.price)||0):P.sort==='name'?String(a.name).localeCompare(String(b.name),'th'):b.updatedAt-a.updatedAt});
      info.textContent='แสดง '+rows.length+' จาก '+all.length+' รายการ';
      clear(ul);
      if(!rows.length)ul.appendChild(h('li',{class:'empty',text:all.length?'ไม่พบรายการที่ตรงกับตัวกรอง':'ยังไม่มีทรัพย์ในคลัง เริ่มจากสตูดิโอ (ใส่ชื่อและราคา ระบบบันทึกให้เอง) หรือกดนำเข้าทรัพย์'}));
      rows.forEach(function(r){ul.appendChild(card(r,dups[dupKey(r)].length>1,reload))});
    }
    function reload(){K.allListings().then(function(n){all=n;dups={};all.forEach(function(r){var k=dupKey(r);(dups[k]=dups[k]||[]).push(r.id)});list();K.refreshCount()})}
    list();
  });
}
function card(r,isDup,reload){
  var li=h('li',{class:'pcard'+((r.status&&r.status!=='ready')?' done':'')});
  var th=r.photos&&r.photos[0]?h('img',{class:'th',src:r.photos[0],alt:''}):h('div',{class:'th',text:r.ptype||'ทรัพย์'});
  var star=h('button',{type:'button',class:'star','aria-pressed':String(!!r.fav),'aria-label':(r.fav?'เอาออกจากรายการโปรด ':'เพิ่มเป็นรายการโปรด ')+r.name,text:r.fav?'★':'☆',onclick:function(){
    K.patchListing(r.id,{fav:!r.fav}).then(reload)}});
  var chips=h('div',{class:'chips'},[h('span',{class:'chip st-'+(r.status||'ready'),text:statusText(r)})]);
  if(r.cat)chips.appendChild(h('span',{class:'chip',text:r.cat}));
  if(isDup)chips.appendChild(h('span',{class:'chip warn',text:'อาจซ้ำ'}));
  if(r.source)chips.appendChild(h('span',{class:'chip',text:'ที่มา: '+r.source}));
  var head=h('div',{class:'pmain'},[h('b',{text:r.name||'(ไม่มีชื่อ)'}),h('div',{class:'meta',text:metaLine(r)}),locText(r)?h('div',{class:'meta',text:'ทำเล: '+locText(r)}):null,chips]);
  var btns=h('div',{class:'btns'});
  function plain(){
    clear(btns);
    btns.appendChild(h('button',{type:'button',class:'textbtn danger',text:'ลบ','aria-label':'ลบ '+r.name,onclick:ask}));
    btns.appendChild(h('button',{type:'button',class:'btn',text:openDetail[r.id]?'ซ่อนรายละเอียด':'รายละเอียด / แก้ไขข้อมูล',onclick:function(){openDetail[r.id]=!openDetail[r.id];reload()}}));
    btns.appendChild(h('button',{type:'button',class:'btn solid',text:'สร้างโบรชัวร์',onclick:function(){K.openInStudio(r)}}));
  }
  function ask(){
    clear(btns);btns.appendChild(h('span',{class:'ask',text:'ลบรายการนี้ถาวร?'}));
    btns.appendChild(h('button',{type:'button',class:'btn',text:'ลบเลย',onclick:function(){K.deleteListing(r.id).then(reload)}}));
    var no=h('button',{type:'button',class:'btn solid',text:'ยกเลิก',onclick:plain});btns.appendChild(no);no.focus();
  }
  plain();
  li.appendChild(th);li.appendChild(head);li.appendChild(star);
  if(openDetail[r.id])li.appendChild(detail(r,reload));
  li.appendChild(btns);
  return li;
}
function detail(r,reload){
  var d=h('div',{class:'pdetail'});
  var st=sel([['ready','พร้อมขาย / พร้อมให้เช่า'],['sold','ขายแล้ว'],['rented','ให้เช่าแล้ว']],r.status||'ready');
  var cat=inp('text','เช่น คอนโดใกล้ BTS, ลูกค้า VIP',r.cat);cat.setAttribute('list','catlist');
  var prov=inp('text','จังหวัด',r.prov),dist=inp('text','เขต/อำเภอ',r.dist),area=inp('text','ย่าน/ทำเล',r.area);
  var src=inp('text','เช่น เจ้าของฝากขาย, เพื่อนนายหน้า',r.source),surl=inp('url','ลิงก์ประกาศต้นฉบับ (ถ้ามี)',r.sourceUrl);
  var own=inp('text','ชื่อเจ้าของ/ผู้ติดต่อ',r.owner),ph=inp('tel','เบอร์เจ้าของ',r.ownerPhone);
  var notes=h('textarea',{class:'in',rows:'3',placeholder:'โน้ตส่วนตัว (ไม่แสดงในโบรชัวร์)'});notes.value=r.notes||'';
  var dl=h('datalist',{id:'catlist'});
  K.allListings().then(function(a){var s={};a.forEach(function(x){if(x.cat)s[x.cat]=1});Object.keys(s).forEach(function(c){dl.appendChild(h('option',{value:c}))})});
  d.appendChild(dl);
  d.appendChild(h('div',{class:'grid2'},[field('สถานะ',st),field('หมวดหมู่',cat),field('จังหวัด',prov),field('เขต/อำเภอ',dist),field('ย่าน/ทำเล',area,true),field('แหล่งที่มา',src),field('ลิงก์ต้นฉบับ',surl)]));
  d.appendChild(h('p',{class:'hint priv',text:'ข้อมูลส่วนตัว: เก็บในเครื่องนี้ ไม่แสดงในโบรชัวร์และหน้าสาธารณะ'}));
  d.appendChild(h('div',{class:'grid2'},[field('เจ้าของ',own),field('เบอร์เจ้าของ',ph),field('โน้ตส่วนตัว',notes,true)]));
  var hist=r.priceHistory||[];
  if(hist.length){
    d.appendChild(h('div',{class:'phist'},[h('b',{text:'ประวัติราคา'}),h('ul',{},hist.slice().reverse().map(function(x,i,a){
      var prev=a[i+1],n=num(x.price),pn=prev?num(prev.price):NaN,diff=isFinite(pn)&&n>0?n-pn:0;
      return h('li',{text:dateStr(x.t)+'  '+(n>0?money(n):'-')+' บาท'+(diff?'  ('+(diff>0?'+':'')+money(diff)+')':'')});
    }))]));
  }
  if(r.sourceUrl&&safeUrl(r.sourceUrl))d.appendChild(h('a',{class:'textbtn',href:safeUrl(r.sourceUrl),target:'_blank',rel:'noopener noreferrer',text:'เปิดประกาศต้นฉบับ'}));
  d.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'บันทึกรายละเอียด',onclick:function(){
    K.patchListing(r.id,{status:st.value==='ready'?'':st.value,cat:cat.value.trim(),prov:prov.value.trim(),dist:dist.value.trim(),area:area.value.trim(),source:src.value.trim(),sourceUrl:safeUrl(surl.value),owner:own.value.trim(),ownerPhone:ph.value.trim(),notes:notes.value.trim()})
      .then(function(){K.toast('บันทึกรายละเอียดแล้ว');openDetail[r.id]=false;reload()});
  }})]));
  return d;
}
RENDER.props=renderProps;

/* ---------- IMPORT (shared preview used by Import and Discover) ---------- */
function previewInto(box,rows,target,meta,done){
  clear(box);
  if(!rows.length)return;
  K.allListings().then(function(inv){
    var have={};inv.forEach(function(r){have[dupKey(r)]=1});
    var seen={},items=rows.map(function(x){
      var k=dupKey(x.rec),dupe=!!have[k]||!!seen[k];seen[k]=1;
      return {x:x,dupe:dupe,on:!dupe&&!!x.rec.name};
    });
    box.appendChild(h('h3',{text:'ตรวจสอบก่อนบันทึก ('+rows.length+' รายการ)'}));
    box.appendChild(h('p',{class:'hint',text:'ข้อมูลถูกแยกอัตโนมัติ แก้ชื่อและราคาในตารางได้ เลือกเฉพาะรายการที่ต้องการ รายการที่ซ้ำกับคลัง/ในไฟล์เดียวกันจะไม่ถูกเลือกให้อัตโนมัติ ยังไม่มีอะไรถูกบันทึกจนกว่าจะกดยืนยัน'}));
    var list=h('ul',{class:'pv'});box.appendChild(list);
    items.forEach(function(it){
      var r=it.x.rec,cb=h('input',{type:'checkbox',checked:it.on,'aria-label':'เลือก '+(r.name||'รายการ')});cb.onchange=function(){it.on=cb.checked};
      var nm=h('input',{class:'in',value:r.name,placeholder:'ชื่อโครงการ','aria-label':'ชื่อโครงการ'});nm.oninput=function(){r.name=nm.value.trim();if(!r.name){cb.checked=false;it.on=false}};
      var pr=h('input',{class:'in',value:r.price,placeholder:'ราคา',inputmode:'decimal','aria-label':'ราคา'});pr.oninput=function(){var n=num(pr.value);r.price=n>0?n.toLocaleString('en-US',{maximumFractionDigits:2}):''};
      var chips=h('div',{class:'chips'},[h('span',{class:'chip',text:(r.deal==='rent'?'ให้เช่า ':'ขาย ')+r.ptype}),r.size?h('span',{class:'chip',text:r.size+' '+r.unit}):null,r.bed?h('span',{class:'chip',text:r.bed+' นอน'}):null,r.bath?h('span',{class:'chip',text:r.bath+' น้ำ'}):null,
        it.dupe?h('span',{class:'chip warn',text:'ซ้ำกับรายการที่มีอยู่'}):null,!r.price?h('span',{class:'chip warn',text:'ยังไม่มีราคา'}):null,it.x.meta.importedFrom?h('span',{class:'chip',text:it.x.meta.importedFrom}):null]);
      list.appendChild(h('li',{},[h('label',{class:'chk sel'},[cb]),h('div',{class:'pvf'},[nm,pr,chips])]));
    });
    var msg=h('p',{class:'hint',role:'status'});
    var ok=h('button',{type:'button',class:'btn solid',text:'ยืนยันบันทึกรายการที่เลือก',onclick:function(){
      var pick=items.filter(function(i){return i.on&&i.x.rec.name});
      if(!pick.length){msg.textContent='ยังไม่ได้เลือกรายการที่มีชื่อ';return}
      ok.disabled=true;
      save(pick.map(function(i){return i.x}),target,meta).then(function(n){clear(box);toastDone(n,target);done&&done(n)},function(){ok.disabled=false;msg.textContent='บันทึกไม่ได้ พื้นที่เบราว์เซอร์อาจเต็ม'});
    }});
    box.appendChild(h('div',{class:'bar'},[ok,h('button',{type:'button',class:'btn',text:'ยกเลิก',onclick:function(){clear(box)}})]));
    box.appendChild(msg);
  });
}
function toastDone(n,target){K.toast('บันทึกแล้ว '+n+' รายการ'+(target==='feed'?' เข้าฟีด Discover':' เข้าทรัพย์ของฉัน'))}
function save(xs,target,meta){
  var now=Date.now();
  if(target==='feed'){
    return xPutMany('feed',xs.map(function(x,i){return Object.assign({id:uid('f'),importedAt:now+i,srcName:meta.source||x.meta.source||'ไม่ระบุแหล่ง',rights:true},x.rec,x.meta,{source:meta.source||x.meta.source||'ไม่ระบุแหล่ง'})})).then(function(){return xs.length});
  }
  var recs=xs.map(function(x,i){
    var r=Object.assign({},x.rec,x.meta);
    r.id=uid('l');r.updatedAt=now+i;r.createdAt=now;
    if(meta.sourceUrl&&xs.length===1&&!r.sourceUrl)r.sourceUrl=safeUrl(meta.sourceUrl);
    r.priceHistory=num(r.price)>0?[{t:now,price:r.price}]:[];
    return r;
  });
  return K.putMany(recs).then(function(){K.refreshCount();return recs.length});
}
function renderImport(){
  var root=clear($('v-import')),box=h('div',{class:'vwrap'});root.appendChild(box);
  box.appendChild(h('h2',{text:'Smart Import · นำเข้าทรัพย์'}));
  box.appendChild(h('p',{class:'hint',text:'ข้อมูลที่นำเข้าจะถูกแยกลงช่องเดียวกับฟอร์มในสตูดิโอ แล้วให้คุณตรวจก่อนบันทึกทุกครั้ง ไฟล์ Excel ใช้เป็นช่องทางนำเข้าเท่านั้น'}));
  var txt=h('textarea',{class:'in',rows:'6',placeholder:'วางข้อความทรัพย์จาก LINE ที่นี่ (วางได้ทีละหลายรายการ คั่นด้วยบรรทัดว่างสองบรรทัดหรือเส้น ---)'});
  var surl=inp('url','ลิงก์ประกาศต้นฉบับ (ถ้ามี) เก็บไว้เป็นแหล่งที่มา');
  var fi=h('input',{class:'in',type:'file',multiple:true,accept:'.csv,.tsv,.xlsx,.xls,.json,.pdf,.txt,image/*'});
  var usePhoto=h('input',{type:'checkbox'});
  var msg=h('p',{class:'hint',role:'status'}),prev=h('div',{class:'prev'});
  box.appendChild(h('div',{class:'card'},[
    h('h3',{text:'1) ข้อความจาก LINE / หน้าประกาศ'}),field('ข้อความ',txt,true),field('ลิงก์ต้นฉบับ',surl),
    h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'แยกข้อมูลจากข้อความ',onclick:function(){
      var parts=txt.value.split(/\n\s*\n\s*\n|\n\s*[-=_]{3,}\s*\n/).filter(function(s){return s.trim()});
      if(!parts.length){msg.textContent='ยังไม่ได้วางข้อความ';return}
      var rows=[];parts.forEach(function(p){var x=rowFromText(p,'LINE/ข้อความ',surl.value&&parts.length===1?{sourceUrl:safeUrl(surl.value)}:null);if(x)rows.push(x)});
      msg.textContent=rows.length?'แยกได้ '+rows.length+' รายการ ตรวจด้านล่างแล้วกดยืนยัน':'แยกข้อมูลไม่ได้ ลองวางข้อความที่มีชื่อโครงการหรือราคา';
      previewInto(prev,rows,'inventory',{sourceUrl:surl.value},function(){txt.value='';surl.value=''});
    }})]),
    h('p',{class:'hint',text:'หมายเหตุลิงก์: ระบบยังไม่ดึงเนื้อหาจากเว็บอื่นให้อัตโนมัติ (เบราว์เซอร์ถูกจำกัดสิทธิ์ข้ามเว็บ และต้องได้รับอนุญาตจากเจ้าของข้อมูล) ให้คัดลอกข้อความจากประกาศมาวาง แล้วใส่ลิงก์ไว้เป็นแหล่งที่มา'})]));
  box.appendChild(h('div',{class:'card'},[
    h('h3',{text:'2) ไฟล์ · CSV / Excel / PDF / รูปภาพ (OCR)'}),field('เลือกไฟล์ (เลือกได้หลายไฟล์)',fi,true),
    h('label',{class:'chk'},[usePhoto,' ถ้าเป็นรูปภาพ ให้ใช้รูปนั้นเป็นรูปทรัพย์ด้วย']),
    h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'อ่านไฟล์',onclick:function(){
      var fs=Array.prototype.slice.call(fi.files||[]);if(!fs.length){msg.textContent='ยังไม่ได้เลือกไฟล์';return}
      var all=[],notes=[],i=0;
      function next(){
        if(i>=fs.length){
          msg.textContent=(all.length?'พบ '+all.length+' รายการ ตรวจด้านล่างแล้วกดยืนยัน. ':'ยังไม่พบรายการที่นำเข้าได้. ')+notes.join(' | ');
          previewInto(prev,all,'inventory',{},function(){fi.value=''});return;
        }
        var f=fs[i++];msg.textContent='กำลังอ่าน '+f.name+'…';
        rowsFromFile(f,{usePhoto:usePhoto.checked},function(t){msg.textContent=f.name+' · '+t}).then(function(r){all=all.concat(r.rows);if(r.note)notes.push(r.note)},function(e){notes.push(f.name+': อ่านไม่สำเร็จ ('+(e&&e.message==='lib'?LIBERR:'ไฟล์เสียหรือรูปแบบไม่รองรับ')+')')}).then(next);
      }
      next();
    }})]),
    h('p',{class:'hint',text:'ตารางควรมีหัวคอลัมน์ เช่น ชื่อโครงการ, ราคา, ขาย/เช่า, ประเภท, พื้นที่, ห้องนอน, ห้องน้ำ, ชั้น, จุดเด่น, จังหวัด, เขต, ทำเล, ลิงก์, แหล่งที่มา ถ้าไม่มีหัวคอลัมน์ ระบบจะอ่านแต่ละแถวเป็นข้อความ OCR อ่านภาษาไทยได้ไม่แม่นเสมอ ตรวจผลทุกครั้ง'})]));
  box.appendChild(msg);box.appendChild(prev);
}
RENDER.import=renderImport;

/* ---------- CUSTOMERS + MATCHING ---------- */
var editingC=null;
function contact(){try{return JSON.parse(localStorage.getItem('proagent.contact.v1'))||{}}catch(e){return {}}}
function matchOne(c,r,src){
  var p=num(r.price),score=0,why=[],soft=[];
  if(src==='inv'&&(r.status==='sold'||r.status==='rented'))return null;
  if(c.deal&&r.deal!==c.deal)return null;
  if(c.ptype&&r.ptype!==c.ptype)return null;
  var bmin=num(c.bmin),bmax=num(c.bmax);
  if(p>0){
    if(bmin>0&&p<bmin)return null;
    if(bmax>0){if(p>bmax*1.1)return null;if(p>bmax){score+=1;soft.push('เกินงบเล็กน้อย (ไม่เกิน 10%)')}else{score+=3;why.push('อยู่ในงบ')}}
    else if(bmin>0){score+=2;why.push('อยู่ในงบ')}
  }else if(bmin>0||bmax>0)soft.push('ทรัพย์ไม่ระบุราคา');
  var hay=norm([r.name,r.prov,r.dist,r.area,r.high].join(' '));
  var toks=String(c.loc||'').split(/[,\s]+/).filter(Boolean),hit=toks.filter(function(t){return hay.indexOf(norm(t))>=0});
  if(toks.length){if(hit.length){score+=2*hit.length;why.push('ทำเล: '+hit.join(', '))}else soft.push('ยังไม่พบคำทำเลที่ต้องการ')}
  if(num(c.bed)>0){var b=num(r.bed);if(b>0){if(b>=num(c.bed)){score+=2;why.push(b+' ห้องนอน')}else return null}else soft.push('ไม่ระบุห้องนอน')}
  if(num(c.bath)>0){var t=num(r.bath);if(t>0){if(t>=num(c.bath)){score+=1;why.push(t+' ห้องน้ำ')}else return null}else soft.push('ไม่ระบุห้องน้ำ')}
  var ex=String(c.extra||'').split(/[,\n]+/).map(function(s){return s.trim()}).filter(Boolean);
  ex.forEach(function(k){if(hay.indexOf(norm(k))>=0){score+=1;why.push(k)}else soft.push('ยังไม่พบ "'+k+'"')});
  return {r:r,src:src,score:score,why:why,soft:soft};
}
function proposalText(c,picks){
  var ct=contact(),nm=String(c.name||'ลูกค้า'),L=['เรียน '+(/^คุณ/.test(nm)?'':'คุณ')+nm,'ทรัพย์ที่ตรงกับความต้องการ '+picks.length+' รายการ',''];
  picks.forEach(function(m,i){var r=m.r;L.push((i+1)+') '+r.name+' — '+(r.deal==='rent'?'ให้เช่า':'ขาย')+r.ptype+' '+priceText(r));
    var d=[sizeText(r),r.bed?r.bed+' นอน':'',r.bath?r.bath+' น้ำ':'',locText(r)].filter(Boolean).join(' · ');if(d)L.push('   '+d);if(m.src==='feed'&&safeUrl(r.sourceUrl||r.url))L.push('   ดูประกาศ: '+safeUrl(r.sourceUrl||r.url))});
  L.push('','สนใจนัดชมทรัพย์ ติดต่อ '+[ct.n,ct.p].filter(Boolean).join(' '));
  return L.join('\n');
}
function renderCustomers(){
  var root=clear($('v-customers')),box=h('div',{class:'vwrap'});root.appendChild(box);
  box.appendChild(h('h2',{text:'ลูกค้า & จับคู่ทรัพย์'}));
  box.appendChild(h('p',{class:'hint',text:'บันทึกความต้องการของลูกค้า ระบบเทียบกับทรัพย์ในคลังของคุณ (และฟีด Discover ที่นำเข้าไว้) ด้วยเงื่อนไขที่เห็นได้ชัด ไม่ใช่การคาดเดา เก็บในเครื่องนี้เท่านั้น'}));
  xAll('customers').then(function(cs){
    cs.sort(function(a,b){return b.updatedAt-a.updatedAt});
    var c=editingC?cs.filter(function(x){return x.id===editingC})[0]||{}:{};
    var nm=inp('text','ชื่อลูกค้า',c.name),ph=inp('tel','เบอร์/LINE',c.phone),deal=sel([['','ขาย/เช่า (ไม่ระบุ)'],['sale','ซื้อ'],['rent','เช่า']],c.deal||''),
      pt=sel([['','ทุกประเภท']].concat(PT.map(function(t){return [t,t]})),c.ptype||''),bmin=inp('text','งบต่ำสุด (บาท)',c.bmin),bmax=inp('text','งบสูงสุด (บาท)',c.bmax),
      loc=inp('text','ทำเล/จังหวัด/โครงการ คั่นด้วยเว้นวรรคหรือ ,',c.loc),bed=inp('number','ห้องนอนอย่างน้อย',c.bed),bath=inp('number','ห้องน้ำอย่างน้อย',c.bath),
      ex=inp('text','ต้องการเพิ่มเติม เช่น ใกล้ BTS, เลี้ยงสัตว์ได้ (คั่นด้วย ,)',c.extra),nt=h('textarea',{class:'in',rows:'2',placeholder:'โน้ตส่วนตัวเกี่ยวกับลูกค้า'});nt.value=c.notes||'';
    var msg=h('p',{class:'hint',role:'status'});
    box.appendChild(h('div',{class:'card'},[h('h3',{text:editingC?'แก้ไขลูกค้า':'เพิ่มลูกค้า'}),
      h('div',{class:'grid2'},[field('ชื่อ',nm),field('ติดต่อ',ph),field('ต้องการ',deal),field('ประเภททรัพย์',pt),field('งบต่ำสุด',bmin),field('งบสูงสุด',bmax),field('ทำเล',loc,true),field('ห้องนอน',bed),field('ห้องน้ำ',bath),field('ความต้องการเพิ่มเติม',ex,true),field('โน้ต',nt,true)]),
      h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'บันทึกลูกค้า',onclick:function(){
        if(!nm.value.trim()){msg.textContent='ใส่ชื่อลูกค้าก่อน';nm.focus();return}
        var rec=Object.assign({},c,{id:c.id||uid('c'),name:nm.value.trim(),phone:ph.value.trim(),deal:deal.value,ptype:pt.value,bmin:bmin.value.trim(),bmax:bmax.value.trim(),loc:loc.value.trim(),bed:bed.value,bath:bath.value,extra:ex.value.trim(),notes:nt.value.trim(),updatedAt:Date.now(),createdAt:c.createdAt||Date.now()});
        xPutMany('customers',[rec]).then(function(){editingC=null;K.toast('บันทึกลูกค้าแล้ว');renderCustomers()});
      }}),editingC?h('button',{type:'button',class:'btn',text:'ยกเลิกการแก้ไข',onclick:function(){editingC=null;renderCustomers()}}):null]),msg]));
    var ul=h('ul',{class:'plist'});box.appendChild(h('h3',{text:'ลูกค้าทั้งหมด ('+cs.length+')'}));box.appendChild(ul);
    if(!cs.length)ul.appendChild(h('li',{class:'empty',text:'ยังไม่มีลูกค้า'}));
    cs.forEach(function(x){
      var res=h('div',{class:'matches'});
      var need=[x.deal==='rent'?'เช่า':x.deal==='sale'?'ซื้อ':'',x.ptype,(x.bmin||x.bmax)?'งบ '+(x.bmin||'0')+'–'+(x.bmax||'ไม่จำกัด'):'',x.loc?'ทำเล '+x.loc:'',x.bed?'≥'+x.bed+' นอน':'',x.bath?'≥'+x.bath+' น้ำ':'',x.extra].filter(Boolean).join(' · ');
      var li=h('li',{class:'pcard cust'},[h('div',{class:'pmain'},[h('b',{text:x.name}),h('div',{class:'meta',text:[x.phone,need].filter(Boolean).join(' · ')||'ยังไม่ระบุความต้องการ'}),x.notes?h('div',{class:'meta',text:'โน้ต: '+x.notes}):null]),
        h('div',{class:'btns'},[h('button',{type:'button',class:'textbtn danger',text:'ลบ','aria-label':'ลบลูกค้า '+x.name,onclick:function(){
          if(!confirm('ลบลูกค้า '+x.name+' ถาวร?'))return;xDel('customers',x.id).then(renderCustomers)}}),
          h('button',{type:'button',class:'btn',text:'แก้ไข',onclick:function(){editingC=x.id;renderCustomers();window.scrollTo({top:0})}}),
          h('button',{type:'button',class:'btn solid',text:'จับคู่ทรัพย์',onclick:function(){runMatch(x,res)}})]),res]);
      ul.appendChild(li);
    });
  });
}
function runMatch(c,res){
  clear(res);res.appendChild(h('p',{class:'hint',text:'กำลังจับคู่…'}));
  Promise.all([K.allListings(),xAll('feed')]).then(function(a){
    var ms=[],have={};a[0].forEach(function(r){have[dupKey(r)]=1;var m=matchOne(c,r,'inv');if(m)ms.push(m)});a[1].forEach(function(r){if(have[dupKey(r)])return;var m=matchOne(c,r,'feed');if(m)ms.push(m)}); // a feed item already saved to the inventory is shown once
    ms.sort(function(x,y){return y.score-x.score||(num(x.r.price)||0)-(num(y.r.price)||0)});
    clear(res);
    if(!ms.length){res.appendChild(h('p',{class:'hint',text:'ยังไม่มีทรัพย์ที่ตรงเงื่อนไข ('+a[0].length+' รายการในคลัง, '+a[1].length+' ในฟีด) ลองขยายงบ ลดเงื่อนไข หรือนำเข้าทรัพย์เพิ่ม'}));return}
    ms=ms.slice(0,20);var on={};
    res.appendChild(h('p',{class:'hint',text:'พบ '+ms.length+' รายการที่ตรงเงื่อนไข เรียงตามความตรง เลือกรายการที่จะเสนอลูกค้า'}));
    var ul=h('ul',{class:'mlist'});res.appendChild(ul);
    ms.forEach(function(m,i){
      var cb=h('input',{type:'checkbox','aria-label':'เลือก '+m.r.name});cb.onchange=function(){on[i]=cb.checked};
      ul.appendChild(h('li',{},[h('label',{class:'chk sel'},[cb]),h('div',{class:'pvf'},[h('b',{text:m.r.name}),h('div',{class:'meta',text:metaLine(m.r)+(m.src==='feed'?' · จากฟีด: '+(m.r.source||''):'')}),
        h('div',{class:'chips'},m.why.map(function(w){return h('span',{class:'chip ok',text:w})}).concat(m.soft.map(function(w){return h('span',{class:'chip warn',text:w})}))),
        h('div',{class:'btns'},[m.src==='inv'?h('button',{type:'button',class:'btn',text:'สร้างโบรชัวร์',onclick:function(){K.openInStudio(m.r)}}):h('button',{type:'button',class:'btn',text:'บันทึกเข้าคลัง + สร้างโบรชัวร์',onclick:function(){feedToInventory(m.r).then(function(rec){K.openInStudio(rec)})}})])])]));
    });
    var out=h('p',{class:'hint',role:'status'});
    res.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'คัดลอกข้อความเสนอลูกค้า',onclick:function(){
      var picks=ms.filter(function(m,i){return on[i]});if(!picks.length){out.textContent='เลือกอย่างน้อย 1 รายการก่อน';return}
      var t=proposalText(c,picks);
      (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){out.textContent='คัดลอกข้อความเสนอ '+picks.length+' รายการแล้ว วางใน LINE ได้เลย'},function(){out.textContent='คัดลอกอัตโนมัติไม่ได้ ข้อความอยู่ด้านล่าง';res.appendChild(h('textarea',{class:'in',rows:'8',readonly:true,value:t}))});
    }})]));
    res.appendChild(out);
  });
}
RENDER.customers=renderCustomers;

/* ---------- DISCOVER (authorized feeds only) ---------- */
var D={q:'',pmin:'',pmax:'',type:'',deal:'',bed:'',bath:'',src:''};
function feedToInventory(f){
  var now=Date.now(),r=Object.assign({},f);
  ['importedAt','srcName','rights'].forEach(function(k){delete r[k]});
  r.sourceUrl=safeUrl(f.sourceUrl||f.url);r.id=uid('l');r.updatedAt=now;r.createdAt=now;r.photos=[];
  r.priceHistory=num(r.price)>0?[{t:now,price:r.price}]:[];
  return K.putMany([r]).then(function(){K.refreshCount();K.toast('บันทึกเข้าทรัพย์ของฉันแล้ว');return r});
}
function renderDiscover(){
  var root=clear($('v-discover')),box=h('div',{class:'vwrap'});root.appendChild(box);
  box.appendChild(h('h2',{text:'ค้นหาทรัพย์ (Discover)'}));
  Promise.all([xAll('feed'),K.allListings()]).then(function(ab){
    var feed=ab[0],haveInv={};ab[1].forEach(function(r){haveInv[dupKey(r)]=1});
    var srcs={};feed.forEach(function(f){var s=srcs[f.source]=srcs[f.source]||{n:0,t:0};s.n++;s.t=Math.max(s.t,f.importedAt||0)});
    var st=h('div',{class:'card status'},[h('h3',{text:'สถานะแหล่งข้อมูล'})]);
    if(!feed.length)st.appendChild(h('p',{class:'warnbox',text:'ยังไม่มีแหล่งข้อมูลภายนอกเชื่อมต่อ หน้านี้จะแสดงเฉพาะรายการจากแหล่งที่คุณมีสิทธิ์ใช้และนำเข้าเอง (ฟีด CSV/Excel/JSON หรือ API ของพาร์ตเนอร์) ไม่มีข้อมูลจำลองและไม่มีการดึงข้อมูลจากเว็บอื่นแบบอัตโนมัติ'}));
    Object.keys(srcs).forEach(function(s){
      st.appendChild(h('div',{class:'srcrow'},[h('span',{text:s+' · '+srcs[s].n+' รายการ · นำเข้าล่าสุด '+dateStr(srcs[s].t)}),
        h('button',{type:'button',class:'textbtn danger',text:'ลบรายการของแหล่งนี้','aria-label':'ลบรายการของแหล่ง '+s,onclick:function(){
          if(!confirm('ลบรายการฟีดทั้งหมดของ "'+s+'" ออกจาก Discover? (ไม่กระทบทรัพย์ในคลังของคุณ)'))return;
          Promise.all(feed.filter(function(f){return f.source===s}).map(function(f){return xDel('feed',f.id)})).then(renderDiscover)}})]));
    });
    var imp=h('details',{class:'imp'},[h('summary',{text:'เชื่อมต่อแหล่งข้อมูลที่ได้รับอนุญาต'})]);
    var sname=inp('text','ชื่อแหล่งข้อมูล เช่น พาร์ตเนอร์ ABC'),fi=h('input',{class:'in',type:'file',accept:'.csv,.tsv,.xlsx,.xls,.json'}),url=inp('url','ลิงก์ฟีด JSON ที่พาร์ตเนอร์ให้ (ต้องเปิดให้เรียกจากเบราว์เซอร์ได้)');
    var rights=h('input',{type:'checkbox'}),msg=h('p',{class:'hint',role:'status'}),prev=h('div',{class:'prev'});
    function need(){if(!sname.value.trim()){msg.textContent='ใส่ชื่อแหล่งข้อมูลก่อน';sname.focus();return false}if(!rights.checked){msg.textContent='ต้องยืนยันว่ามีสิทธิ์ใช้ข้อมูลนี้ก่อน (สัญญาพาร์ตเนอร์/ได้รับอนุญาต)';return false}return true}
    imp.appendChild(h('div',{class:'grid2'},[field('ชื่อแหล่งข้อมูล',sname,true),field('ไฟล์ฟีด (CSV / Excel / JSON)',fi,true),field('หรือ ลิงก์ฟีด JSON',url,true)]));
    imp.appendChild(h('label',{class:'chk'},[rights,' ยืนยันว่าฉันมีสิทธิ์นำข้อมูลนี้มาใช้เชิงพาณิชย์ และไม่ได้ได้มาจากการเลี่ยงระบบป้องกันของเว็บไซต์ใด']));
    imp.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'อ่านไฟล์ฟีด',onclick:function(){
      if(!need())return;var f=fi.files&&fi.files[0];if(!f){msg.textContent='ยังไม่ได้เลือกไฟล์';return}
      msg.textContent='กำลังอ่าน…';
      rowsFromFile(f,{},function(t){msg.textContent=t}).then(function(r){msg.textContent=r.rows.length?'พบ '+r.rows.length+' รายการ ตรวจแล้วกดยืนยัน':(r.note||'ไม่พบรายการ');previewInto(prev,r.rows,'feed',{source:sname.value.trim()},renderDiscover)},function(e){msg.textContent='อ่านไม่สำเร็จ '+(e&&e.message==='lib'?LIBERR:'')});
    }}),h('button',{type:'button',class:'btn',text:'ดึงจากลิงก์ฟีด',onclick:function(){
      if(!need())return;var u=safeUrl(url.value);if(!u){msg.textContent='ใส่ลิงก์ที่ขึ้นต้นด้วย https://';return}
      msg.textContent='กำลังดึงฟีด…';
      fetch(u,{credentials:'omit'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(function(j){
        var arr=Array.isArray(j)?j:(j.items||j.listings||j.data||j.results||[]),rows=rowsFromObjects(arr,u);
        msg.textContent=rows.length?'พบ '+rows.length+' รายการ ตรวจแล้วกดยืนยัน':'ไม่พบรายการที่มีชื่อหรือราคา';previewInto(prev,rows,'feed',{source:sname.value.trim()},renderDiscover);
      },function(e){msg.textContent='ดึงฟีดไม่สำเร็จ: '+(e&&e.message||'เครือข่าย')+' (ถ้าเป็นปัญหา CORS ต้องให้พาร์ตเนอร์เปิดสิทธิ์ หรือดาวน์โหลดไฟล์แล้วอัปโหลดแทน)'});
    }})]));
    imp.appendChild(msg);imp.appendChild(prev);
    st.appendChild(imp);
    st.appendChild(h('p',{class:'hint',text:'แหล่งตัวอย่างที่ต้องมี API/Partner feed หรือข้อตกลงอนุญาตก่อนจึงจะเชื่อมได้: DDproperty, LivingInsider, Kaidee, FazWaz ยังไม่ได้เชื่อมต่อ และ Kloze ไม่ดึงข้อมูลจากเว็บเหล่านี้โดยการสแกนหน้าเว็บ'}));
    box.appendChild(st);
    // filters
    var q=inp('search','จังหวัด / เขต / ทำเล / ชื่อโครงการ',D.q),pmin=inp('text','ราคาต่ำสุด',D.pmin),pmax=inp('text','ราคาสูงสุด',D.pmax),
      pt=sel([['','ทุกประเภท']].concat(PT.map(function(t){return [t,t]})),D.type),dl=sel([['','ขาย/เช่า'],['sale','ขาย'],['rent','เช่า']],D.deal),
      bed=inp('number','ห้องนอนอย่างน้อย',D.bed),bath=inp('number','ห้องน้ำอย่างน้อย',D.bath),
      src=sel([['','ทุกแหล่ง']].concat(Object.keys(srcs).map(function(s){return [s,s]})),D.src);
    var info=h('p',{class:'hint',role:'status'}),ul=h('ul',{class:'plist'});
    function list(){
      D.q=q.value;D.pmin=pmin.value;D.pmax=pmax.value;D.type=pt.value;D.deal=dl.value;D.bed=bed.value;D.bath=bath.value;D.src=src.value;
      var n=norm(D.q),a=num(D.pmin),b=num(D.pmax),rows=feed.filter(function(r){
        if(D.type&&r.ptype!==D.type)return false;if(D.deal&&r.deal!==D.deal)return false;if(D.src&&r.source!==D.src)return false;
        var p=num(r.price);if(a>0&&!(p>=a))return false;if(b>0&&!(p<=b))return false;
        if(num(D.bed)>0&&!(num(r.bed)>=num(D.bed)))return false;if(num(D.bath)>0&&!(num(r.bath)>=num(D.bath)))return false;
        if(n&&norm([r.name,r.prov,r.dist,r.area,r.high].join(' ')).indexOf(n)<0)return false;return true;
      });
      rows.sort(function(x,y){return (Date.parse(y.posted)||y.importedAt||0)-(Date.parse(x.posted)||x.importedAt||0)});
      info.textContent=feed.length?'แสดง '+rows.length+' จาก '+feed.length+' รายการในฟีดที่นำเข้า':'ยังไม่มีรายการในฟีด';
      clear(ul);
      rows.slice(0,100).forEach(function(r){
        var u=safeUrl(r.sourceUrl||r.url),btns=h('div',{class:'btns'},[u?h('a',{class:'btn',href:u,target:'_blank',rel:'noopener noreferrer',text:'เปิดประกาศต้นฉบับ'}):null,
          h('button',{type:'button',class:'btn',text:'บันทึกเข้าคลัง',onclick:function(){feedToInventory(r)}}),
          h('button',{type:'button',class:'btn solid',text:'ส่งไปทำโบรชัวร์',onclick:function(){feedToInventory(r).then(function(rec){K.openInStudio(rec)})}})]);
        ul.appendChild(h('li',{class:'pcard'},[h('div',{class:'th',text:r.ptype||'ทรัพย์'}),h('div',{class:'pmain'},[h('b',{text:r.name}),h('div',{class:'meta',text:metaLine(r)}),locText(r)?h('div',{class:'meta',text:'ทำเล: '+locText(r)}):null,
          h('div',{class:'chips'},[h('span',{class:'chip',text:'แหล่ง: '+r.source}),haveInv[dupKey(r)]?h('span',{class:'chip ok',text:'อยู่ในคลังของคุณแล้ว'}):null,r.posted?h('span',{class:'chip',text:'ลงประกาศ '+(isFinite(Date.parse(r.posted))?dateStr(Date.parse(r.posted)):r.posted)}):h('span',{class:'chip',text:'นำเข้า '+dateStr(r.importedAt)})])]),btns]));
      });
      if(rows.length>100)ul.appendChild(h('li',{class:'empty',text:'แสดง 100 รายการแรก ใช้ตัวกรองเพื่อจำกัดผล'}));
    }
    [q,pmin,pmax,bed,bath].forEach(function(e){e.oninput=list});[pt,dl,src].forEach(function(e){e.onchange=list});
    box.appendChild(h('div',{class:'filters'},[field('ค้นหา',q,true),field('ราคาต่ำสุด',pmin),field('ราคาสูงสุด',pmax),field('ประเภท',pt),field('ขาย/เช่า',dl),field('ห้องนอน',bed),field('ห้องน้ำ',bath),field('แหล่งข้อมูล',src)]));
    box.appendChild(info);box.appendChild(ul);list();
  });
}
RENDER.discover=renderDiscover;

/* ---------- DATA: backup, restore, readiness ---------- */
var LSKEYS=['proagent.contact.v1','proagent.logo.v1','proagent.avatar.v1','proagent.theme.v1','proagent.hook.v1'];
function buildBackup(){
  return Promise.all([K.allListings(),xAll('customers'),xAll('feed')]).then(function(a){
    var ls={};LSKEYS.forEach(function(k){try{var v=localStorage.getItem(k);if(v!=null)ls[k]=v}catch(e){}});
    return {app:'kloze',schema_version:SCHEMA,exportedAt:new Date().toISOString(),listings:a[0],customers:a[1],feed:a[2],settings:ls};
  });
}
function renderData(note){
  var root=clear($('v-data')),box=h('div',{class:'vwrap'});root.appendChild(box);
  box.appendChild(h('h2',{text:'ข้อมูล & สำรอง'}));
  var counts=h('p',{class:'hint',role:'status',text:'กำลังนับข้อมูล…'}),msg=h('p',{class:'hint',role:'status',text:note||''});
  buildBackup().then(function(b){counts.textContent='ในเครื่องนี้: ทรัพย์ '+b.listings.length+' · ลูกค้า '+b.customers.length+' · ฟีด Discover '+b.feed.length+' รายการ · รูปแบบข้อมูล v'+SCHEMA});
  var fi=h('input',{class:'in',type:'file',accept:'.json,application/json'});
  box.appendChild(h('div',{class:'card'},[h('h3',{text:'สำรองข้อมูล'}),counts,
    h('p',{class:'hint',text:'ข้อมูลทั้งหมดอยู่ในเบราว์เซอร์เครื่องนี้ ถ้าล้างข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่องจะหาย ควรดาวน์โหลดไฟล์สำรองเก็บไว้เป็นประจำ ไฟล์สำรองมีรูปและข้อมูลเจ้าของ เก็บให้ปลอดภัย'}),
    h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'ดาวน์โหลดไฟล์สำรอง (.json)',onclick:function(){K.flushNow().then(buildBackup).then(function(b){download('kloze-backup-'+stampName()+'.json',JSON.stringify(b));msg.textContent='ดาวน์โหลดไฟล์สำรองแล้ว'})}})])]));
  box.appendChild(h('div',{class:'card'},[h('h3',{text:'กู้คืน / ย้ายข้อมูลจากไฟล์สำรอง'}),
    h('p',{class:'hint',text:'การกู้คืนเป็นการรวมข้อมูล ไม่ลบอะไรที่มีอยู่ ถ้า id ซ้ำจะเก็บฉบับที่แก้ไขใหม่กว่า ก่อนรวมระบบจะดาวน์โหลดไฟล์สำรองของสถานะปัจจุบันให้ก่อนอัตโนมัติ เพื่อย้อนกลับได้ (rollback)'}),
    field('ไฟล์สำรอง Kloze',fi,true),
    h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'ตรวจและกู้คืน',onclick:function(){
      var f=fi.files&&fi.files[0];if(!f){msg.textContent='ยังไม่ได้เลือกไฟล์';return}
      readAs(f,'readAsText').then(function(t){
        var j;try{j=JSON.parse(t)}catch(e){throw new Error('ไฟล์ไม่ใช่ JSON')}
        if(!j||j.app!=='kloze'||!Array.isArray(j.listings))throw new Error('ไม่ใช่ไฟล์สำรองของ Kloze');
        if((j.schema_version||0)>SCHEMA)throw new Error('ไฟล์นี้สร้างจาก Kloze เวอร์ชันใหม่กว่า (v'+j.schema_version+') ยังกู้คืนไม่ได้');
        return K.flushNow().then(buildBackup).then(function(cur){
          download('kloze-before-restore-'+stampName()+'.json',JSON.stringify(cur));
          var have={};cur.listings.forEach(function(r){have[r.id]=r});
          var addL=j.listings.filter(function(r){return r&&r.id&&r.name!=null&&(!have[r.id]||(r.updatedAt||0)>(have[r.id].updatedAt||0))});
          var hc={};cur.customers.forEach(function(r){hc[r.id]=r});var addC=(j.customers||[]).filter(function(r){return r&&r.id&&(!hc[r.id]||(r.updatedAt||0)>(hc[r.id].updatedAt||0))});
          var hf={};cur.feed.forEach(function(r){hf[r.id]=r});var addF=(j.feed||[]).filter(function(r){return r&&r.id&&!hf[r.id]});
          var restoredSet=0;Object.keys(j.settings||{}).forEach(function(k){if(LSKEYS.indexOf(k)>=0&&localStorage.getItem(k)==null){try{localStorage.setItem(k,j.settings[k]);restoredSet++}catch(e){}}});
          return K.putMany(addL).then(function(){return xPutMany('customers',addC)}).then(function(){return xPutMany('feed',addF)}).then(function(){
            K.refreshCount();msg.textContent='กู้คืนแล้ว: ทรัพย์ '+addL.length+' (ข้าม '+(j.listings.length-addL.length)+' ที่มีอยู่แล้ว/เก่ากว่า) · ลูกค้า '+addC.length+' · ฟีด '+addF.length+(restoredSet?' · การตั้งค่า '+restoredSet:'')+' · ไฟล์สำรองก่อนกู้คืนถูกดาวน์โหลดแล้ว';renderData(msg.textContent);
          });
        });
      }).catch(function(e){msg.textContent='กู้คืนไม่ได้: '+(e&&e.message||'ไฟล์เสีย')});
    }})]),msg]));
  var R=[['สมัครสมาชิก / เข้าสู่ระบบ','ยังไม่เชื่อมต่อ','ต้องมีโปรเจกต์ Auth (เช่น Supabase) และคีย์'],['ฐานข้อมูลคลาวด์ + ซิงก์ข้ามเครื่อง','ยังไม่เชื่อมต่อ','ต้องมีฐานข้อมูลคลาวด์ที่แยกข้อมูลตามบัญชี (Row Level Security)'],
    ['ชำระเงิน / แพ็กเกจสมาชิก','ยังไม่เชื่อมต่อ','ต้องเลือกผู้ให้บริการ (เช่น PromptPay/Omise/Stripe) และคีย์'],['หน้าขายสาธารณะ + ลิงก์ + QR + ยกเลิกเผยแพร่','ยังไม่เชื่อมต่อ','ต้องมี backend สำหรับเก็บและเผยแพร่หน้า (เซิร์ฟเวอร์เลส + ฐานข้อมูล)'],
    ['นำเข้าจากลิงก์ประกาศอัตโนมัติ','ยังไม่เชื่อมต่อ','ต้องมี backend และสิทธิ์ใช้ข้อมูลจากเว็บต้นทาง'],['แหล่งข้อมูล Discover ภายนอก','ยังไม่เชื่อมต่อ','ต้องมี API/Partner feed ที่ได้รับอนุญาต']];
  box.appendChild(h('div',{class:'card'},[h('h3',{text:'สถานะความพร้อมเชิงพาณิชย์'}),h('p',{class:'hint',text:'ส่วนที่ต้องใช้เซิร์ฟเวอร์หรือบัญชีภายนอก ยังไม่ถูกจำลองในแอป นี่คือสถานะจริง'}),
    h('ul',{class:'ready'},R.map(function(x){return h('li',{},[h('b',{text:x[0]}),h('span',{class:'chip warn',text:x[1]}),h('span',{class:'meta',text:'ขาดอะไร: '+x[2]})])}))]));
}
RENDER.data=renderData;

/* ---------- boot ---------- */
var hv=(location.hash||'').replace('#','');
if(hv&&RENDER[hv]&&FLAGS[hv])showView(hv);else showView('studio');
window.addEventListener('hashchange',function(){var v=(location.hash||'').replace('#','')||'studio';if(v==='studio'||(RENDER[v]&&FLAGS[v]))K.flushNow().then(function(){showView(v)})});
window.KlozeV2={pdfText:pdfText,showView:showView,parseCSV:parseCSV,rowsFromTable:rowsFromTable,matchOne:matchOne,dupKey:dupKey,recFromParsed:recFromParsed};
})();
