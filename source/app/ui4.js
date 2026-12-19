/* ======================================================================
   V4 · selection basket, comparison, customer proposal, Brand Kit, agent profile, commission
   Everything here reads the existing inventory / customers; nothing asks the user to retype a property.
   ====================================================================== */
var BASKET_KEY='kloze.basket',BRAND_KEY='kloze.brand.v1',PROP_KEY='kloze.proposals.v1';
function lsGet(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function todayStr(add){var d=new Date();d.setDate(d.getDate()+(add||0));var p=function(n){return String(n).padStart(2,'0')};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function isHex(c){return /^#[0-9a-fA-F]{6}$/.test(c||'')}
function mixHex(hex,w){ // blend toward white, w = share of the colour kept (0..1)
  var n=parseInt(hex.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255,f=function(c){return Math.round(c*w+255*(1-w))};
  return '#'+[f(r),f(g),f(b)].map(function(c){return c.toString(16).padStart(2,'0')}).join('');
}
function inkOn(hex){var n=parseInt(hex.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255,f=function(c){c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)};var L=.2126*f(r)+.7152*f(g)+.0722*f(b);return L>.4?'#1f2f35':'#ffffff'}

/* ---------- selection basket (inventory ids, kept on this device) ---------- */
var BASKET=lsGet(BASKET_KEY,[]);if(!Array.isArray(BASKET))BASKET=[];
function inBasket(id){return BASKET.indexOf(id)>=0}
function toggleBasket(id,on){var i=BASKET.indexOf(id);if(on&&i<0)BASKET.push(id);if(!on&&i>=0)BASKET.splice(i,1);lsSet(BASKET_KEY,BASKET);drawTray()}
var trayEl=null;
function drawTray(){
  var show=cur==='props'&&BASKET.length>0&&!drawerEl;
  if(!show){if(trayEl){trayEl.remove();trayEl=null}return}
  var n=BASKET.length;
  var t=h('div',{class:'tray',role:'region','aria-label':'ทรัพย์ที่เลือกไว้'},[
    h('span',{class:'tray-n'},[ico('check',16),' เลือกแล้ว '+n+' รายการ']),
    h('button',{type:'button',class:'btn small',disabled:n<2||n>4,title:'เปรียบเทียบได้ 2–4 รายการ',onclick:function(){withBasket(compareDrawer)}},[ico('compare',16),' เปรียบเทียบ']),
    h('button',{type:'button',class:'btn small solid',onclick:function(){withBasket(function(recs){proposalDrawer({propIds:recs.map(function(r){return r.id})})})}},[ico('proposals',16),' สร้างข้อเสนอ']),
    h('button',{type:'button',class:'textbtn',text:'ล้าง',onclick:function(){BASKET=[];lsSet(BASKET_KEY,BASKET);drawTray();if(cur==='props')RENDER.props()}})]);
  if(trayEl)trayEl.replaceWith(t);else document.body.appendChild(t);trayEl=t;
}
function withBasket(fn){K.allListings().then(function(all){var recs=BASKET.map(function(id){return all.filter(function(r){return r.id===id})[0]}).filter(Boolean);if(recs.length!==BASKET.length){BASKET=recs.map(function(r){return r.id});lsSet(BASKET_KEY,BASKET)}if(!recs.length){K.toast('ไม่พบทรัพย์ที่เลือกไว้ (อาจถูกลบแล้ว)');drawTray();return}fn(recs)})}

/* ---------- comparison: one calculation used by the app and by the customer proposal ---------- */
var AS_DEFAULT={rate:3.5,years:30,down:0};
function sqmOf(r){var s=num(r.size);if(!(s>0))return 0;var u=r.unit||'ตร.ม.';return u==='ตร.ว.'?s*4:u==='ไร่'?s*1600:s}
function monthly(loan,rate,years){var n=Math.round(years*12),i=rate/1200;if(!(loan>0)||!(n>0))return NaN;return i===0?loan/n:loan*i/(1-Math.pow(1+i,-n))}
function cmpData(recs,as){
  as=as||AS_DEFAULT;
  var sameDeal=recs.every(function(r){return r.deal===recs[0].deal});
  var rows=[];
  function row(label,fn,pick,note){ // fn(r) -> {t,sub,miss,na,v}; pick = 'min' | 'max' marks the best value
    var cells=recs.map(fn);
    var crit=note||'';
    if(pick){var vs=cells.filter(function(c){return c.v>0}).map(function(c){return c.v});var lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs);
      /* only mark a value when at least two properties have it and the values differ; the mark states the single criterion, not an overall verdict */
      if(vs.length>1&&lo!==hi){var b=pick==='min'?lo:hi;cells.forEach(function(c){if(c.v===b){c.best=true;c.crit=crit}})}}
    rows.push({label:label,cells:cells,note:note,crit:crit,pick:pick});
  }
  var MISS={t:'ไม่มีข้อมูล',miss:true};
  row('ราคา',function(r){var p=num(r.price);return p>0?{t:priceText(r),v:sameDeal?p:0}:Object.assign({},MISS)},sameDeal?'min':'','ราคาต่ำสุด');
  row('ราคาต่อ ตร.ม.',function(r){var p=num(r.price),q=sqmOf(r);if(!(p>0&&q>0))return Object.assign({},MISS);var v=p/q;return {t:money(v)+' บาท/ตร.ม.'+(r.deal==='rent'?'/เดือน':''),sub:(r.unit&&r.unit!=='ตร.ม.')?'แปลงจาก '+r.size+' '+r.unit:'',v:sameDeal?v:0}},sameDeal?'min':'','ต่อ ตร.ม. ต่ำสุด');
  row('ทำเล',function(r){var l=locText(r);return l?{t:l}:Object.assign({},MISS)});
  row('ขนาด',function(r){var s=sizeText(r);return s?{t:s}:Object.assign({},MISS)});
  row('ห้องนอน',function(r){return num(r.bed)>0?{t:String(r.bed)}:Object.assign({},MISS)});
  row('ห้องน้ำ',function(r){return num(r.bath)>0?{t:String(r.bath)}:Object.assign({},MISS)});
  row('ผ่อนต่อเดือน (ประมาณ)',function(r){
    if(r.deal==='rent')return {t:'–',sub:'ใช้กับทรัพย์ขายเท่านั้น',na:true};
    var p=num(r.price);if(!(p>0))return Object.assign({},MISS);
    var m=monthly(p*(1-as.down/100),as.rate,as.years);return isFinite(m)?{t:money(m)+' บาท',v:m}:Object.assign({},MISS);
  },'min','ค่างวดต่ำสุด');
  row('ผลตอบแทนค่าเช่า (Gross Yield)',function(r){
    if(r.deal==='rent')return {t:'–',sub:'ใช้กับทรัพย์ขายเท่านั้น',na:true};
    var p=num(r.price),rent=num(r.rent);if(!(rent>0))return {t:'ไม่มีข้อมูลค่าเช่า',miss:true};if(!(p>0))return Object.assign({},MISS);
    var y=rent*12/p*100;return {t:y.toFixed(2)+'% ต่อปี',sub:'ค่าเช่าคาดการณ์ '+money(rent)+'/เดือน',v:y};
  },'max','ผลตอบแทนสูงสุด');
  var notes=[];
  notes.push('ป้ายสีเขียวบอกเพียงค่าที่ต่ำสุดหรือสูงสุดของแถวนั้นในทรัพย์ที่เลือก ตามเกณฑ์ที่ระบุบนป้าย ไม่ได้สรุปว่าทรัพย์ใดดีที่สุดโดยรวม และไม่นับค่าที่ยังไม่ได้กรอก');
  if(!sameDeal)notes.push('มีทั้งทรัพย์ขายและเช่า จึงไม่ไฮไลต์ราคาและราคาต่อ ตร.ม. เพราะเทียบกันตรง ๆ ไม่ได้');
  if(recs.some(function(r){return r.deal!=='rent'}))notes.push('ค่างวดประมาณจากราคาขาย ดอกเบี้ย '+as.rate+'% ต่อปีคงที่ ผ่อน '+as.years+' ปี เงินดาวน์ '+as.down+'% ไม่รวมค่าธรรมเนียม ประกัน หรือเงื่อนไขของธนาคาร ไม่ใช่การอนุมัติสินเชื่อ');
  notes.push('ผลตอบแทนคิดจากค่าเช่าที่กรอกไว้ในทรัพย์ × 12 ÷ ราคา ก่อนหักค่าใช้จ่ายและภาษี ไม่ใช่ผลตอบแทนที่รับประกัน');
  if(recs.some(function(r){return r.unit&&r.unit!=='ตร.ม.'}))notes.push('ราคาต่อ ตร.ม. แปลง 1 ตร.ว. = 4 ตร.ม. และ 1 ไร่ = 1,600 ตร.ม.');
  var types={};recs.forEach(function(r){if(r.ptype)types[r.ptype]=1});
  if(Object.keys(types).length>1)notes.push('ทรัพย์ที่เลือกเป็นคนละประเภท (เช่น คอนโดกับที่ดิน) ราคาต่อ ตร.ม. จึงเทียบกันตรง ๆ ได้ไม่เต็มที่ ควรดูควบคู่กับทำเลและสภาพทรัพย์');
  notes.push('"ไม่มีข้อมูล" คือยังไม่ได้กรอกในทรัพย์นั้น ไม่ได้แปลว่าเป็นศูนย์');
  return {rows:rows,notes:notes,as:as};
}
function cmpTable(recs,data){
  var t=h('table',{class:'cmp'});t.style.minWidth=(120+170*recs.length)+'px';
  var hr=h('tr',{},[h('th',{scope:'col',text:''})]);
  recs.forEach(function(r){hr.appendChild(h('th',{scope:'col'},[h('div',{class:'cmp-th'},[(r.photos&&r.photos[0])?pic(r.photos[0],r.name,'cmp-img',r.ptype||''):h('span',{class:'cmp-img'},[phArt(r.ptype||'',r.name)]),h('b',{text:r.name||'(ไม่มีชื่อ)'}),h('span',{class:'dtag '+(r.deal==='rent'?'rent':'sale'),text:(r.deal==='rent'?'เช่า':'ขาย')+(r.ptype?' · '+r.ptype:'')})])]))});
  t.appendChild(h('thead',{},[hr]));
  var tb=h('tbody');
  data.rows.forEach(function(rw){
    var tr=h('tr',{},[h('th',{scope:'row',text:rw.label})]);
    rw.cells.forEach(function(c){tr.appendChild(h('td',{class:(c.best?'best ':'')+(c.miss?'miss':c.na?'na':'')},[h('span',{text:c.t}),c.best?h('em',{class:'bestchip',title:'ค่าที่'+((c.crit||'').indexOf('สูงสุด')>=0?'สูงสุด':'ต่ำสุด')+'ของแถวนี้ในทรัพย์ที่เลือก เป็นเกณฑ์เดียว ไม่ใช่คำแนะนำโดยรวม'},[ico('check',12),c.crit||'ค่าต่ำสุด']):null,c.sub?h('small',{text:c.sub}):null]))});
    tb.appendChild(tr);
  });
  t.appendChild(tb);return t;
}
function asControls(as,onchange){
  var rate=inp('text','',String(as.rate)),yrs=inp('text','',String(as.years)),dn=inp('text','',String(as.down));
  function ch(){var r=parseFloat(rate.value),y=parseFloat(yrs.value),d=parseFloat(dn.value);as.rate=isFinite(r)&&r>=0&&r<=30?r:AS_DEFAULT.rate;as.years=isFinite(y)&&y>0&&y<=40?y:AS_DEFAULT.years;as.down=isFinite(d)&&d>=0&&d<100?d:AS_DEFAULT.down;onchange()}
  [rate,yrs,dn].forEach(function(i){i.inputMode='decimal';i.addEventListener('change',ch)});
  return h('div',{class:'grid2 as'},[field('ดอกเบี้ย %/ปี',rate),field('ผ่อน (ปี)',yrs),field('เงินดาวน์ %',dn)]);
}
function compareDrawer(recs){
  var as=Object.assign({},AS_DEFAULT),wrap=h('div'),c=h('div',{class:'dcontent'});
  function draw(){clear(wrap);var d=cmpData(recs,as);wrap.appendChild(h('div',{class:'cmp-wrap'},[cmpTable(recs,d)]));wrap.appendChild(h('ul',{class:'notes'},d.notes.map(function(n){return h('li',{text:n})})))}
  c.appendChild(h('div',{class:'cmp-as card'},[h('div',{class:'dsec-h'},[h('span',{class:'dsec-i'},[ico('calc',18)]),h('div',{},[h('h4',{text:'สมมติฐานค่างวด'}),h('p',{class:'hint',text:'ปรับแล้วตารางคำนวณใหม่ทันที ข้อมูลที่ยังไม่มีจะแสดงว่า "ไม่มีข้อมูล" ไม่เดาให้'})])]),asControls(as,draw)]));c.appendChild(wrap);
  c.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',onclick:function(){closeDrawer();proposalDrawer({propIds:recs.map(function(r){return r.id})})}},[ico('proposals',16),' สร้างข้อเสนอจากทรัพย์เหล่านี้'])]));
  draw();var d=openDrawer('เปรียบเทียบทรัพย์ '+recs.length+' รายการ',c,'props');d.classList.add('wide');
}

/* ---------- reverse matching: which customers fit this property ---------- */
function customersForProperty(r){
  xAll('customers').then(function(Cu){
    var ms=Cu.map(function(c){return {c:c,m:matchOne(c,r,'inv')}}).filter(function(x){return x.m}).sort(function(a,b){return b.m.score-a.m.score});
    var c=h('div',{class:'dcontent'},[h('div',{class:'dsum'},[h('div',{class:'gprice',text:priceText(r)}),h('b',{class:'gname',text:r.name}),h('div',{class:'meta',text:metaLine(r)})])]);
    if(!Cu.length)c.appendChild(emptyState('customers','ยังไม่มีลูกค้า','เพิ่มลูกค้าและความต้องการก่อน แล้วระบบจะบอกว่าใครเหมาะกับทรัพย์นี้',[h('button',{type:'button',class:'btn solid',text:'เพิ่มลูกค้า',onclick:function(){closeDrawer();OPEN_CUSTOMER='new';showView('customers')}})]));
    else if(!ms.length)c.appendChild(emptyState('customers','ยังไม่มีลูกค้าที่ตรงกับทรัพย์นี้','ตรวจจากงบ ประเภท ทำเล และห้องนอน/ห้องน้ำ ของลูกค้า '+Cu.length+' คน'));
    else{
      c.appendChild(h('p',{class:'hint',text:'ลูกค้า '+ms.length+' คนที่เงื่อนไขตรงกับทรัพย์นี้ เรียงตามความตรง'}));
      var ul=h('ul',{class:'mlist'});
      ms.forEach(function(x){ul.appendChild(h('li',{class:'cm-li'},[avatar(x.c),h('div',{class:'pvf'},[h('b',{text:x.c.name}),h('div',{class:'meta',text:needText(x.c)||'ยังไม่ได้ระบุความต้องการ'}),
        h('div',{class:'chips'},x.m.why.map(function(w){return h('span',{class:'chip ok',text:w})}).concat(x.m.soft.map(function(w){return h('span',{class:'chip warn',text:w})}))),
        h('div',{class:'btns'},[h('button',{type:'button',class:'btn solid',text:'เสนอทรัพย์นี้',onclick:function(){closeDrawer();proposalDrawer({custId:x.c.id,propIds:[r.id]})}}),h('button',{type:'button',class:'btn',text:'ดูลูกค้า',onclick:function(){closeDrawer();OPEN_CUSTOMER=x.c.id;showView('customers')}})])])]))});
      c.appendChild(ul);
    }
    openDrawer('ลูกค้าที่เหมาะกับทรัพย์นี้',c,'customers');
  });
}

/* ---------- brand kit ---------- */
var BRAND_DEFAULT={color:'#2F7F7A',wm:'',wmOn:false,bio:'',pub:[],showPhone:true,showLine:true,tmpl:''};
function brand(){var b=lsGet(BRAND_KEY,{}),r=Object.assign({},BRAND_DEFAULT,b&&typeof b==='object'?b:{});if(!Array.isArray(r.pub))r.pub=[];return r}
function saveBrand(b){lsSet(BRAND_KEY,b)}
// brochure watermark: Studio calls this on every finished brochure image
window.KlozeBrand={wm:function(ctx,W,H){
  var b=brand();if(!b.wmOn||!String(b.wm||'').trim())return;
  ctx.save();ctx.globalAlpha=.09;ctx.fillStyle='#1f2f35';ctx.font='600 46px "IBM Plex Sans Thai",Inter,sans-serif';ctx.textAlign='center';ctx.rotate(-.32);
  var t=String(b.wm).slice(0,40);for(var y=-200;y<H+600;y+=330)for(var x=-300;x<W+700;x+=Math.max(520,ctx.measureText(t).width+200))ctx.fillText(t,x,y);
  ctx.restore();
}};
function lineLink(id){
  id=String(id||'').trim().replace(/\s+/g,'');if(!id)return '';
  if(/^https?:\/\//i.test(id))return /^https:\/\/(line\.me|lin\.ee)\//i.test(id)?id:'';
  if(id.charAt(0)==='@')return 'https://line.me/R/ti/p/%40'+encodeURIComponent(id.slice(1));
  return 'https://line.me/ti/p/~'+encodeURIComponent(id.replace(/^~/,''));
}
function telLink(p){var d=String(p||'').replace(/[^0-9+]/g,'');return d.length>=6?'tel:'+d:''}
function qrSvg(url){
  if(!url||typeof window.qrcode!=='function')return '';
  try{var q=window.qrcode(0,'M');q.addData(url);q.make();var n=q.getModuleCount(),d='';
    for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+(c+2)+' '+(r+2)+'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'" fill="#1f2f35"/></svg>';
  }catch(e){return ''}
}
/* shrink a stored photo (data URL) for the shared file; remote https images are linked as they are */
function smallImg(src,max,wm){
  return new Promise(function(res){
    if(!src)return res('');
    if(/^https:\/\//i.test(src)&&!/^data:/.test(src))return res(safeUrl(src));
    if(!/^data:image\/(jpeg|png|webp);base64,/i.test(src))return res('');
    var im=new Image();
    im.onload=function(){try{
      var s=Math.min(1,max/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);
      var c=cv.getContext('2d');c.drawImage(im,0,0,cv.width,cv.height);
      if(wm){c.globalAlpha=.55;c.fillStyle='#fff';c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=6;c.font='600 '+Math.max(14,Math.round(cv.width/34))+'px "IBM Plex Sans Thai",Inter,sans-serif';c.textAlign='right';c.fillText(String(wm).slice(0,40),cv.width-14,cv.height-14)}
      res(cv.toDataURL('image/jpeg',.72));
    }catch(e){res('')}};
    im.onerror=function(){res('')};im.src=src;
  });
}

/* ---------- the customer proposal / agent profile: ONE self-contained HTML file, no scripts ---------- */
// Only fields meant for customers go in: never owner name/phone, private notes, price history or the data source.
function proposalHtml(o){
  var b=o.brand,col=isHex(b.color)?b.color:BRAND_DEFAULT.color,t1=mixHex(col,.14),t2=mixHex(col,.28),on=inkOn(col),ct=o.contact||{};
  var tel=telLink(ct.p),line=lineLink(ct.l),qr=o.showQR?qrSvg(line||tel):'';
  var isProfile=o.mode==='profile';
  var css='*{box-sizing:border-box}body{margin:0;font-family:"IBM Plex Sans Thai","Plus Jakarta Sans",system-ui,sans-serif;color:#405C66;background:#F8FCFD;line-height:1.65}'
   +'.w{max-width:860px;margin:0 auto;padding:0 18px 40px}header.hd{background:linear-gradient(135deg,'+t1+','+t2+');padding:28px 0 24px;margin-bottom:22px}'
   +'.ag{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.ag img{width:60px;height:60px;border-radius:50%;object-fit:cover;background:#fff}.ag .lg{height:44px;width:auto;max-width:140px;border-radius:0;background:none;object-fit:contain}'
   +'.ag b{display:block;font-size:17px}.ag span{font-size:13px;color:#5C7681}h1{font-size:26px;line-height:1.35;margin:16px 0 4px;color:#27414a}.sub{color:#5C7681;margin:0;font-size:14px}'
   +'.intro{background:#fff;border-radius:18px;padding:16px 18px;margin:0 0 18px;white-space:pre-line;box-shadow:0 8px 24px -16px rgba(64,92,102,.35)}'
   +'.card{background:#fff;border-radius:20px;overflow:hidden;margin:0 0 18px;box-shadow:0 10px 30px -18px rgba(64,92,102,.4)}.card .hero{display:block;width:100%;aspect-ratio:16/10;max-height:440px;object-fit:cover;background:'+t1+'}'
   +'.th{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px 4px 0}.th img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px}'
   +'.bd{padding:14px 18px 18px}.bd h2{font-size:19px;margin:0 0 2px}.pr{font-size:24px;font-weight:800;color:'+col+'}.sp{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.sp i{font-style:normal;font-size:13px;background:'+t1+';border-radius:999px;padding:2px 12px}'
   +'.loc{font-size:14px;color:#5C7681;margin:0}.hl{margin:8px 0 0;padding-left:18px;font-size:14px}'
   +'h3{font-size:18px;margin:26px 0 10px}.tw{overflow-x:auto;border-radius:16px;background:#fff;box-shadow:0 10px 30px -18px rgba(64,92,102,.4)}'
   +'table{border-collapse:collapse;width:100%;min-width:520px;font-size:14px}th,td{padding:10px 12px;text-align:left;vertical-align:top;border-bottom:1px solid #E1EEF0}thead th{background:'+t1+'}tbody th{font-weight:600;color:#5C7681;white-space:nowrap;background:#fbfefe}'
   +'td.best{background:#EDF8F3;font-weight:700}td.best em{font-style:normal;font-size:11px;color:#1F6B63}td.miss,td.na{color:#7a8f98}td small{display:block;color:#5C7681;font-weight:400}'
   +'.notes{font-size:12.5px;color:#5C7681;margin:10px 0 0;padding-left:18px}'
   +'.ct{display:flex;gap:16px;align-items:center;flex-wrap:wrap;background:#fff;border-radius:20px;padding:18px;margin-top:22px;box-shadow:0 10px 30px -18px rgba(64,92,102,.4)}.ct .bt{display:flex;flex-direction:column;gap:10px;flex:1;min-width:200px}'
   +'a.btn{display:inline-block;text-align:center;text-decoration:none;font-weight:700;border-radius:14px;padding:12px 18px;background:'+col+';color:'+on+'}a.btn.l{background:#06C755;color:#fff}.qr{width:128px;text-align:center;font-size:12px}.qr svg{width:128px;height:128px;border-radius:12px}'
   +'footer{font-size:12px;color:#5C7681;margin-top:22px}@media print{body{background:#fff}.card,.tw,.ct{box-shadow:none;border:1px solid #E1EEF0;break-inside:avoid}a.btn{border:1px solid #999;color:#000;background:#fff}}';
  var P=[];
  P.push('<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+esc(o.title)+'</title>'
   +'<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;600;700&display=swap" rel="stylesheet"><style>'+css+'</style></head><body>');
  P.push('<header class="hd"><div class="w" style="padding-bottom:0"><div class="ag">'+(o.logo?'<img class="lg" alt="" src="'+esc(o.logo)+'">':'')+(isProfile&&o.avatar?'<img alt="" src="'+esc(o.avatar)+'">':'')
   +'<div><b>'+esc(ct.n||'ตัวแทนอสังหาริมทรัพย์')+'</b><span>'+esc(ct.c||'')+'</span></div></div><h1>'+esc(o.title)+'</h1>'+(o.customer&&!isProfile?'<p class="sub">จัดทำสำหรับ '+esc(o.customer)+' · '+esc(new Date().toLocaleDateString('th-TH',{day:'numeric',month:'long',year:'numeric'}))+'</p>':'')+'</div></header><div class="w">');
  if(o.intro&&String(o.intro).trim())P.push('<div class="intro">'+esc(o.intro)+'</div>');
  o.items.forEach(function(it){
    var r=it.r,sp=[sizeText(r),r.bed?r.bed+' ห้องนอน':'',r.bath?r.bath+' ห้องน้ำ':'',r.floor?'ชั้น '+r.floor:''].filter(Boolean);
    var hl=String(r.high||'').split(/\n+/).map(function(s){return s.replace(/^[\s•\-–*]+/,'').trim()}).filter(Boolean).slice(0,6);
    P.push('<section class="card">'+(it.imgs[0]?'<img class="hero" alt="'+esc(r.name)+'" src="'+esc(it.imgs[0])+'">':'')
      +((!isProfile&&it.imgs.length>1)?'<div class="th">'+it.imgs.slice(1,4).map(function(u){return '<img alt="" src="'+esc(u)+'">'}).join('')+'</div>':'')
      +'<div class="bd"><h2>'+esc(r.name)+'</h2><div class="pr">'+esc(priceText(r))+'</div><div class="sp"><i>'+esc((r.deal==='rent'?'ให้เช่า':'ขาย')+(r.ptype||''))+'</i>'+sp.map(function(s){return '<i>'+esc(s)+'</i>'}).join('')+'</div>'
      +(locText(r)?'<p class="loc">'+esc(locText(r))+'</p>':'')+(hl.length?'<ul class="hl">'+hl.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ul>':'')+'</div></section>');
  });
  if(o.compare&&o.items.length>1){
    var d=o.compare;
    P.push('<h3>เปรียบเทียบทรัพย์</h3><div class="tw"><table><thead><tr><th></th>'+o.items.map(function(it){return '<th>'+esc(it.r.name)+'</th>'}).join('')+'</tr></thead><tbody>'
      +d.rows.filter(function(rw){return rw.label!=='ผ่อนต่อเดือน (ประมาณ)'||o.showPay}).filter(function(rw){return rw.label.indexOf('Yield')<0||o.showYield}).map(function(rw){
        return '<tr><th>'+esc(rw.label)+'</th>'+rw.cells.map(function(c){return '<td class="'+(c.best?'best ':'')+(c.miss?'miss':c.na?'na':'')+'">'+esc(c.t)+(c.best?' <em>'+esc(c.crit||'ค่าต่ำสุด')+'</em>':'')+(c.sub?'<small>'+esc(c.sub)+'</small>':'')+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'
      +'<ul class="notes">'+d.notes.filter(function(n){return (o.showPay||n.indexOf('ค่างวด')<0)&&(o.showYield||n.indexOf('ผลตอบแทน')<0)}).map(function(n){return '<li>'+esc(n)+'</li>'}).join('')+'</ul>');
  }
  if(isProfile&&o.bio&&String(o.bio).trim())P.splice(2,0,'<div class="intro">'+esc(o.bio)+'</div>');
  var btns=[];
  if(tel)btns.push('<a class="btn" href="'+esc(tel)+'">โทร '+esc(ct.p)+'</a>');
  if(line)btns.push('<a class="btn l" href="'+esc(line)+'">ทักแชท LINE</a>');
  if(btns.length||qr)P.push('<div class="ct"><div class="bt"><b>สนใจนัดชมทรัพย์ ติดต่อ '+esc(ct.n||'ตัวแทน')+'</b>'+btns.join('')+'</div>'+(qr?'<div class="qr">'+qr+'<div>สแกนเพื่อติดต่อ</div></div>':'')+'</div>');
  P.push('<footer>จัดทำเมื่อ '+esc(new Date().toLocaleDateString('th-TH',{day:'numeric',month:'long',year:'numeric'}))+' · ราคาและรายละเอียดอาจเปลี่ยนแปลง โปรดยืนยันกับตัวแทนก่อนตัดสินใจ · ตัวเลขค่างวดและผลตอบแทน (ถ้ามี) เป็นการประมาณ ไม่ใช่การรับประกัน · สร้างด้วย Kloze</footer></div></body></html>');
  return P.join('');
}
function buildDoc(o){ // gathers records -> shrunk images -> html
  var b=brand(),ct=contact(),as=o.as||AS_DEFAULT,wm=b.wmOn?b.wm:'';
  var logo=K.logoUrl?K.logoUrl():'',avatar=K.avatarUrl?K.avatarUrl():'';
  return Promise.all(o.recs.map(function(r){
    var srcs=(r.photos||[]).slice(0,o.mode==='profile'?1:4);
    return Promise.all(srcs.map(function(s){return smallImg(s,o.mode==='profile'?640:900,wm)})).then(function(im){return {r:r,imgs:im.filter(Boolean)}});
  })).then(function(items){
    return Promise.all([logo?smallImg(logo,300,''):'',avatar?smallImg(avatar,240,''):'']).then(function(x){
      var showP=o.showPay!==false,showY=o.showYield!==false;
      var cd=(o.mode!=='profile'&&o.showCompare&&items.length>1)?cmpData(o.recs,as):null;
      var contactOut=Object.assign({},ct);if(o.mode==='profile'){if(!b.showPhone)contactOut.p='';if(!b.showLine)contactOut.l=''}if(o.hideContact){contactOut.p='';contactOut.l=''}
      return proposalHtml({mode:o.mode,title:o.title,intro:o.intro,bio:b.bio,customer:o.customer,items:items,compare:cd,showPay:showP,showYield:showY,showQR:o.showQR&&!o.hideContact,brand:b,contact:contactOut,logo:x[0]&&/^data:/.test(x[0])?x[0]:(x[0]||''),avatar:x[1]});
    });
  });
}
function printHtml(html){
  var f=h('iframe',{class:'printf','aria-hidden':'true',tabindex:'-1'});document.body.appendChild(f);
  f.onload=function(){try{f.contentWindow.focus();f.contentWindow.print()}catch(e){K.toast('พิมพ์ไม่ได้ ลองดาวน์โหลดไฟล์แล้วเปิดพิมพ์จากไฟล์')}setTimeout(function(){f.remove()},60000)};
  f.srcdoc=html;
}

/* ---------- proposals: local list + builder ---------- */
function proposals(){var a=lsGet(PROP_KEY,[]);return Array.isArray(a)?a:[]}
function saveProposal(p){var a=proposals().filter(function(x){return x.id!==p.id});a.unshift(p);lsSet(PROP_KEY,a.slice(0,100))}
function delProposal(id){lsSet(PROP_KEY,proposals().filter(function(x){return x.id!==id}))}
function markSent(p,sent){
  p.status=sent?'sent':'draft';p.sentAt=sent?Date.now():0;saveProposal(p);
  if(!sent||!p.custId)return Promise.resolve(null);
  return xAll('customers').then(function(Cu){
    var c=Cu.filter(function(x){return x.id===p.custId})[0];if(!c)return null;
    var fol=(c.follow&&c.follow>=todayStr())?c.follow:todayStr(3);
    var upd=Object.assign({},c,{follow:fol,updatedAt:Date.now()});if(!c.stage||c.stage==='new')upd.stage='contact';
    return xPutMany('customers',[upd]).then(function(){return fol});
  });
}
function proposalDrawer(pre){
  pre=pre||{};
  Promise.all([K.allListings(),xAll('customers')]).then(function(a){
    var L=a[0].filter(function(r){return r.status!=='sold'&&r.status!=='rented'}),Cu=a[1];
    var saved=pre.id?proposals().filter(function(x){return x.id===pre.id})[0]:null;
    var st=Object.assign({id:uid('p'),title:'',custId:'',propIds:[],intro:'',showCompare:true,showPay:true,showYield:true,showQR:true,as:Object.assign({},AS_DEFAULT),status:'draft'},saved||{},pre);
    st.as=Object.assign({},AS_DEFAULT,st.as||{});
    var picked={};st.propIds.forEach(function(id){picked[id]=1});
    var c=h('div',{class:'dcontent'});
    if(!L.length){c.appendChild(emptyState('props','ยังไม่มีทรัพย์ในคลัง','เพิ่มทรัพย์ในสตูดิโอหรือนำเข้าจากไฟล์ก่อน แล้วกลับมาสร้างข้อเสนอ'));openDrawer('สร้างข้อเสนอลูกค้า',c,'props');return}
    var cs=sel([['','ไม่ระบุลูกค้า']].concat(Cu.map(function(x){return [x.id,x.name]})),st.custId||'');
    var title=inp('text','เช่น ข้อเสนอทรัพย์สำหรับคุณสมชาย',st.title),intro=h('textarea',{class:'in',rows:'4',placeholder:'ข้อความถึงลูกค้า'});intro.value=st.intro||'';
    function custName(){var x=Cu.filter(function(k){return k.id===cs.value})[0];return x?x.name:''}
    function defIntro(){var n=custName();return (n?'เรียน '+(/^คุณ/.test(n)?'':'คุณ')+n:'เรียน ท่านลูกค้า')+'\nขอเสนอทรัพย์ที่เลือกมาให้ตรงกับความต้องการ พร้อมรายละเอียดและตารางเปรียบเทียบ สนใจนัดชมทรัพย์ติดต่อได้ตามช่องทางด้านล่างครับ/ค่ะ'}
    if(!intro.value)intro.value=defIntro();
    var introTouched=!!(saved&&saved.intro);intro.addEventListener('input',function(){introTouched=true});
    cs.addEventListener('change',function(){var n=custName();if(!title.value.trim()||/^ข้อเสนอ/.test(title.value))title.value=n?'ข้อเสนอทรัพย์สำหรับ '+(/^คุณ/.test(n)?'':'คุณ')+n:'ข้อเสนอทรัพย์';if(!introTouched)intro.value=defIntro();refresh()});
    if(!title.value)title.value=st.custId?'ข้อเสนอทรัพย์สำหรับ '+custName():'ข้อเสนอทรัพย์';
    var list=h('ul',{class:'mlist pk'});
    L.forEach(function(r){var cb=h('input',{type:'checkbox',checked:!!picked[r.id],'aria-label':'เลือก '+r.name});cb.onchange=function(){if(cb.checked)picked[r.id]=1;else delete picked[r.id];refresh()};
      list.appendChild(h('li',{},[h('label',{class:'chk sel'},[cb]),pic((r.photos&&r.photos[0])||'','','mth'),h('div',{class:'pvf'},[h('b',{text:r.name}),h('div',{class:'meta',text:metaLine(r)})])]))});
    function sw(label,key,hint){var i=h('input',{type:'checkbox',checked:!!st[key]});i.onchange=function(){st[key]=i.checked;refresh()};return h('label',{class:'chk tog'},[i,h('span',{},[label,hint?h('small',{text:hint}):null])])}
    var qrOk=!!(contact().l||contact().p);
    var opts=h('div',{class:'tgl'},[sw('ตารางเปรียบเทียบ','showCompare','เมื่อเลือกตั้งแต่ 2 ทรัพย์'),sw('แสดงค่างวดประมาณ','showPay','ทรัพย์ขาย ใช้สมมติฐานด้านล่าง'),sw('แสดงผลตอบแทนค่าเช่า','showYield','เฉพาะทรัพย์ที่กรอกค่าเช่าไว้'),sw('QR Code ติดต่อ','showQR',qrOk?'ลิงก์ไป LINE หรือเบอร์โทรของคุณ':'ยังไม่มี LINE/เบอร์ ไปตั้งที่ "แบรนด์"')]);
    var as=asControls(st.as,function(){refresh()});
    var msg=h('p',{class:'hint',role:'status'}),prev=h('div',{class:'prevbox'});
    var timer=0;
    function picks(){return L.filter(function(r){return picked[r.id]}).slice(0,6)}
    function opt(){return {mode:'proposal',title:title.value.trim()||'ข้อเสนอทรัพย์',intro:intro.value,customer:custName(),recs:picks(),showCompare:st.showCompare,showPay:st.showPay,showYield:st.showYield,showQR:st.showQR,as:st.as}}
    function refresh(){clearTimeout(timer);timer=setTimeout(function(){
      var o=opt();clear(prev);
      if(!o.recs.length){prev.appendChild(h('p',{class:'hint',text:'เลือกทรัพย์อย่างน้อย 1 รายการเพื่อดูตัวอย่าง'}));return}
      prev.appendChild(h('p',{class:'hint',text:'กำลังสร้างตัวอย่าง…'}));
      buildDoc(o).then(function(html){clear(prev);prev.appendChild(h('iframe',{class:'prevf',sandbox:'',title:'ตัวอย่างข้อเสนอ',srcdoc:html}))});
    },280)}
    function meta(){return Object.assign({},saved||{},{id:st.id,title:title.value.trim()||'ข้อเสนอทรัพย์',custId:cs.value,custName:custName(),propIds:picks().map(function(r){return r.id}),intro:intro.value,showCompare:st.showCompare,showPay:st.showPay,showYield:st.showYield,showQR:st.showQR,as:st.as,status:(saved&&saved.status)||st.status||'draft',createdAt:(saved&&saved.createdAt)||Date.now(),updatedAt:Date.now()})}
    function need(){if(!picks().length){msg.textContent='เลือกทรัพย์อย่างน้อย 1 รายการก่อน';return false}return true}
    var cur0=null;
    function after(){cur0=meta();saved=cur0;saveProposal(cur0)}
    var actions=h('div',{class:'bar'},[
      h('button',{type:'button',class:'btn solid',onclick:function(){if(!need())return;var btn=this;msg.textContent='กำลังสร้างไฟล์…';buildDoc(opt()).then(function(html){download('kloze-proposal-'+stampName()+'.html',html,'text/html');after();celebrate(btn);msg.textContent='ดาวน์โหลดไฟล์ข้อเสนอแล้ว ส่งไฟล์นี้ให้ลูกค้าทาง LINE หรืออีเมลได้เลย เปิดได้ทุกเครื่องที่มีเบราว์เซอร์';markBtn.hidden=false})}},[ico('out',16),' ดาวน์โหลดไฟล์ข้อเสนอ']),
      h('button',{type:'button',class:'btn',onclick:function(){if(!need())return;msg.textContent='กำลังเปิดหน้าพิมพ์…';buildDoc(opt()).then(function(html){printHtml(html);after();msg.textContent='เลือก "บันทึกเป็น PDF" ในหน้าพิมพ์ เพื่อได้ไฟล์ PDF'})}},['พิมพ์ / บันทึก PDF']),
      h('button',{type:'button',class:'btn',onclick:function(){if(!need())return;var o=opt(),txt=proposalText({name:o.customer||'ลูกค้า'},o.recs.map(function(r){return {r:r,src:'inv'}}));(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){after();msg.textContent='คัดลอกข้อความสรุปสำหรับ LINE แล้ว'},function(){msg.textContent='คัดลอกอัตโนมัติไม่ได้ ลองดาวน์โหลดไฟล์แทน'})}},['คัดลอกข้อความ LINE']),
      h('button',{type:'button',class:'textbtn',text:'บันทึกเป็นร่าง',onclick:function(){if(!need())return;after();K.toast('บันทึกร่างข้อเสนอแล้ว');if(cur==='proposals')RENDER.proposals()}})]);
    var markBtn=h('button',{type:'button',class:'btn',hidden:true,onclick:function(){var x=this;after();markSent(cur0,true).then(function(fol){celebrate(x);msg.textContent=fol?'บันทึกว่าส่งแล้ว และตั้งนัดติดตาม '+custName()+' วันที่ '+fol+' ให้แล้ว':'บันทึกว่าส่งแล้ว';x.hidden=true;if(cur==='proposals')RENDER.proposals()})}},[ico('bell',16),' ส่งให้ลูกค้าแล้ว · ตั้งนัดติดตาม']);
    function onlineBox(){
      var wrap=h('div',{class:'card online'}),sm=h('span',{class:'hint',role:'status'});
      wrap.appendChild(h('h4',{text:'ลิงก์ออนไลน์'}));
      var body=h('div');wrap.appendChild(body);
      function note(t){clear(body);body.appendChild(h('p',{class:'hint',text:t}))}
      function loadOnline(){return window.KlozeOnline?Promise.resolve():new Promise(function(res,rej){var sc=document.createElement('script');sc.src='/site/online.js';sc.onload=res;sc.onerror=function(){rej(new Error('x'))};document.head.appendChild(sc)})}
      function draw(){
        if(!/^https?:$/.test(location.protocol))return note('ลิงก์ออนไลน์ใช้ได้เมื่อเปิด Kloze จากเว็บไซต์ ตอนนี้ดาวน์โหลดเป็นไฟล์ได้ตามปกติ');
        note('กำลังตรวจสถานะ…');
        loadOnline().then(function(){return window.KlozeOnline.state()}).then(function(s){
          if(s.state==='off')return note('ข้อเสนอเป็นไฟล์ที่คุณส่งให้ลูกค้าเอง ลิงก์ออนไลน์ยังไม่เปิดใช้งาน เพราะเจ้าของระบบยังไม่ได้เชื่อมต่อบริการบัญชีและฐานข้อมูล');
          if(s.state==='out'){clear(body);body.appendChild(h('p',{class:'hint',text:'เข้าสู่ระบบเพื่อเผยแพร่ข้อเสนอเป็นลิงก์ที่ส่งให้ลูกค้าได้ และยกเลิกได้ทุกเมื่อ'}));body.appendChild(h('a',{class:'btn',href:'/login/?next=/app/',text:'เข้าสู่ระบบ'}));return}
          if(!saved||!saved.id)return note('บันทึกร่างข้อเสนอก่อน แล้วจึงเผยแพร่เป็นลิงก์ออนไลน์ได้');
          window.KlozeOnline.status(saved.id).then(function(st){
            clear(body);
            if(st.published){
              var u=h('input',{class:'in',type:'text',readonly:'readonly',value:st.url,'aria-label':'ลิงก์ข้อเสนอออนไลน์'});
              body.appendChild(h('p',{class:'hint',text:'เผยแพร่อยู่ ใครมีลิงก์นี้ก็เปิดดูได้'+(st.expires_at?' · หมดอายุ '+new Date(st.expires_at).toLocaleDateString('th-TH'):'')}));body.appendChild(u);
              body.appendChild(h('div',{class:'bar'},[
                h('button',{type:'button',class:'btn solid',text:'คัดลอกลิงก์',onclick:function(){(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(st.url):Promise.reject()).then(function(){sm.textContent='คัดลอกลิงก์แล้ว'},function(){u.select();sm.textContent='เลือกลิงก์แล้ว กดคัดลอกเอง'})}}),
                h('a',{class:'btn',href:st.url,target:'_blank',rel:'noopener noreferrer',text:'เปิดดู'}),
                h('button',{type:'button',class:'btn',text:'อัปเดตข้อมูลบนลิงก์',onclick:function(){go()}}),
                h('button',{type:'button',class:'textbtn danger',text:'ยกเลิกการเผยแพร่',onclick:function(){sm.textContent='กำลังยกเลิก…';window.KlozeOnline.unpublish(saved.id).then(function(){sm.textContent='ยกเลิกการเผยแพร่แล้ว ลิงก์เดิมเปิดไม่ได้อีก';draw()},function(){sm.textContent='ยกเลิกไม่สำเร็จ ลองใหม่'})}})]));
            }else{
              body.appendChild(h('p',{class:'hint',text:(st.expired?'ลิงก์เดิมหมดอายุแล้ว ':'')+'เผยแพร่เป็นหน้าเว็บให้ลูกค้าเปิดดูได้โดยไม่ต้องเข้าสู่ระบบ ใครมีลิงก์ก็เปิดดูได้ และข้อเสนอจะแสดงชื่อลูกค้าที่คุณระบุ ไม่มีข้อมูลเจ้าของทรัพย์ โน้ตส่วนตัว หรือประวัติราคา ยกเลิกได้ทุกเมื่อ'}));
              body.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'เผยแพร่ออนไลน์',onclick:function(){go()}})]));
            }
          });
        },function(){note('เชื่อมต่อบริการออนไลน์ไม่ได้ในตอนนี้ ดาวน์โหลดไฟล์แทนได้ตามปกติ')});
      }
      function go(){
        if(!need())return;
        after();sm.textContent='กำลังเผยแพร่…';
        window.KlozeOnline.publish(cur0,function(x){return buildDoc(Object.assign(opt(),x))}).then(function(r){sm.textContent='เผยแพร่แล้ว';draw()},function(e){sm.textContent=(e&&e.message==='TOO_BIG')?'ไฟล์ใหญ่เกินไป ลดจำนวนทรัพย์ในข้อเสนอแล้วลองใหม่':'เผยแพร่ไม่สำเร็จ ตรวจอินเทอร์เน็ตและการเข้าสู่ระบบแล้วลองใหม่'});
      }
      wrap.appendChild(sm);draw();return wrap;
    }
    c.appendChild(h('div',{class:'grid2'},[field('ลูกค้า',cs,true),field('ชื่อข้อเสนอ',title,true)]));
    c.appendChild(h('h4',{text:'ทรัพย์ในข้อเสนอ (สูงสุด 6)'}));c.appendChild(list);
    c.appendChild(field('ข้อความถึงลูกค้า',intro,true));
    c.appendChild(h('h4',{text:'สิ่งที่แสดงในไฟล์'}));c.appendChild(opts);c.appendChild(h('p',{class:'hint',text:'สมมติฐานค่างวด (ใช้กับทรัพย์ขายทุกรายการเท่ากันเพื่อเทียบได้ตรง ๆ)'}));c.appendChild(as);
    c.appendChild(h('div',{class:'privacy'},[h('b',{text:'สิ่งที่ไม่ถูกใส่ในไฟล์เสมอ'}),h('p',{class:'meta',text:'ข้อมูลเจ้าของทรัพย์ เบอร์เจ้าของ โน้ตส่วนตัว ประวัติราคา และแหล่งที่มา ช่องทางติดต่อมีเฉพาะของคุณจากหน้า "แบรนด์"'})]));
    c.appendChild(h('h4',{text:'ตัวอย่าง'}));c.appendChild(prev);
    c.appendChild(actions);c.appendChild(markBtn);c.appendChild(msg);
    c.appendChild(onlineBox());
    openDrawer(saved&&pre.id?'แก้ไขข้อเสนอ':'สร้างข้อเสนอลูกค้า',c,'props').classList.add('wide');
    refresh();
  });
}
function renderProposals(){
  var root=clear($('v-proposals')),box=h('div',{class:'vwrap'});root.appendChild(box);
  box.appendChild(vhead('proposals','ข้อเสนอลูกค้า','เลือกทรัพย์จากคลัง รวมเป็นไฟล์เดียว พร้อมรูป ตารางเปรียบเทียบ และปุ่มติดต่อของคุณ','props',[h('button',{type:'button',class:'btn solid',onclick:function(){proposalDrawer({propIds:BASKET.slice()})}},[ico('plus',16),' สร้างข้อเสนอ'])]));
  var list=proposals(),card=h('div',{class:'card'});box.appendChild(card);
  if(!list.length){card.appendChild(emptyState('props','ยังไม่มีข้อเสนอ','ไปที่ "ทรัพย์ของฉัน" กดเลือกทรัพย์หลายรายการ แล้วกด "สร้างข้อเสนอ" หรือกดปุ่มด้านบน',[h('button',{type:'button',class:'btn solid',text:'ไปที่ทรัพย์ของฉัน',onclick:function(){showView('props')}})]));return}
  var ul=h('ul',{class:'plist'});card.appendChild(ul);
  list.forEach(function(p,i){
    var sent=p.status==='sent';
    ul.appendChild(h('li',{class:'prow',style:'--d:'+Math.min(i,10)*30+'ms'},[h('div',{class:'pm'},[h('b',{text:p.title}),h('div',{class:'meta',text:[p.custName||'ไม่ระบุลูกค้า',(p.propIds||[]).length+' ทรัพย์','สร้าง '+dateStr(p.createdAt||Date.now())].join(' · ')})]),
      h('span',{class:'chip '+(sent?'ok':''),text:sent?'ส่งแล้ว '+dateStr(p.sentAt||Date.now()):'ร่าง'}),
      h('div',{class:'btns'},[h('button',{type:'button',class:'btn small',text:'เปิด/ดาวน์โหลด',onclick:function(){proposalDrawer({id:p.id})}}),
        h('button',{type:'button',class:'btn small',text:sent?'ย้อนเป็นร่าง':'ทำเครื่องหมายว่าส่งแล้ว',onclick:function(){markSent(p,!sent).then(function(fol){K.toast(!sent?(fol?'ตั้งนัดติดตามวันที่ '+fol+' แล้ว':'บันทึกว่าส่งแล้ว'):'ย้อนเป็นร่างแล้ว');renderProposals()})}}),
        h('button',{type:'button',class:'textbtn danger',text:'ลบ','aria-label':'ลบข้อเสนอ '+p.title,onclick:function(){delProposal(p.id);K.toast('ลบข้อเสนอแล้ว');renderProposals()}})])]));
  });
}
RENDER.proposals=renderProposals;

/* ---------- Brand Kit + agent digital profile ---------- */
function renderBrand(){
  var root=clear($('v-brand')),box=h('div',{class:'vwrap'});root.appendChild(box);
  var b=brand(),ct=K.getContact?K.getContact():contact();
  box.appendChild(vhead('brand','แบรนด์ & โปรไฟล์ตัวแทน','ตั้งครั้งเดียว ใช้ทั้งโบรชัวร์ ข้อเสนอ และโปรไฟล์ของคุณ','customers'));
  function persist(){saveBrand(b)}
  // identity
  var nm=inp('text','ชื่อที่ให้ลูกค้าติดต่อ',ct.n),ph=inp('tel','เบอร์โทร',ct.p),ln=inp('text','LINE ID เช่น nan.property หรือ @shop',ct.l),co=inp('text','บริษัทหรือสังกัด (ไม่มีก็เว้นว่าง)',ct.c);
  var idMsg=h('span',{class:'hint',role:'status'});
  function saveId(){if(K.setContact)K.setContact({n:nm.value,p:ph.value,l:ln.value,c:co.value});idMsg.textContent='บันทึกแล้ว ใช้ในโบรชัวร์และข้อเสนอทันที'}
  [nm,ph,ln,co].forEach(function(i){i.addEventListener('change',saveId)});
  var logoBox=h('div',{class:'brandimg'}),avBox=h('div',{class:'brandimg round'});
  function imgs(){clear(logoBox);clear(avBox);var lu=K.logoUrl?K.logoUrl():'',au=K.avatarUrl?K.avatarUrl():'';
    logoBox.appendChild(lu?h('img',{src:lu,alt:'โลโก้'}):h('span',{class:'meta',text:'ยังไม่มีโลโก้'}));avBox.appendChild(au?h('img',{src:au,alt:'รูปโปรไฟล์'}):h('span',{class:'meta',text:'ยังไม่มีรูป'}))}
  imgs();
  var idCard=h('section',{class:'card'},[h('h3',{text:'ข้อมูลติดต่อ'}),h('div',{class:'grid2'},[field('ชื่อ',nm),field('เบอร์โทร',ph),field('LINE ID',ln),field('บริษัท/สังกัด',co)]),idMsg,
    h('div',{class:'brandrow'},[h('div',{},[h('b',{text:'โลโก้'}),logoBox,h('button',{type:'button',class:'btn small',text:'เลือกโลโก้',onclick:function(){K.pickLogo&&K.pickLogo(function(){imgs()})}})]),
      h('div',{},[h('b',{text:'รูปโปรไฟล์'}),avBox,h('button',{type:'button',class:'btn small',text:'เลือกรูป',onclick:function(){K.pickAvatar&&K.pickAvatar(function(){imgs()})}})])])]);
  // colour
  var SW=[['Teal','#2F7F7A'],['Sky','#2F67A8'],['Lavender','#6A55A8'],['Amber','#8A6A00'],['Slate','#405C66']];
  var cw=h('div',{class:'swatches',role:'group','aria-label':'สีหลักของแบรนด์'});
  var custom=h('input',{type:'color',value:isHex(b.color)?b.color:BRAND_DEFAULT.color,'aria-label':'เลือกสีเอง'});
  function drawSw(){clear(cw);SW.forEach(function(s){cw.appendChild(h('button',{type:'button',class:'swb','aria-pressed':String(b.color.toLowerCase()===s[1].toLowerCase()),title:s[0],style:'--c:'+s[1],'aria-label':s[0],onclick:function(){b.color=s[1];custom.value=s[1];persist();drawSw();drawPrev()}}))});cw.appendChild(h('label',{class:'swcustom'},[custom,h('span',{text:'เลือกสีเอง'})]))}
  custom.addEventListener('input',function(){b.color=custom.value;persist();drawSw();drawPrev()});
  var cprev=h('div',{class:'cprev'});
  function drawPrev(){var col=isHex(b.color)?b.color:BRAND_DEFAULT.color;cprev.style.cssText='--bc:'+col+';--bt:'+mixHex(col,.14)+';--bo:'+inkOn(col);clear(cprev);cprev.appendChild(h('span',{class:'cp-chip',text:'ป้ายสถานะ'}));cprev.appendChild(h('span',{class:'cp-btn',text:'ปุ่มติดต่อ'}))}
  drawSw();drawPrev();
  var colorCard=h('section',{class:'card'},[h('h3',{text:'สีแบรนด์'}),h('p',{class:'hint',text:'ใช้กับหัวข้อ ปุ่มติดต่อ และไฮไลต์ในข้อเสนอและโปรไฟล์ ตัวอักษรบนปุ่มปรับขาว/เข้มให้อ่านออกอัตโนมัติ'}),cw,cprev]);
  // watermark
  var wmT=inp('text','เช่น ชื่อคุณหรือชื่อบริษัท',b.wm),wmOn=h('input',{type:'checkbox',checked:!!b.wmOn});
  wmT.maxLength=40;wmT.addEventListener('change',function(){b.wm=wmT.value.trim();persist();K.toast('บันทึกลายน้ำแล้ว')});
  wmOn.onchange=function(){b.wmOn=wmOn.checked;persist();K.toast(b.wmOn?'เปิดลายน้ำแล้ว':'ปิดลายน้ำแล้ว')};
  var wmCard=h('section',{class:'card'},[h('h3',{text:'ลายน้ำ'}),h('p',{class:'hint',text:'ลายน้ำจางบนโบรชัวร์ที่สร้างใหม่ และบนรูปในไฟล์ข้อเสนอ ช่วยกันคนนำรูปไปใช้ต่อ'}),h('label',{class:'chk tog'},[wmOn,h('span',{text:'ใส่ลายน้ำ'})]),field('ข้อความลายน้ำ',wmT)]);
  // template
  var tm=K.themes?K.themes():[],cur0=K.getTheme?K.getTheme():'',tg=h('div',{class:'tcards',role:'group','aria-label':'เทมเพลตโบรชัวร์ที่ชอบ'});
  tm.forEach(function(t){tg.appendChild(h('button',{type:'button',class:'tcard','aria-pressed':String(t[0]===cur0),style:'--t1:'+t[3]+';--t2:'+t[4]+';--t3:'+t[2],onclick:function(){K.setTheme(t[0]);b.tmpl=t[0];persist();Array.prototype.forEach.call(tg.children,function(e){e.setAttribute('aria-pressed','false')});this.setAttribute('aria-pressed','true');K.toast('ตั้ง "'+t[1]+'" เป็นเทมเพลตโบรชัวร์แล้ว')}},[h('i'),t[1]]))});
  var tmCard=h('section',{class:'card'},[h('h3',{text:'เทมเพลตโบรชัวร์ที่ใช้เป็นหลัก'}),h('p',{class:'hint',text:'เปลี่ยนที่นี่แล้วสตูดิโอใช้เทมเพลตนี้ทันที'}),tg]);
  // public profile (file)
  var bio=h('textarea',{class:'in',rows:'3',maxlength:'400',placeholder:'แนะนำตัวสั้น ๆ เช่น ประสบการณ์ พื้นที่ที่ถนัด (ไม่เกิน 400 ตัวอักษร)'});bio.value=b.bio||'';bio.addEventListener('change',function(){b.bio=bio.value.trim();persist()});
  var pubBox=h('ul',{class:'mlist pk'}),pmsg=h('p',{class:'hint',role:'status'});
  var profCard=h('section',{class:'card'},[h('h3',{text:'โปรไฟล์ตัวแทน (ไฟล์สาธารณะ)'}),h('p',{class:'hint',text:'เลือกทรัพย์ที่อยากโชว์ แล้วสร้างไฟล์โปรไฟล์ มีชื่อ ช่องทางติดต่อ โลโก้ สีแบรนด์ และ QR ส่งต่อได้ทุกช่องทาง ไฟล์จะไม่มีข้อมูลเจ้าของทรัพย์หรือโน้ตส่วนตัว'}),field('แนะนำตัว',bio,true)]);
  var sp=h('input',{type:'checkbox',checked:!!b.showPhone}),sl=h('input',{type:'checkbox',checked:!!b.showLine});
  sp.onchange=function(){b.showPhone=sp.checked;persist()};sl.onchange=function(){b.showLine=sl.checked;persist()};
  profCard.appendChild(h('div',{class:'tgl'},[h('label',{class:'chk tog'},[sp,h('span',{text:'แสดงเบอร์โทรและปุ่มโทร'})]),h('label',{class:'chk tog'},[sl,h('span',{text:'แสดงปุ่ม LINE'})])]));
  K.allListings().then(function(L){
    L=L.filter(function(r){return !r.status||r.status==='ready'});
    if(!L.length){pubBox.appendChild(h('li',{},[h('span',{class:'meta',text:'ยังไม่มีทรัพย์พร้อมเสนอในคลัง'})]))}
    var pub={};(b.pub||[]).forEach(function(id){pub[id]=1});
    L.forEach(function(r){var cb=h('input',{type:'checkbox',checked:!!pub[r.id],'aria-label':'แสดง '+r.name});cb.onchange=function(){if(cb.checked)pub[r.id]=1;else delete pub[r.id];b.pub=Object.keys(pub);persist()};
      pubBox.appendChild(h('li',{},[h('label',{class:'chk sel'},[cb]),pic((r.photos&&r.photos[0])||'','','mth'),h('div',{class:'pvf'},[h('b',{text:r.name}),h('div',{class:'meta',text:metaLine(r)})])]))});
    profCard.appendChild(h('h4',{text:'ทรัพย์ที่จะโชว์ (สูงสุด 12)'}));profCard.appendChild(pubBox);
    function make(){return L.filter(function(r){return pub[r.id]}).slice(0,12)}
    profCard.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',onclick:function(){var recs=make();if(!recs.length){pmsg.textContent='เลือกทรัพย์ที่จะโชว์อย่างน้อย 1 รายการ';return}var x=this;pmsg.textContent='กำลังสร้างไฟล์…';
      buildDoc({mode:'profile',title:(contact().n?contact().n+' · ':'')+'ทรัพย์แนะนำ',recs:recs,showQR:true,as:AS_DEFAULT}).then(function(html){download('kloze-profile-'+stampName()+'.html',html,'text/html');celebrate(x);pmsg.textContent='ดาวน์โหลดไฟล์โปรไฟล์แล้ว'})}},[ico('out',16),' ดาวน์โหลดไฟล์โปรไฟล์']),
      h('button',{type:'button',class:'btn',text:'ดูตัวอย่าง',onclick:function(){var recs=make();if(!recs.length){pmsg.textContent='เลือกทรัพย์ที่จะโชว์อย่างน้อย 1 รายการ';return}
        buildDoc({mode:'profile',title:(contact().n?contact().n+' · ':'')+'ทรัพย์แนะนำ',recs:recs,showQR:true,as:AS_DEFAULT}).then(function(html){var o=profCard.querySelector('.prevf');if(o)o.remove();profCard.appendChild(h('iframe',{class:'prevf',sandbox:'',title:'ตัวอย่างโปรไฟล์',srcdoc:html}))})}})]));
    profCard.appendChild(pmsg);
    profCard.appendChild(h('p',{class:'hint',text:'หน้าโปรไฟล์ที่มีลิงก์ถาวรและกดดูสดได้ ต้องมีเซิร์ฟเวอร์และบัญชีผู้ใช้ ยังไม่ได้เชื่อมต่อ ตอนนี้ส่งเป็นไฟล์ได้'}));
  });
  box.appendChild(idCard);
  box.appendChild(h('div',{class:'two'},[colorCard,wmCard]));
  box.appendChild(tmCard);box.appendChild(profCard);
}
RENDER.brand=renderBrand;

