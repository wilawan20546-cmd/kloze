/* ---------- MY PROPERTIES ---------- */
var P={q:'',type:'',deal:'',status:'',cat:'',fav:false,sort:'new',view:'grid'};
try{P.view=localStorage.getItem('kloze.pview')==='list'?'list':'grid'}catch(e){}
var openDetail={};
function viewToggle(get,set){
  var b=h('div',{class:'vt',role:'group','aria-label':'รูปแบบการแสดงผล'});
  [['grid','grid','การ์ด'],['list','list','รายการ']].forEach(function(o){
    b.appendChild(h('button',{type:'button','aria-pressed':String(get()===o[0]),'aria-label':'แสดงแบบ'+o[2],onclick:function(){set(o[0]);Array.prototype.forEach.call(b.children,function(x,i){x.setAttribute('aria-pressed',String(['grid','list'][i]===o[0]))})}},[ico(o[1],18)]));
  });
  return b;
}
/* one listing card for inventory and feed: photo first */
function lcard(o){
  var li=h('li',{class:'gcard'+(o.dim?' dim':'')});
  var media=h('div',{class:'gm'},[carousel(o.imgs||[],o.alt||o.name)]);
  if(o.badge)media.appendChild(h('span',{class:'gbadge '+(o.tone||''),text:o.badge}));
  var fav=h('button',{type:'button',class:'favbtn','aria-pressed':String(!!o.fav),'aria-label':'รายการโปรด: '+o.name},[ico('heart',20)]);
  fav.onclick=function(e){e.stopPropagation();var on=fav.getAttribute('aria-pressed')!=='true';fav.setAttribute('aria-pressed',String(on));if(on){fav.classList.remove('pop');void fav.offsetWidth;fav.classList.add('pop')}o.onFav&&o.onFav(on)};
  media.appendChild(fav);
  if(o.onSel){var sb=h('button',{type:'button',class:'selbtn','aria-pressed':String(!!o.sel),'aria-label':'เลือกเพื่อเปรียบเทียบหรือทำข้อเสนอ: '+o.name},[ico('check',18),h('span',{text:'เลือก'})]);
    sb.onclick=function(e){e.stopPropagation();var on=sb.getAttribute('aria-pressed')!=='true';sb.setAttribute('aria-pressed',String(on));li.classList.toggle('picked',on);o.onSel(on)};media.appendChild(sb);if(o.sel)li.classList.add('picked')}
  if(o.src)media.appendChild(h('span',{class:'gsrc',text:o.src}));
  var body=h('div',{class:'gb'},[h('div',{class:'gprice',text:o.price}),h('b',{class:'gname',text:o.name}),h('div',{class:'meta',text:o.meta}),o.loc?h('div',{class:'meta loc'},[ico('pin',14),o.loc]):null,
    (o.chips&&o.chips.length)?h('div',{class:'chips'},o.chips):null,h('div',{class:'btns'},o.actions||[])]);
  li.appendChild(media);li.appendChild(body);
  if(o.onOpen){media.addEventListener('click',function(e){if(!e.target.closest('button'))o.onOpen()})}
  return li;
}
function chipEl(t,cls){return h('span',{class:'chip'+(cls?' '+cls:''),text:t})}
function listAnim(ul){Array.prototype.forEach.call(ul.children,function(e,i){e.style.setProperty('--d',Math.min(i,10)*28+'ms')})}

