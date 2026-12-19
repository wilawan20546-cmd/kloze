/* ---------- V7 Phase B1 · Property workspace: shared pieces (icons, 3D placeholder art, specs, filter bar, summary, internal/customer form) ---------- */
/* extra icons in the same 24px / 1.8 stroke family */
Object.assign(ICONS,{
  bed:'<path d="M3.5 18.5V6.5"/><path d="M3.5 14h17v4.5"/><path d="M20.5 14v-1.8A3.2 3.2 0 0 0 17.3 9H11v5"/><circle cx="7.2" cy="11" r="1.8"/>',
  bath:'<path d="M4 12h16v2.4a4.6 4.6 0 0 1-4.6 4.6H8.6A4.6 4.6 0 0 1 4 14.4z"/><path d="M6.5 12V6.4A2.4 2.4 0 0 1 8.9 4c1 0 1.8.5 2.2 1.4"/><path d="M7.5 19l-1 1.8M16.5 19l1 1.8"/>',
  area:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.1"/><circle cx="9" cy="17" r="2.1"/>',
  lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2.6"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  eye:'<path d="M2.8 12S6.2 5.5 12 5.5 21.2 12 21.2 12 17.8 18.5 12 18.5 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>',
  trash:'<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5l.8-12"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  edit:'<path d="M4 20l1-4.2L16.3 4.5a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/>',
  sort:'<path d="M7 5v14M7 19l-3-3M7 19l3-3M17 19V5M17 5l-3 3M17 5l3 3"/>'
});
['eye','lock','sliders','search'].forEach(function(k){DUO[k]=1});

/* clay-style 3D placeholder used when a property has no photo (an illustration, never presented as a photo) */
function phArt(ptype,alt){
  ensureDefs();
  var box=function(x,y,w,hh,f,s,t,d){return '<polygon points="'+(x+w)+','+y+' '+(x+w+d)+','+(y-d/2)+' '+(x+w+d)+','+(y+hh-d/2)+' '+(x+w)+','+(y+hh)+'" fill="'+s+'"/><polygon points="'+x+','+y+' '+(x+d)+','+(y-d/2)+' '+(x+w+d)+','+(y-d/2)+' '+(x+w)+','+y+'" fill="'+t+'"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="2" fill="'+f+'"/>'};
  var wins=function(x,y,w,hh,cols,rows,op){var o='',cw=(w-8)/cols,rh=(hh-8)/rows;for(var r=0;r<rows;r++)for(var c=0;c<cols;c++)o+='<rect x="'+(x+4+c*cw+1.5)+'" y="'+(y+4+r*rh+1.5)+'" width="'+(cw-3)+'" height="'+(rh-4)+'" rx="1.6" fill="#fff" opacity="'+(((r+c)%4===1)?.95:(op||.6))+'"/>';return o};
  var tree=function(x,y,s){return '<rect x="'+(x-1.5)+'" y="'+y+'" width="3" height="'+(9*s)+'" rx="1.5" fill="#B9CDBF"/><circle cx="'+x+'" cy="'+(y-3*s)+'" r="'+(10*s)+'" fill="url(#gC)"/><circle cx="'+(x+6*s)+'" cy="'+(y+1*s)+'" r="'+(6.5*s)+'" fill="#CBEBDD"/>'};
  var base='<ellipse cx="120" cy="133" rx="94" ry="10" fill="#2F7F7A" opacity=".10"/><polygon points="120,82 214,110 120,138 26,110" fill="url(#gA)"/><polygon points="26,110 120,138 120,145 26,117" fill="#A9D8C1"/><polygon points="214,110 120,138 120,145 214,117" fill="#93CBB0"/>';
  var b;
  if(ptype==='บ้านเดี่ยว')b=box(88,76,56,34,'url(#gB)','#FFE2A0','#FFF9E6',16)+'<polygon points="84,76 116,50 148,76" fill="#FFDBD2"/><polygon points="116,50 132,42 164,68 148,76" fill="#F4BDB0"/><rect x="111" y="92" width="11" height="18" rx="2" fill="#fff" opacity=".85"/><rect x="94" y="86" width="12" height="11" rx="2" fill="#fff" opacity=".7"/><rect x="128" y="86" width="10" height="11" rx="2" fill="#fff" opacity=".7"/>'+tree(64,106,.9)+tree(186,110,.8);
  else if(ptype==='ทาวน์โฮม')b=box(56,70,36,44,'#FFDBD2','#F4BDB0','#FFEDE8',12)+wins(56,70,36,44,2,3)+box(92,60,36,54,'url(#gB)','#FFE2A0','#FFF9E6',12)+wins(92,60,36,54,2,4)+box(128,74,36,40,'url(#gA)','#A9D8C1','#EDF8F3',12)+wins(128,74,36,40,2,3)+tree(184,112,.8);
  else if(ptype==='ที่ดิน')b='<polygon points="120,90 160,104 120,118 80,104" fill="#FFF1C9"/><polygon points="80,104 120,118 100,125 60,111" fill="#CDECE1" opacity=".85"/><polygon points="160,104 200,118 160,132 120,118" fill="#E6F4EC" opacity=".9"/><polygon points="120,118 160,132 120,146 80,132" fill="#FFF1C9" opacity=".0"/><rect x="118" y="58" width="3" height="42" rx="1.5" fill="#B9CDBF"/><rect x="100" y="48" width="38" height="20" rx="4" fill="#fff"/><rect x="106" y="54" width="26" height="3.5" rx="1.7" fill="#BFE4D5"/><rect x="106" y="61" width="17" height="3.5" rx="1.7" fill="#FFE8A8"/>'+tree(64,106,.8)+tree(176,112,.9)+tree(206,106,.6);
  else b=box(78,34,44,78,'url(#gE)','#CFC0EE','#F3EFFC',16)+wins(78,34,44,78,3,7)+box(134,62,34,50,'url(#gD)','#BBD6F7','#EEF5FE',14)+wins(134,62,34,50,2,4)+tree(58,112,.9)+tree(190,116,.8)+'<polygon points="92,118 124,118 124,128 92,128" fill="#D5E6FC" opacity=".9"/>';
  var w=h('span',{class:'pic ph art',role:'img','aria-label':'ภาพประกอบ 3 มิติแทนรูปทรัพย์'+(alt?' '+alt:'')});
  w.innerHTML='<svg viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'+base+b+'</svg>'; // static strings above, no user data
  return w;
}

