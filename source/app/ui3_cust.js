/* ---------- CUSTOMERS: compact list, Kanban board, detail drawer, matching ---------- */
var C={q:'',stage:'',view:'list'};
try{C.view=localStorage.getItem('kloze.cview')==='board'?'board':'list'}catch(e){}
function needText(x){return [x.deal==='rent'?'เช่า':x.deal==='sale'?'ซื้อ':'',x.ptype,(x.bmin||x.bmax)?'งบ '+(x.bmin||'0')+'–'+(x.bmax||'ไม่จำกัด'):'',x.loc?'ทำเล '+x.loc:'',x.bed?'≥'+x.bed+' นอน':'',x.bath?'≥'+x.bath+' น้ำ':'',x.extra].filter(Boolean).join(' · ')}
function stageChip(c){var s=stageOf(c);return h('span',{class:'chip stg',style:'--sc:'+s[2]},[h('i'),s[1]])}
function followChip(c){var f=followInfo(c);if(!f)return null;return h('span',{class:'chip fol'+(f.late?' warn':f.soon?' soon':'')},[ico('bell',13),' '+f.txt])}
function setStage(c,stage,anchor){
  if((c.stage||'new')===stage)return Promise.resolve();
  var rec=Object.assign({},c,{stage:stage,updatedAt:Date.now()});
  return xPutMany('customers',[rec]).then(function(){K.toast('ย้าย '+c.name+' ไป "'+STAGES.filter(function(s){return s[0]===stage})[0][1]+'"');if(stage==='won')celebrate(anchor);return renderCustomers(true)});
}
function renderCustomers(keepScroll){
  var y=window.scrollY,root=clear($('v-customers')),box=h('div',{class:'vwrap wide'});root.appendChild(box);
  box.appendChild(vhead('customers','ลูกค้า & จับคู่ทรัพย์','บันทึกความต้องการ ติดตามผลตามขั้นตอน แล้วให้ Kloze จับคู่กับทรัพย์ในคลัง เก็บในเครื่องนี้เท่านั้น','customers',
    [h('button',{type:'button',class:'btn solid',onclick:function(){customerDrawer(null)}},[ico('plus',16),' เพิ่มลูกค้า'])]));
  var sk=skeletons(3,'gridlist rows');box.appendChild(sk);
  return xAll('customers').then(function(cs){
    sk.remove();
    cs.sort(function(a,b){return b.updatedAt-a.updatedAt});
    var q=inp('search','ค้นหาชื่อ เบอร์ ความต้องการ',C.q);q.setAttribute('aria-label','ค้นหาลูกค้า');q.oninput=function(){C.q=q.value;draw()};
    var sg=sel([['','ทุกขั้นตอน']].concat(STAGES.map(function(s){return [s[0],s[1]]})),C.stage);sg.setAttribute('aria-label','ขั้นตอน');sg.onchange=function(){C.stage=sg.value;draw()};
    var tog=h('div',{class:'vt',role:'group','aria-label':'รูปแบบการแสดงผล'});
    [['list','list','รายการ'],['board','board','บอร์ด']].forEach(function(o){tog.appendChild(h('button',{type:'button','aria-pressed':String(C.view===o[0]),'aria-label':'แสดงแบบ'+o[2],onclick:function(){C.view=o[0];try{localStorage.setItem('kloze.cview',o[0])}catch(e){}Array.prototype.forEach.call(tog.children,function(x,i){x.setAttribute('aria-pressed',String(['list','board'][i]===o[0]))});draw()}},[ico(o[1],18)]))});
    box.appendChild(h('div',{class:'toolbar'},[q,sg,tog]));
    var info=h('p',{class:'hint',role:'status'}),out=h('div',{class:'cout'});box.appendChild(info);box.appendChild(out);
    function match(c){var t=norm([c.name,c.phone,needText(c),c.notes].join(' '));return (!C.q||t.indexOf(norm(C.q))>=0)&&(!C.stage||(c.stage||'new')===C.stage)}
    function draw(){
      var rows=cs.filter(match);info.textContent=cs.length?'แสดง '+rows.length+' จาก '+cs.length+' คน':'';
      clear(out);
      if(!cs.length){out.appendChild(emptyState('customers','ยังไม่มีลูกค้า','เพิ่มลูกค้าคนแรก แล้วลองกดจับคู่ทรัพย์ดู',[h('button',{type:'button',class:'btn solid',text:'เพิ่มลูกค้า',onclick:function(){customerDrawer(null)}})]));return}
      if(!rows.length){out.appendChild(emptyState('customers','ไม่พบลูกค้าที่ตรงกับตัวกรอง','ลองล้างคำค้นหาหรือเปลี่ยนขั้นตอน'));return}
      if(C.view==='board')out.appendChild(board(rows));else out.appendChild(clist(rows));
    }
    draw();
    if(OPEN_CUSTOMER){var oc=OPEN_CUSTOMER;OPEN_CUSTOMER=null;if(oc==='new')customerDrawer(null);else{var f=cs.filter(function(x){return x.id===oc})[0];if(f)customerDrawer(f)}}
    if(keepScroll)window.scrollTo({top:y});
  });
}
function avatar(c){return h('span',{class:'av',text:(String(c.name||'?').replace(/^คุณ/,'').trim().charAt(0)||'?').toUpperCase()})}
function clist(rows){
  var ul=h('ul',{class:'crows'});
  rows.forEach(function(c){
    ul.appendChild(h('li',{},[h('div',{class:'crow',role:'button',tabindex:'0','aria-label':'เปิดรายละเอียด '+c.name,onclick:function(e){if(!e.target.closest('button,select'))customerDrawer(c)},onkeydown:function(e){if((e.key==='Enter'||e.key===' ')&&e.target===e.currentTarget){e.preventDefault();customerDrawer(c)}}},[avatar(c),
      h('div',{class:'cm'},[h('b',{text:c.name}),h('span',{class:'meta',text:[c.phone,needText(c)].filter(Boolean).join(' · ')||'ยังไม่ระบุความต้องการ'})]),
      h('div',{class:'cc'},[stageChip(c),followChip(c)]),
      h('button',{type:'button',class:'btn small',text:'จับคู่',onclick:function(){customerDrawer(c,true)}})])]));
  });
  listAnim(ul);return ul;
}
function board(rows){
  var wrap=h('div',{class:'board'});
  STAGES.forEach(function(s){
    var items=rows.filter(function(c){return stageOf(c)[0]===s[0]});
    var col=h('section',{class:'bcol','aria-label':s[1],style:'--sc:'+s[2]},[h('header',{},[h('i'),h('b',{text:s[1]}),h('em',{text:String(items.length)})])]);
    var body=h('div',{class:'bbody'});col.appendChild(body);
    items.forEach(function(c){
      var sel2=sel(STAGES.map(function(x){return [x[0],x[1]]}),stageOf(c)[0]);sel2.className='mv';sel2.setAttribute('aria-label','ย้าย '+c.name+' ไปขั้นตอน');
      var card=h('article',{class:'kcard',draggable:'true'},[h('div',{class:'kt'},[avatar(c),h('b',{text:c.name})]),h('div',{class:'meta',text:needText(c)||'ยังไม่ระบุความต้องการ'}),h('div',{class:'cc'},[followChip(c)]),
        h('div',{class:'kb'},[h('button',{type:'button',class:'textbtn',text:'เปิด',onclick:function(){customerDrawer(c)}}),sel2])]);
      sel2.onchange=function(){setStage(c,sel2.value,card)};
      card.addEventListener('dragstart',function(e){card.classList.add('dragging');try{e.dataTransfer.setData('text/plain',c.id);e.dataTransfer.effectAllowed='move'}catch(x){}});
      card.addEventListener('dragend',function(){card.classList.remove('dragging');Array.prototype.forEach.call(wrap.querySelectorAll('.over'),function(e){e.classList.remove('over')})});
      body.appendChild(card);
    });
    if(!items.length)body.appendChild(h('p',{class:'bempty',text:'ลากการ์ดมาวางที่นี่'}));
    col.addEventListener('dragover',function(e){e.preventDefault();col.classList.add('over')});
    col.addEventListener('dragleave',function(e){if(!col.contains(e.relatedTarget))col.classList.remove('over')});
    col.addEventListener('drop',function(e){e.preventDefault();col.classList.remove('over');var id='';try{id=e.dataTransfer.getData('text/plain')}catch(x){}var c=rows.filter(function(r){return r.id===id})[0];if(c)setStage(c,s[0],col)});
    wrap.appendChild(col);
  });
  return wrap;
}
function customerDrawer(c,runNow){
  var isNew=!c;c=c||{};
  var nm=inp('text','ชื่อลูกค้า',c.name),ph=inp('tel','เบอร์/LINE',c.phone),deal=sel([['','ขาย/เช่า (ไม่ระบุ)'],['sale','ซื้อ'],['rent','เช่า']],c.deal||''),
    pt=sel([['','ทุกประเภท']].concat(PT.map(function(t){return [t,t]})),c.ptype||''),bmin=inp('text','งบต่ำสุด (บาท)',c.bmin),bmax=inp('text','งบสูงสุด (บาท)',c.bmax),
    loc=inp('text','ทำเล/จังหวัด/โครงการ คั่นด้วยเว้นวรรคหรือ ,',c.loc),bed=inp('number','ห้องนอนอย่างน้อย',c.bed),bath=inp('number','ห้องน้ำอย่างน้อย',c.bath),
    ex=inp('text','ต้องการเพิ่มเติม เช่น ใกล้ BTS, เลี้ยงสัตว์ได้ (คั่นด้วย ,)',c.extra),nt=h('textarea',{class:'in',rows:'2',placeholder:'โน้ตส่วนตัวเกี่ยวกับลูกค้า'}),
    stg=sel(STAGES.map(function(s){return [s[0],s[1]]}),c.stage||'new'),fol=inp('date','',c.follow||'');
  nt.value=c.notes||'';
  var msg=h('p',{class:'hint',role:'status'}),res=h('div',{class:'matches'});
  var cmb=isNew?null:commissionBox(c);
  var form=h('div',{class:'dcontent'},[
    h('div',{class:'grid2'},[field('ชื่อ',nm,true),field('ติดต่อ',ph),field('ขั้นตอน',stg),field('นัดติดตามวันที่',fol)]),
    h('h4',{text:'ความต้องการ'}),
    h('div',{class:'grid2'},[field('ต้องการ',deal),field('ประเภททรัพย์',pt),field('งบต่ำสุด',bmin),field('งบสูงสุด',bmax),field('ทำเล',loc,true),field('ห้องนอน',bed),field('ห้องน้ำ',bath),field('ความต้องการเพิ่มเติม',ex,true),field('โน้ตส่วนตัว',nt,true)]),
    cmb?cmb.el:null,
    h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',text:'บันทึกลูกค้า',onclick:function(){
      if(!nm.value.trim()){msg.textContent='ใส่ชื่อลูกค้าก่อน';nm.focus();return}
      var rec=Object.assign({},c,{id:c.id||uid('c'),name:nm.value.trim(),phone:ph.value.trim(),deal:deal.value,ptype:pt.value,bmin:bmin.value.trim(),bmax:bmax.value.trim(),loc:loc.value.trim(),bed:bed.value,bath:bath.value,extra:ex.value.trim(),notes:nt.value.trim(),stage:stg.value,follow:fol.value,updatedAt:Date.now(),createdAt:c.createdAt||Date.now()},cmb?cmb.read():{});
      var btn=this;xPutMany('customers',[rec]).then(function(){if(isNew)celebrate(btn);closeDrawer();K.toast('บันทึกลูกค้าแล้ว');if(rec.stage==='won'&&c.stage!=='won')celebrate(btn);renderCustomers(true)});
    }})]),msg]);
  if(!isNew){
    form.appendChild(h('h4',{text:'ทรัพย์ที่ตรงเงื่อนไข'}));
    form.appendChild(h('p',{class:'hint',text:'จับคู่จากข้อมูลที่บันทึกล่าสุดของลูกค้าคนนี้ ถ้าเพิ่งแก้เงื่อนไขให้กดบันทึกก่อน'}));
    form.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn',text:'จับคู่ทรัพย์',onclick:function(){runMatch(c,res)}})]));
    form.appendChild(res);
    var delBox=h('div',{class:'bar sep'});
    (function plain(){clear(delBox);delBox.appendChild(h('button',{type:'button',class:'textbtn danger',text:'ลบลูกค้าคนนี้',onclick:ask}))})();
    function ask(){clear(delBox);delBox.appendChild(h('span',{class:'ask',text:'ลบลูกค้า '+c.name+' ถาวร?'}));delBox.appendChild(h('button',{type:'button',class:'btn',text:'ลบเลย',onclick:function(){xDel('customers',c.id).then(function(){closeDrawer();K.toast('ลบลูกค้าแล้ว');renderCustomers(true)})}}));var no=h('button',{type:'button',class:'btn solid',text:'ยกเลิก',onclick:function(){clear(delBox);delBox.appendChild(h('button',{type:'button',class:'textbtn danger',text:'ลบลูกค้าคนนี้',onclick:ask}))}});delBox.appendChild(no);no.focus()}
    form.appendChild(delBox);
  }
  openDrawer(isNew?'เพิ่มลูกค้า':c.name,form,'customers');
  if(runNow&&!isNew)runMatch(c,res);
}
function runMatch(c,res){
  clear(res);res.appendChild(h('p',{class:'hint',text:'กำลังจับคู่…'}));
  Promise.all([K.allListings(),xAll('feed')]).then(function(a){
    var ms=[],have={};a[0].forEach(function(r){have[dupKey(r)]=1;var m=matchOne(c,r,'inv');if(m)ms.push(m)});a[1].forEach(function(r){if(have[dupKey(r)])return;var m=matchOne(c,r,'feed');if(m)ms.push(m)}); // a feed item already saved to the inventory is shown once
    ms.sort(function(x,y){return y.score-x.score||(num(x.r.price)||0)-(num(y.r.price)||0)});
    clear(res);
    if(!ms.length){res.appendChild(emptyState('discover','ยังไม่มีทรัพย์ที่ตรงเงื่อนไข','ในคลัง '+a[0].length+' รายการ และฟีด '+a[1].length+' รายการ ลองขยายงบ ลดเงื่อนไข หรือนำเข้าทรัพย์เพิ่ม'));return}
    ms=ms.slice(0,20);var on={};
    res.appendChild(h('p',{class:'hint',text:'พบ '+ms.length+' รายการที่ตรงเงื่อนไข เรียงตามความตรง เลือกรายการที่จะเสนอลูกค้า'}));
    var ul=h('ul',{class:'mlist'});res.appendChild(ul);
    ms.forEach(function(m,i){
      var cb=h('input',{type:'checkbox','aria-label':'เลือก '+m.r.name});cb.onchange=function(){on[i]=cb.checked};
      var th=pic(m.r.photos&&m.r.photos[0]||(m.r.images&&m.r.images[0])||'','', 'mth');
      ul.appendChild(h('li',{},[h('label',{class:'chk sel'},[cb]),th,h('div',{class:'pvf'},[h('b',{text:m.r.name}),h('div',{class:'meta',text:metaLine(m.r)+(m.src==='feed'?' · จากฟีด: '+(m.r.source||''):'')}),
        h('div',{class:'chips'},m.why.map(function(w){return h('span',{class:'chip ok',text:w})}).concat(m.soft.map(function(w){return h('span',{class:'chip warn',text:w})}))),
        h('div',{class:'btns'},[m.src==='inv'?h('button',{type:'button',class:'btn',text:'สร้างโบรชัวร์',onclick:function(){closeDrawer();K.openInStudio(m.r)}}):h('button',{type:'button',class:'btn',text:'บันทึกเข้าคลัง + สร้างโบรชัวร์',onclick:function(){feedToInventory(m.r).then(function(rec){closeDrawer();K.openInStudio(rec)})}})])])]));
    });
    var out=h('p',{class:'hint',role:'status'});
    res.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn solid',onclick:function(){var picks=ms.filter(function(m,i){return on[i]});if(!picks.length){out.textContent='เลือกอย่างน้อย 1 รายการก่อน';return}
      var inv=picks.filter(function(m){return m.src==='inv'}),feed=picks.filter(function(m){return m.src==='feed'});
      Promise.all(feed.map(function(m){return feedToInventory(m.r)})).then(function(added){var ids=inv.map(function(m){return m.r.id}).concat(added.map(function(r){return r.id}));closeDrawer();proposalDrawer({custId:c.id,propIds:ids})})}},[ico('proposals',16),' สร้างข้อเสนอจากที่เลือก']),h('button',{type:'button',class:'btn',text:'คัดลอกข้อความเสนอลูกค้า',onclick:function(){
      var picks=ms.filter(function(m,i){return on[i]});if(!picks.length){out.textContent='เลือกอย่างน้อย 1 รายการก่อน';return}
      var t=proposalText(c,picks),btn=this;
      (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){celebrate(btn);out.textContent='คัดลอกข้อความเสนอ '+picks.length+' รายการแล้ว วางใน LINE ได้เลย'},function(){out.textContent='คัดลอกอัตโนมัติไม่ได้ ข้อความอยู่ด้านล่าง';res.appendChild(h('textarea',{class:'in',rows:'8',readonly:true,value:t}))});
    }})]));
    res.appendChild(out);
  });
}
RENDER.customers=renderCustomers;