function renderProps(){
  var root=clear($('v-props')),box=h('div',{class:'vwrap wide'});root.appendChild(box);
  box.appendChild(vhead('props','ทรัพย์ของฉัน','คลังทรัพย์ส่วนตัว เก็บในเบราว์เซอร์เครื่องนี้ ข้อมูลเจ้าของ โน้ต และราคาย้อนหลังไม่ถูกใส่ในโบรชัวร์หรือโพสต์','props',
    [h('button',{type:'button',class:'btn solid',onclick:function(){K.newInStudio()}},[ico('plus',16),' ทรัพย์ใหม่']),h('button',{type:'button',class:'btn',text:'นำเข้า',onclick:function(){showView('import')}})]));
  var sk=skeletons(6);box.appendChild(sk);
  K.allListings().then(function(all){
    sk.remove();
    var cats={};all.forEach(function(r){if(r.cat)cats[r.cat]=1});
    var q=inp('search','ค้นหา ชื่อโครงการ ทำเล จุดเด่น เจ้าของ',P.q);q.setAttribute('aria-label','ค้นหาทรัพย์');q.oninput=function(){P.q=q.value;list()};
    var type=sel([['','ทุกประเภท']].concat(PT.map(function(t){return [t,t]})),P.type);type.setAttribute('aria-label','ประเภท');type.onchange=function(){P.type=type.value;list()};
    var deal=sel([['','ขาย/เช่า'],['sale','ขาย'],['rent','ให้เช่า']],P.deal);deal.setAttribute('aria-label','ขายหรือเช่า');deal.onchange=function(){P.deal=deal.value;list()};
    var st=sel([['','ทุกสถานะ'],['ready','พร้อมขาย/พร้อมให้เช่า'],['sold','ขายแล้ว'],['rented','ให้เช่าแล้ว']],P.status);st.setAttribute('aria-label','สถานะ');st.onchange=function(){P.status=st.value;list()};
    var cat=sel([['','ทุกหมวด']].concat(Object.keys(cats).sort().map(function(c){return [c,c]})),P.cat);cat.setAttribute('aria-label','หมวดหมู่');cat.onchange=function(){P.cat=cat.value;list()};
    var sort=sel([['new','แก้ไขล่าสุด'],['price','ราคาต่ำ→สูง'],['priceD','ราคาสูง→ต่ำ'],['name','ชื่อ ก-ฮ']],P.sort);sort.setAttribute('aria-label','เรียงตาม');sort.onchange=function(){P.sort=sort.value;list()};
    var fav=h('button',{type:'button',class:'chipbtn','aria-pressed':String(P.fav)},[ico('heart',16),' รายการโปรด']);fav.onclick=function(){P.fav=!P.fav;fav.setAttribute('aria-pressed',String(P.fav));list()};
    var tog=viewToggle(function(){return P.view},function(v){P.view=v;try{localStorage.setItem('kloze.pview',v)}catch(e){}list()});
    box.appendChild(h('div',{class:'toolbar'},[q,type,deal,st,cat,sort,fav,tog]));
    var info=h('p',{class:'hint',role:'status'});box.appendChild(info);
    var ul=h('ul',{class:'gridlist'});box.appendChild(ul);
    var dups={};
    function reindex(){dups={};all.forEach(function(r){var k=dupKey(r);(dups[k]=dups[k]||[]).push(r.id)})}
    reindex();
    function reload(){return K.allListings().then(function(n){all=n;reindex();list();K.refreshCount()})}
    function list(){
      ul.className='gridlist'+(P.view==='list'?' list':'');
      var q2=norm(P.q),rows=all.filter(function(r){
        if(P.type&&r.ptype!==P.type)return false;if(P.deal&&r.deal!==P.deal)return false;if(P.status&&(r.status||'ready')!==P.status)return false;
        if(P.cat&&r.cat!==P.cat)return false;if(P.fav&&!r.fav)return false;
        if(q2){var hay=norm([r.name,r.cat,locText(r),r.high,r.owner,r.ownerPhone,r.source,r.notes].join(' '));if(hay.indexOf(q2)<0)return false}
        return true;
      });
      rows.sort(function(a,b){return P.sort==='price'?(num(a.price)||1e15)-(num(b.price)||1e15):P.sort==='priceD'?(num(b.price)||0)-(num(a.price)||0):P.sort==='name'?String(a.name).localeCompare(String(b.name),'th'):b.updatedAt-a.updatedAt});
      info.textContent='แสดง '+rows.length+' จาก '+all.length+' รายการ';
      clear(ul);
      if(!rows.length){ul.className='';ul.appendChild(h('li',{class:'full'},[all.length?emptyState('props','ไม่พบรายการที่ตรงกับตัวกรอง','ลองล้างคำค้นหาหรือเปลี่ยนตัวกรอง',[h('button',{type:'button',class:'btn',text:'ล้างตัวกรอง',onclick:function(){P.q=P.type=P.deal=P.status=P.cat='';P.fav=false;renderProps()}})])
        :emptyState('props','ยังไม่มีทรัพย์ในคลัง','เริ่มจากสตูดิโอ (ใส่ชื่อและราคา ระบบบันทึกให้เอง) หรือนำเข้าจากไฟล์',[h('button',{type:'button',class:'btn solid',text:'เริ่มที่สตูดิโอ',onclick:function(){K.newInStudio()}}),h('button',{type:'button',class:'btn',text:'นำเข้า',onclick:function(){showView('import')}})])]));return}
      rows.forEach(function(r){ul.appendChild(propCard(r,dups[dupKey(r)].length>1,reload))});
      listAnim(ul);
    }
    list();
  });
}
function propCard(r,isDup,reload){
  var chips=[];if(r.cat)chips.push(chipEl(r.cat));if(isDup)chips.push(chipEl('อาจซ้ำ','warn'));if(r.sourceUrl||r.source)chips.push(chipEl('ที่มา: '+(r.source||'ลิงก์')));
  var st=r.status||'ready';
  return lcard({imgs:r.photos||[],alt:r.name,name:r.name||'(ไม่มีชื่อ)',fav:r.fav,dim:st!=='ready',badge:statusText(r),tone:st==='ready'?'ok':'done',price:priceText(r),meta:[(r.deal==='rent'?'ให้เช่า':'ขาย')+(r.ptype||''),sizeText(r),r.bed?r.bed+' นอน':'',r.bath?r.bath+' น้ำ':''].filter(Boolean).join(' · '),loc:locText(r),chips:chips,
    onFav:function(on){r.fav=on;K.patchListing(r.id,{fav:on},true)},sel:inBasket(r.id),onSel:function(on){toggleBasket(r.id,on)},onOpen:function(){propDrawer(r,reload)},
    actions:[h('button',{type:'button',class:'btn',text:'รายละเอียด',onclick:function(){propDrawer(r,reload)}}),h('button',{type:'button',class:'btn solid',text:'สร้างโบรชัวร์',onclick:function(){K.openInStudio(r)}}),h('button',{type:'button',class:'btn',text:'ลูกค้าที่เหมาะ',onclick:function(){customersForProperty(r)}})]});
}
function propDrawer(r,reload){
  var c=h('div',{class:'dcontent'});
  c.appendChild(carousel(r.photos||[],r.name));
  c.appendChild(h('div',{class:'dsum'},[h('div',{class:'gprice',text:priceText(r)}),h('b',{class:'gname',text:r.name}),h('div',{class:'meta',text:metaLine(r)})]));
  var delBox=h('div',{class:'bar'});
  function plain(){clear(delBox);delBox.appendChild(h('button',{type:'button',class:'btn solid',onclick:function(){closeDrawer();K.openInStudio(r)}},[ico('studio',16),' สร้างโบรชัวร์']));delBox.appendChild(h('button',{type:'button',class:'btn',onclick:function(){closeDrawer();customersForProperty(r)}},[ico('customers',16),' ลูกค้าที่เหมาะ']));delBox.appendChild(h('button',{type:'button',class:'btn',onclick:function(){closeDrawer();proposalDrawer({propIds:[r.id]})}},[ico('proposals',16),' เสนอทรัพย์นี้']));delBox.appendChild(h('button',{type:'button',class:'textbtn danger',text:'ลบทรัพย์นี้',onclick:ask}))}
  function ask(){clear(delBox);delBox.appendChild(h('span',{class:'ask',text:'ลบรายการนี้ถาวร?'}));delBox.appendChild(h('button',{type:'button',class:'btn',text:'ลบเลย',onclick:function(){K.deleteListing(r.id).then(function(){closeDrawer();K.toast('ลบทรัพย์แล้ว');reload()})}}));var no=h('button',{type:'button',class:'btn solid',text:'ยกเลิก',onclick:plain});delBox.appendChild(no);no.focus()}
  plain();c.appendChild(delBox);
  c.appendChild(detail(r,function(){closeDrawer();reload()}));
  openDrawer(r.name||'ทรัพย์',c,'props');
}
RENDER.props=renderProps;