/* icon + value specs row shared by every card and summary */
function specsRow(r){
  var out=h('div',{class:'specs'}),add=function(ic,txt,label){if(!txt)return;out.appendChild(h('span',{class:'sp',title:label},[ico(ic,15),h('span',{text:txt})]))};
  add('area',sizeText(r),'พื้นที่');add('bed',r.bed,'ห้องนอน');add('bath',r.bath,'ห้องน้ำ');
  return out.children.length?out:null;
}
function dealTag(r){return h('span',{class:'dtag '+(r.deal==='rent'?'rent':'sale'),text:(r.deal==='rent'?'เช่า':'ขาย')+(r.ptype?' · '+r.ptype:'')})}
function priceTag(t){var i=t.indexOf(' บาท');return h('div',{class:'gprice'},i<0?[t]:[t.slice(0,i),h('small',{text:t.slice(i)})])}
function priceEl(r){return priceTag(priceText(r))}

/* one summary block (price, name, place, specs) for the details drawer and the quick view */
function psum(r,extra){
  var kids=[h('div',{class:'gtop'},[priceEl(r),dealTag(r)]),h('b',{class:'gname',text:r.name||'(ไม่มีชื่อ)'})];
  if(locText(r))kids.push(h('div',{class:'meta loc'},[ico('pin',14),locText(r)]));
  var sp=specsRow(r);if(sp)kids.push(sp);
  if(extra&&extra.length)kids.push(h('div',{class:'chips'},extra));
  return h('div',{class:'dsum'},kids);
}
function dsec(kind,icon,title,note,tag){
  return h('section',{class:'dsec '+kind},[h('div',{class:'dsec-h'},[h('span',{class:'dsec-i'},[ico(icon,18)]),h('div',{},[h('h4',{text:title}),note?h('p',{class:'hint',text:note}):null]),tag?h('span',{class:'chip',text:tag}):null])]);
}
function kvRow(k,v){return v?h('div',{class:'kv'},[h('span',{text:k}),h('b',{text:v})]):null}