/* ---------- commission tracker (kept on the customer record: stage "ปิดดีล") ---------- */
function commCalc(c){
  var v=num(c.dealValue),rt=parseFloat(String(c.commRate||'').replace(',','.')),co=parseFloat(String(c.coShare||'').replace(',','.'))||0,rec=num(c.received);
  if(!(v>0)||!isFinite(rt)||rt<0)return null;
  var total=v*rt/100,coAmt=total*Math.min(Math.max(co,0),100)/100,mine=total-coAmt,out=Math.max(0,mine-rec);
  var st=!(rec>0)?'unpaid':rec<mine-.5?'partial':'paid';
  return {value:v,rate:rt,total:total,co:co,coAmt:coAmt,mine:mine,received:rec,outstanding:out,status:st,over:rec>mine+.5?rec-mine:0};
}
var PAYST={unpaid:['ยังไม่ได้รับ','warn'],partial:['รับบางส่วน','warn'],paid:['รับครบแล้ว','ok']};
function commTotals(Cu){var t={n:0,mine:0,received:0,outstanding:0,unpaid:0};Cu.forEach(function(c){var k=commCalc(c);if(!k)return;t.n++;t.mine+=k.mine;t.received+=Math.min(k.received,k.mine);t.outstanding+=k.outstanding;if(k.outstanding>0)t.unpaid++});return t}
function commissionBox(c){
  var d=h('details',{class:'comm'}),has=!!(c.dealValue||c.commRate||c.received);if(has||c.stage==='won')d.open=true;
  var sm=h('summary',{},[ico('coin',18),h('b',{text:' ดีล & คอมมิชชัน'}),h('span',{class:'meta',text:' ติดตามค่าคอมของดีลนี้'})]);
  var propSel=sel([['','(ไม่ได้เลือกทรัพย์)']],c.dealProp||''),val=inp('text','มูลค่าดีล (บาท)',c.dealValue),rt=inp('text','ค่าคอม %',c.commRate||''),co=inp('text','แบ่ง co-agent %',c.coShare||''),rc=inp('text','ได้รับแล้ว (บาท)',c.received||''),rd=inp('date','',c.recvDate||'');
  [val,rt,co,rc].forEach(function(i){i.inputMode='decimal'});
  K.allListings().then(function(L){L.forEach(function(r){propSel.appendChild(h('option',{value:r.id,text:(r.name||'ทรัพย์')+' · '+priceText(r)}))});propSel.value=c.dealProp||''});
  propSel.addEventListener('change',function(){if(!propSel.value)return;K.allListings().then(function(L){var r=L.filter(function(x){return x.id===propSel.value})[0];if(r&&!val.value.trim()&&num(r.price)>0){val.value=String(num(r.price));upd()}})});
  var fig=h('div',{class:'ledger comm-fig',role:'status','aria-live':'polite'});
  function upd(){
    var k=commCalc({dealValue:val.value,commRate:rt.value,coShare:co.value,received:rc.value});clear(fig);
    if(!k){fig.appendChild(h('p',{class:'hint',text:'ใส่มูลค่าดีลและ % ค่าคอม เพื่อดูยอดที่คาดว่าจะได้'}));return}
    var rows=[['ค่าคอมทั้งดีล (คาดการณ์)',money(k.total)+' บาท'],k.co>0?['แบ่ง co-agent '+k.co+'%','−'+money(k.coAmt)+' บาท']:null,['ส่วนของคุณ',money(k.mine)+' บาท'],['ได้รับแล้ว',money(k.received)+' บาท'],['ค้างรับ',money(k.outstanding)+' บาท']].filter(Boolean);
    rows.forEach(function(x){fig.appendChild(h('div',{class:'fig-r'},[h('span',{text:x[0]}),h('b',{text:x[1]})]))});
    fig.appendChild(h('div',{class:'fig-r'},[h('span',{text:'สถานะการรับเงิน'}),h('span',{class:'chip '+PAYST[k.status][1],text:PAYST[k.status][0]})]));
    if(k.over)fig.appendChild(h('p',{class:'hint',text:'ยอดที่ได้รับเกินส่วนของคุณ '+money(k.over)+' บาท ตรวจตัวเลขอีกครั้ง'}));
  }
  [val,rt,co,rc].forEach(function(i){i.addEventListener('input',upd)});upd();
  d.appendChild(sm);
  d.appendChild(h('div',{class:'comm-b'},[field('ทรัพย์ที่ปิดดีล',propSel,true),h('div',{class:'grid2'},[field('มูลค่าดีล (บาท)',val),field('ค่าคอมมิชชัน %',rt),field('แบ่ง co-agent % ของค่าคอม',co),field('ได้รับแล้ว (บาท)',rc),field('วันที่รับล่าสุด',rd)]),fig,
    h('p',{class:'hint',text:'ยังไม่รวม VAT และภาษีหัก ณ ที่จ่าย คิดจากตัวเลขที่คุณกรอก ถ้าเป็นค่าคอมเช่า ใส่มูลค่าดีลเป็นยอดที่ใช้คิดค่าคอม เช่น ค่าเช่า 1 เดือน'})]));
  return {el:d,read:function(){return {dealProp:propSel.value,dealValue:val.value.trim(),commRate:rt.value.trim(),coShare:co.value.trim(),received:rc.value.trim(),recvDate:rd.value}}};
}