/* compact filter bar: search + segmented deal + filters panel + active filter chips (shared by My properties and Discover) */
var FSEQ=0;
function fbar(c){
  var pid='fp'+(++FSEQ),el=h('div',{class:'fbar'}),row=h('div',{class:'fbrow'}),segw=null,segBtns=[];
  var sbox=h('label',{class:'sbox'},[ico('search',18),c.q]);row.appendChild(sbox);
  if(c.lead)row.insertBefore(c.lead,sbox);
  if(c.seg){segw=h('div',{class:'segx sm',role:'group','aria-label':c.seg.aria});
    c.seg.opts.forEach(function(o){var b=h('button',{type:'button','aria-pressed':String(c.seg.get()===o[0]),text:o[1],onclick:function(){c.seg.set(o[0]);sync();c.onChange()}});segBtns.push([b,o[0]]);segw.appendChild(b)});row.appendChild(segw)}
  var badge=h('span',{class:'fbadge',hidden:true});
  var fbtn=h('button',{type:'button',class:'chipbtn fbtn','aria-expanded':'false','aria-controls':pid},[ico('sliders',16),h('span',{class:'lbl',text:' ตัวกรอง'}),badge]);
  row.appendChild(fbtn);
  (c.extras||[]).forEach(function(x){row.appendChild(x)});
  el.appendChild(row);
  var grid=h('div',{class:'fgrid'});
  c.panel.forEach(function(p){var f=h('div',{class:'f'},[h('label',{text:p[0]}),p[1]]);var lab=f.firstChild;if(p[1].id)lab.setAttribute('for',p[1].id);grid.appendChild(f)});
  /* phones: the sort control moves into the collapsible panel so the always-visible area stays compact */
  var mq=window.matchMedia?window.matchMedia('(max-width:640px)'):null;
  (c.extras||[]).filter(function(x){return x.classList&&x.classList.contains('fsort')}).forEach(function(node){
    var ph=document.createComment('sort'),slot=h('div',{class:'f fmv'},[h('span',{class:'flab','aria-hidden':'true',text:'เรียงตาม'})]);
    node.parentNode&&node.parentNode.insertBefore(ph,node);grid.insertBefore(slot,grid.firstChild);
    function place(){if(mq&&mq.matches)slot.appendChild(node);else if(ph.parentNode)ph.parentNode.insertBefore(node,ph)}
    place();if(mq){if(mq.addEventListener)mq.addEventListener('change',place);else if(mq.addListener)mq.addListener(place)}
  });
  var panel=h('div',{class:'fpanel',id:pid,inert:true},[h('div',{class:'fpin'},[grid])]);el.appendChild(panel);
  function open(on){panel.classList.toggle('open',on);panel.inert=!on;fbtn.setAttribute('aria-expanded',String(on))}
  fbtn.onclick=function(){open(!panel.classList.contains('open'))};
  var chips=h('div',{class:'fchips',hidden:true});var info=h('p',{class:'finfo hint',role:'status'});
  el.appendChild(chips);el.appendChild(info);
  function sync(){segBtns.forEach(function(x){x[0].setAttribute('aria-pressed',String(c.seg.get()===x[1]))})}
  function refresh(){
    sync();var a=c.active(),n=c.panelCount?c.panelCount():0;
    badge.textContent=n;badge.hidden=!n;fbtn.classList.toggle('on',n>0);
    clear(chips);chips.hidden=!a.length;
    a.forEach(function(x){chips.appendChild(h('button',{type:'button',class:'fchip','aria-label':'ล้างตัวกรอง '+x.label,onclick:function(){x.clear();c.onChange()}},[x.label,ico('close',14)]))});
    if(a.length>1)chips.appendChild(h('button',{type:'button',class:'textbtn',text:'ล้างทั้งหมด',onclick:function(){c.clearAll();c.onChange()}}));
  }
  return {el:el,refresh:refresh,info:info,open:open,sync:sync,clearAll:function(){c.clearAll();refresh()},labels:function(){return c.active().map(function(x){return x.label})}};
}
/* empty result: say which filters are active and offer the way out */
function emptyFiltered(kind,activeLabels,actions,extraText){
  var t=activeLabels.length?'ตัวกรองที่ใช้อยู่: '+activeLabels.join(' · ')+'. ':'';
  return emptyState(kind,'ไม่พบรายการที่ตรงกับตัวกรอง',t+(extraText||'ลองล้างตัวกรอง หรือลดเงื่อนไขลง'),actions);
}

/* property form for the details drawer: customer-facing facts and the agent's internal notes kept apart */
function propForm(r,done){
  var st=sel([['ready','พร้อมขาย / พร้อมให้เช่า'],['sold','ขายแล้ว'],['rented','ให้เช่าแล้ว']],r.status||'ready');
  var cat=inp('text','เช่น คอนโดใกล้ BTS, ลูกค้า VIP',r.cat);cat.setAttribute('list','catlist');
  var prov=inp('text','จังหวัด',r.prov),dist=inp('text','เขต/อำเภอ',r.dist),area=inp('text','ย่าน/ทำเล',r.area);
  var src=inp('text','เช่น เจ้าของฝากขาย, เพื่อนนายหน้า',r.source),surl=inp('url','ลิงก์ประกาศต้นฉบับ (ถ้ามี)',r.sourceUrl);
  var own=inp('text','ชื่อเจ้าของ/ผู้ติดต่อ',r.owner),ph=inp('tel','เบอร์เจ้าของ',r.ownerPhone);
  var notes=h('textarea',{class:'in',rows:'3',placeholder:'โน้ตส่วนตัว (ไม่แสดงในโบรชัวร์)'});notes.value=r.notes||'';
  var dl=h('datalist',{id:'catlist'});
  K.allListings().then(function(a){var s={};a.forEach(function(x){if(x.cat)s[x.cat]=1});Object.keys(s).forEach(function(c){dl.appendChild(h('option',{value:c}))})});
  var wrap=h('div',{class:'pform'});wrap.appendChild(dl);
  /* A · what the customer can see */
  var A=dsec('pub','eye','ข้อมูลสำหรับลูกค้า','ส่วนนี้ใช้ในโบรชัวร์ ข้อเสนอ และตารางเปรียบเทียบที่ส่งให้ลูกค้า','ลูกค้าเห็นได้');
  var kv=h('div',{class:'kvs'},[kvRow('ราคา',priceText(r)),kvRow('ประเภท',(r.deal==='rent'?'ให้เช่า ':'ขาย ')+(r.ptype||'')),kvRow('พื้นที่',sizeText(r)),kvRow('ห้องนอน',r.bed),kvRow('ห้องน้ำ',r.bath),kvRow('ชั้น',r.floor)]);
  A.appendChild(kv);
  if(r.high)A.appendChild(h('div',{class:'hl'},[h('h5',{text:'จุดเด่น'}),h('ul',{},String(r.high).split('\n').filter(Boolean).slice(0,9).map(function(x){return h('li',{text:x})}))]));
  A.appendChild(h('div',{class:'grid2'},[field('จังหวัด',prov),field('เขต/อำเภอ',dist),field('ย่าน/ทำเล',area,true)]));
  A.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn small',onclick:function(){closeDrawer();K.openInStudio(r)}},[ico('edit',15),' แก้ชื่อ ราคา รูป และจุดเด่นในสตูดิโอ'])]));
  wrap.appendChild(A);
  /* B · agent only */
  var B=dsec('priv','lock','ข้อมูลภายในของนายหน้า','เก็บในเครื่องนี้ ไม่ถูกใส่ในข้อเสนอและตารางเปรียบเทียบที่ส่งให้ลูกค้า เจ้าของ โน้ต และราคาย้อนหลังไม่ถูกใส่ในโบรชัวร์หรือโพสต์','เฉพาะคุณ');
  B.appendChild(h('div',{class:'grid2'},[field('สถานะ',st),field('หมวดหมู่',cat),field('แหล่งที่มา',src),field('ลิงก์ต้นฉบับ',surl),field('เจ้าของ',own),field('เบอร์เจ้าของ',ph),field('โน้ตส่วนตัว',notes,true)]));
  var hist=r.priceHistory||[];
  if(hist.length)B.appendChild(h('div',{class:'phist'},[h('b',{text:'ประวัติราคา'}),h('ul',{},hist.slice().reverse().map(function(x,i,a){
    var prev=a[i+1],n=num(x.price),pn=prev?num(prev.price):NaN,diff=isFinite(pn)&&n>0?n-pn:0;
    return h('li',{text:dateStr(x.t)+'  '+(n>0?money(n):'-')+' บาท'+(diff?'  ('+(diff>0?'+':'')+money(diff)+')':'')});
  }))]));
  if(r.sourceUrl&&safeUrl(r.sourceUrl))B.appendChild(h('a',{class:'textbtn',href:safeUrl(r.sourceUrl),target:'_blank',rel:'noopener noreferrer',text:'เปิดประกาศต้นฉบับ'}));
  wrap.appendChild(B);
  function save(){
    return K.patchListing(r.id,{status:st.value==='ready'?'':st.value,cat:cat.value.trim(),prov:prov.value.trim(),dist:dist.value.trim(),area:area.value.trim(),source:src.value.trim(),sourceUrl:safeUrl(surl.value),owner:own.value.trim(),ownerPhone:ph.value.trim(),notes:notes.value.trim()})
      .then(function(){K.toast('บันทึกรายละเอียดแล้ว');done&&done()});
  }
  return {el:wrap,save:save};
}

/* icon-only action: duotone icon, native title + CSS tooltip, and a visually hidden label so the accessible name stays the full text */
function iconBtn(name,label,onclick){
  var b=h('button',{type:'button',class:'btn ib',title:label,'aria-label':label,'data-tip':label,onclick:onclick},[ico(name,20),h('span',{class:'sr',text:label})]);
  return b;
}
