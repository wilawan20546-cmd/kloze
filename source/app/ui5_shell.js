/* ---------- V7 shell: clay icons, motion helpers, tooltip, collapsible sidebar, floating dock, quick add ----------
   Everything here is local (no network, no CDN). Markup strings are static; user text only goes through textContent. */

/* ===== custom pastel 3D "clay" icons (one material, one light source: top-left) ===== */
var CLAYH={mint:['#E6F7F0','#B7E0D0','#4F8F7C'],sky:['#E4EFFE','#BCD5F5','#4F7FB8'],lav:['#F0E9FC','#D3C6F0','#7560B3'],peach:['#FFEAE4','#FFC9BC','#C0705E'],blush:['#FDEAF0','#F4C3D3','#B5627F'],butter:['#FFF8DE','#FBE2A0','#A8801C']};
var CLAYG={
  inventory:['sky',function(c,d){return '<path d="M32 15L48 29v18a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2V29z" fill="'+c+'"/><rect x="28" y="36" width="8" height="13" rx="2.5" fill="'+d+'"/>'}],
  customers:['lav',function(c,d){return '<circle cx="25" cy="26" r="7" fill="'+c+'"/><path d="M12 47c1-9 6-13 13-13s12 4 13 13z" fill="'+c+'"/><circle cx="41.5" cy="27.5" r="5.5" fill="'+d+'" opacity=".9"/><path d="M39 35c7-1 12 3 14 12H42z" fill="'+d+'" opacity=".9"/>'}],
  deals:['peach',function(c,d){return '<circle cx="23" cy="25" r="9.5" fill="'+c+'"/><circle cx="23" cy="25" r="3.6" fill="'+d+'"/><path d="M30 32L48 50M41 43l5-5M46 48l4-4" stroke="'+c+'" stroke-width="5.2" stroke-linecap="round" fill="none"/>'}],
  commission:['mint',function(c,d){return '<path d="M18 38v6c0 3.3 6.3 6 14 6s14-2.7 14-6v-6z" fill="'+c+'"/><ellipse cx="32" cy="38" rx="14" ry="6" fill="'+c+'"/><ellipse cx="32" cy="38" rx="14" ry="6" fill="none" stroke="'+d+'" stroke-width="1.6"/><path d="M18 28v6c0 3.3 6.3 6 14 6s14-2.7 14-6v-6z" fill="'+c+'"/><ellipse cx="32" cy="28" rx="14" ry="6" fill="'+c+'"/><ellipse cx="32" cy="28" rx="14" ry="6" fill="none" stroke="'+d+'" stroke-width="1.6"/><ellipse cx="32" cy="20" rx="14" ry="6" fill="'+c+'"/><ellipse cx="32" cy="20" rx="14" ry="6" fill="none" stroke="'+d+'" stroke-width="1.6"/>'}],
  matching:['blush',function(c,d){return '<circle cx="25" cy="32" r="12.5" fill="'+c+'" opacity=".92"/><circle cx="39" cy="32" r="12.5" fill="'+c+'" opacity=".92"/><path d="M32 21.3a12.5 12.5 0 0 1 0 21.4a12.5 12.5 0 0 1 0-21.4z" fill="'+d+'"/>'}],
  import:['sky',function(c,d){return '<path d="M13 37h9l3 5h14l3-5h9v10a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill="'+c+'"/><path d="M32 13v19M24 25l8 8 8-8" stroke="'+d+'" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'}],
  studio:['butter',function(c,d){return '<path d="M30 13l4.8 13.2L48 31l-13.2 4.8L30 49l-4.8-13.2L12 31l13.2-4.8z" fill="'+c+'"/><path d="M47 13l2 4.6 4.6 2-4.6 2L47 26l-2-4.4-4.6-2 4.6-2z" fill="'+d+'"/>'}],
  proposal:['lav',function(c,d){return '<path d="M20 12h16l11 11v25a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3V15a3 3 0 0 1 3-3z" fill="'+c+'"/><path d="M36 12v11h11" fill="'+d+'" opacity=".55"/><rect x="23" y="32" width="19" height="3.2" rx="1.6" fill="'+d+'"/><rect x="23" y="39" width="13" height="3.2" rx="1.6" fill="'+d+'"/>'}],
  calendar:['peach',function(c,d){return '<rect x="14" y="17" width="36" height="33" rx="8" fill="'+c+'"/><path d="M14 25a8 8 0 0 1 8-8h20a8 8 0 0 1 8 8v2H14z" fill="'+d+'"/><rect x="22" y="11" width="4.4" height="10" rx="2.2" fill="'+c+'"/><rect x="37.6" y="11" width="4.4" height="10" rx="2.2" fill="'+c+'"/><circle cx="23" cy="36" r="2.6" fill="'+d+'"/><circle cx="32" cy="36" r="2.6" fill="'+d+'"/><circle cx="41" cy="36" r="2.6" fill="'+d+'"/><circle cx="23" cy="43.4" r="2.6" fill="'+d+'"/><circle cx="32" cy="43.4" r="2.6" fill="'+d+'"/>'}],
  finance:['mint',function(c,d){var b='';[[24,34],[32,34],[40,34],[24,42],[32,42],[40,42]].forEach(function(p){b+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="2.7" fill="'+d+'"/>'});return '<rect x="17" y="12" width="30" height="40" rx="8" fill="'+c+'"/><rect x="22.5" y="17.5" width="19" height="9" rx="3.2" fill="'+d+'"/>'+b}]
};
var clayDefsDone=false;
function ensureClayDefs(){
  if(clayDefsDone)return;clayDefsDone=true;
  var g='';Object.keys(CLAYH).forEach(function(k){var a=CLAYH[k];g+='<linearGradient id="cl-'+k+'" x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0" stop-color="'+a[0]+'"/><stop offset="1" stop-color="'+a[1]+'"/></linearGradient>'});
  g+='<linearGradient id="cl-shade" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#405C66" stop-opacity="0"/><stop offset="1" stop-color="#405C66" stop-opacity=".16"/></linearGradient>';
  var d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML='<svg width="0" height="0" focusable="false"><defs>'+g+'</defs></svg>';document.body.appendChild(d);
}
function clay(name,size,cls){
  var def=CLAYG[name];if(!def)def=CLAYG.inventory;ensureClayDefs();
  var hue=def[0],H=CLAYH[hue],sh=H[2];
  var body='<svg viewBox="0 0 64 64" width="'+(size||48)+'" height="'+(size||48)+'" aria-hidden="true" focusable="false">'+
    '<ellipse cx="32" cy="58" rx="19" ry="3.6" fill="#405C66" opacity=".13"/>'+
    '<rect x="6" y="5" width="52" height="50" rx="19" fill="url(#cl-'+hue+')"/><rect x="6" y="5" width="52" height="50" rx="19" fill="url(#cl-shade)"/>'+
    '<rect x="6.6" y="5.6" width="50.8" height="48.8" rx="18.4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>'+
    '<ellipse cx="22" cy="13.5" rx="13" ry="5.6" fill="#fff" opacity=".55" transform="rotate(-16 22 13.5)"/>'+
    '<g transform="translate(0 1.8)" opacity=".34">'+def[1](sh,sh)+'</g><g>'+def[1]('#fff',sh)+'</g></svg>';
  var w=document.createElement('span');w.className='clay clay-'+hue+(cls?' '+cls:'');w.innerHTML=body;return w; // static strings only
}

/* ===== number count-up (respects reduced motion) ===== */
function countUp(el,to,fmt,ms){
  fmt=fmt||function(v){return String(Math.round(v))};
  if(REDUCED||!(to>0)||!window.requestAnimationFrame){el.textContent=fmt(to);return}
  var t0=null,dur=ms||(to<20?320:720);el.textContent=fmt(0);
  function step(t){if(t0===null)t0=t;var p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=fmt(to*e);if(p<1)requestAnimationFrame(step);else el.textContent=fmt(to)}
  requestAnimationFrame(step);
}

/* ===== one animated tooltip for sidebar (collapsed) and dock ===== */
var TIP=h('div',{class:'ktip',role:'tooltip','aria-hidden':'true'});TIP.id='ktip';document.body.appendChild(TIP);
function tipShow(el){
  var t=el.getAttribute('data-tip');if(!t)return;TIP.textContent=t;TIP.className='ktip on side-'+(el.getAttribute('data-tip-side')||'top');
  var r=el.getBoundingClientRect(),w=TIP.offsetWidth,hh=TIP.offsetHeight,side=el.getAttribute('data-tip-side')||'top',x,y;
  if(side==='right'){x=r.right+12;y=r.top+(r.height-hh)/2}else{x=r.left+(r.width-w)/2;y=r.top-hh-10}
  x=Math.max(8,Math.min(innerWidth-w-8,x));y=Math.max(8,y);TIP.style.left=x+'px';TIP.style.top=y+'px';
}
function tipHide(){TIP.className='ktip'}
document.addEventListener('mouseover',function(e){var t=e.target.closest&&e.target.closest('[data-tip]');if(t&&(t.getAttribute('data-tip-on')!=='collapsed'||document.body.classList.contains('sb-collapsed')))tipShow(t)});
document.addEventListener('mouseout',function(e){if(e.target.closest&&e.target.closest('[data-tip]'))tipHide()});
document.addEventListener('focusin',function(e){var t=e.target.closest&&e.target.closest('[data-tip]');if(t&&e.target.matches(':focus-visible')&&(t.getAttribute('data-tip-on')!=='collapsed'||document.body.classList.contains('sb-collapsed')))tipShow(t)});
document.addEventListener('focusout',tipHide);
window.addEventListener('scroll',tipHide,{passive:true});

/* ===== collapsible sidebar (desktop) / menu sheet (phones & tablets) ===== */
var DESK=window.matchMedia('(min-width:1024px)');
function sbSaved(){try{return localStorage.getItem('kloze.sidebar')==='collapsed'}catch(e){return false}}
function setCollapsed(on,persist){
  document.body.classList.toggle('sb-collapsed',!!on);
  var b=$('sb-toggle');if(b){b.setAttribute('aria-expanded',on?'false':'true');b.setAttribute('aria-label',on?'ขยายเมนู':'ย่อเมนู');b.setAttribute('data-tip',on?'ขยายเมนู':'ย่อเมนู')}
  if(persist){try{localStorage.setItem('kloze.sidebar',on?'collapsed':'open')}catch(e){}}
  setTimeout(moveInd,20);setTimeout(moveInd,340);setTimeout(moveDock,340);
}
var sbBack=h('div',{class:'sb-back',hidden:'hidden'});document.body.appendChild(sbBack);
var menuOpener=null;
function openMenu(opener){
  if(DESK.matches)return;menuOpener=opener||document.activeElement;nav.classList.add('open');document.body.classList.add('menu-open');sbBack.hidden=false;
  void sbBack.offsetWidth;sbBack.classList.add('on');var c=nav.querySelector('[aria-current="page"]')||nav.querySelector('.vtab');if(c)setTimeout(function(){c.focus()},60);
  var mb=$('menu-btn');if(mb)mb.setAttribute('aria-expanded','true');
}
function closeMenu(back){
  if(!nav.classList.contains('open'))return;nav.classList.remove('open');document.body.classList.remove('menu-open');sbBack.classList.remove('on');
  setTimeout(function(){if(!nav.classList.contains('open'))sbBack.hidden=true},260);
  var mb=$('menu-btn');if(mb)mb.setAttribute('aria-expanded','false');if(back&&menuOpener&&menuOpener.focus)menuOpener.focus();
}
sbBack.addEventListener('click',function(){closeMenu(true)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeMenu(true);closeQuick(true)}});
nav.addEventListener('click',function(e){if(e.target.closest('.vtab'))closeMenu(false)});
(function buildSidebar(){
  // brand head (the header's own <h1> stays for assistive tech; it is hidden visually on desktop)
  var head=h('a',{class:'sb-head',href:'/app/','aria-label':'Kloze ภาพรวม',onclick:function(e){e.preventDefault();go('dash')}},[h('span',{class:'sb-logo'},[h('b',{text:'Kloze'}),h('i',{'aria-hidden':'true'})]),h('span',{class:'sb-tag',text:'Property Closing Studio'})]);
  nav.insertBefore(head,nav.firstChild);
  var sheetT=h('div',{class:'sb-sheet-t'},[h('b',{text:'เมนูทั้งหมด'}),h('button',{type:'button',class:'sb-x','aria-label':'ปิดเมนู',onclick:function(){closeMenu(true)}},[ico('close',18)])]);
  nav.insertBefore(sheetT,head);
  var groups={dash:'งานประจำวัน',brand:'เครื่องมือและข้อมูล'};
  Array.prototype.forEach.call(nav.querySelectorAll('.vtab'),function(b){
    var lab=b.querySelector('span');b.setAttribute('data-tip',lab?lab.textContent:'');b.setAttribute('data-tip-side','right');b.setAttribute('data-tip-on','collapsed');
    var g=groups[b.dataset.v];if(g)nav.insertBefore(h('span',{class:'vgroup',text:g,'aria-hidden':'true'}),b);
  });
  // account + collapse (bottom)
  var av=h('span',{class:'sb-av','aria-hidden':'true'}),nm=h('b',{text:'บัญชีของฉัน'}),sub=h('span',{text:'ข้อมูลอยู่ในเครื่องนี้'});
  var acct=h('a',{class:'sb-acct',href:'/account/'},[av,h('span',{class:'sb-at'},[nm,sub])]);
  acct.setAttribute('data-tip','บัญชีของฉัน');acct.setAttribute('data-tip-side','right');acct.setAttribute('data-tip-on','collapsed');
  var tog=h('button',{type:'button',class:'sb-tog',id:'sb-toggle',onclick:function(){setCollapsed(!document.body.classList.contains('sb-collapsed'),true)}},[ico('collapse',18),h('span',{text:'ย่อเมนู'})]);
  tog.setAttribute('data-tip-side','right');tog.setAttribute('data-tip-on','collapsed');
  var outl=h('a',{class:'sb-out lo-btn',href:'/account/#signout','aria-label':'ออกจากระบบ'});outl.hidden=true;
  outl.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="lo-door" d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><g class="lo-arrow"><path d="M10 12h10"/><path d="M16 8l4 4-4 4"/></g></svg>';
  outl.setAttribute('data-tip','ออกจากระบบ');outl.setAttribute('data-tip-side','top');
  outl.addEventListener('click',function(e){
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    e.preventDefault();outl.classList.add('going');setTimeout(function(){location.assign('/account/#signout')},380);
  });
  var accw=h('div',{class:'sb-accw'},[acct,outl]);
  nav.appendChild(h('div',{class:'sb-foot'},[accw,tog]));
  function fillAcct(){
    var ct=contact(),name=(ct.n||'').trim();clear(av);var url='';try{url=K.avatarUrl()}catch(e){}
    if(url&&url.length>200)av.appendChild(h('img',{src:url,alt:''}));else av.textContent=(name.replace(/^คุณ/,'').charAt(0)||'K').toUpperCase();
    nm.textContent=name||'บัญชีของฉัน';acct.setAttribute('data-tip',name||'บัญชีของฉัน');
  }
  fillAcct();window.addEventListener('storage',fillAcct);document.addEventListener('visibilitychange',function(){if(!document.hidden)fillAcct()});
  // account link reflects the real cloud state; local-only when the cloud is not connected
  if(/^https?:$/.test(location.protocol)){
    var s=document.createElement('script');s.src='/site/online.js';
    s.onload=function(){try{window.KlozeOnline.state().then(function(st){
      if(st.state==='in'){sub.textContent=st.email||'เข้าสู่ระบบอยู่';outl.hidden=false;accw.classList.add('has-out')}
      else if(st.state==='out'){sub.textContent='เข้าสู่ระบบ';acct.href='/login/?next=/account/'}
      else sub.textContent='ข้อมูลอยู่ในเครื่องนี้';
    },function(){})}catch(e){}};
    s.onerror=function(){};document.head.appendChild(s);
  }
  setCollapsed(sbSaved()&&DESK.matches,false);
  DESK.addEventListener&&DESK.addEventListener('change',function(){nav.classList.add('notr');setTimeout(function(){nav.classList.remove('notr')},80);closeMenu(false);setCollapsed(sbSaved()&&DESK.matches,false);moveInd();moveDock()});
})();
// phone/tablet header button that opens the menu sheet
(function(){
  var mb=h('button',{type:'button',class:'btn small menu-btn',id:'menu-btn','aria-label':'เมนูทั้งหมด','aria-expanded':'false','aria-controls':'views',onclick:function(e){nav.classList.contains('open')?closeMenu(true):openMenu(e.currentTarget)}},[ico('menu',18),h('span',{text:'เมนู'})]);
  var ta=document.querySelector('.topact');if(ta)ta.insertBefore(mb,ta.firstChild);
})();

/* ===== floating dock (frequent views + quick add) ===== */
var DOCK=[['dash','ภาพรวม'],['discover','ค้นหา'],['props','ทรัพย์'],['customers','ลูกค้า'],['studio','สตูดิโอ']];
var dockEl=h('nav',{class:'dock','aria-label':'ทางลัดเมนูหลัก'}),dockPill=h('span',{class:'dk-pill','aria-hidden':'true'}),quickEl=null,quickBtn=null;
dockEl.appendChild(dockPill);
DOCK.forEach(function(x){
  if(x[0]!=='studio'&&x[0]!=='dash'&&!RENDER[x[0]])return; // dash renders from ui5_dash.js, loaded right after this file
  var b=h('button',{type:'button',class:'dk','data-v':x[0],'data-tip':x[1],'aria-label':x[1],onclick:function(){closeQuick(false);go(x[0])}},[ico(x[0],22),h('span',{class:'dk-l',text:x[1]})]);
  b.style.setProperty('--ci',(MOD[x[0]]||MOD.dash)[1]);dockEl.appendChild(b);
});
quickBtn=h('button',{type:'button',class:'dk dk-add',id:'dock-add','data-tip':'เพิ่มใหม่','aria-label':'เพิ่มใหม่','aria-haspopup':'menu','aria-expanded':'false',onclick:function(){quickEl&&quickEl.classList.contains('on')?closeQuick(true):openQuick()}},[ico('plus',22),h('span',{class:'dk-l',text:'เพิ่ม'})]);
dockEl.appendChild(h('span',{class:'dk-sep','aria-hidden':'true'}));dockEl.appendChild(quickBtn);
document.body.appendChild(dockEl);
var topAdd=h('button',{type:'button',class:'btn solid top-add',id:'top-add','aria-haspopup':'menu','aria-expanded':'false',onclick:function(){quickEl&&quickEl.classList.contains('on')?closeQuick(true):openQuick()}},[ico('plus',18),h('span',{text:'เพิ่มใหม่'})]);
(function(){var ta=document.querySelector('.topact');if(ta)ta.appendChild(topAdd)})();
function addTrigger(){return DESK.matches?topAdd:quickBtn}
function quickItems(){return [['clay','studio','ทรัพย์ใหม่','พิมพ์หรือวางข้อความจาก LINE',function(){K.newInStudio()}],['clay','customers','ลูกค้าใหม่','บันทึกความต้องการ',function(){OPEN_CUSTOMER='new';showView('customers')}],['clay','import','นำเข้าไฟล์','CSV, Excel, PDF',function(){showView('import')}],['clay','proposal','ข้อเสนอ','ทำข้อเสนอให้ลูกค้า',function(){showView('proposals')}]]}
quickEl=h('div',{class:'qmenu',role:'menu','aria-label':'เพิ่มใหม่'});
quickItems().forEach(function(q,i){
  var it=h('button',{type:'button',class:'q-it',role:'menuitem',onclick:function(){closeQuick(false);var t=++navTok;K.flushNow().then(function(){if(t===navTok)q[4]()})}},[clay(q[1],34),h('span',{class:'q-t'},[h('b',{text:q[2]}),h('span',{text:q[3]})])]);
  it.style.setProperty('--qd',(i*55)+'ms');quickEl.appendChild(it);
});
document.body.appendChild(quickEl);
function openQuick(){
  if(DESK.matches){var tr=topAdd.getBoundingClientRect();quickEl.style.top=Math.round(tr.bottom+8)+'px';quickEl.style.right=Math.max(8,Math.round(innerWidth-tr.right))+'px'}else{quickEl.style.top='';quickEl.style.right=''}
  quickEl.classList.add('on');quickBtn.setAttribute('aria-expanded','true');topAdd.setAttribute('aria-expanded','true');topAdd.classList.add('open');dockEl.classList.add('quick-open');tipHide();
  var f=quickEl.querySelector('.q-it');if(f)setTimeout(function(){f.focus()},50);
}
function closeQuick(back){
  if(!quickEl||!quickEl.classList.contains('on'))return;quickEl.classList.remove('on');quickBtn.setAttribute('aria-expanded','false');topAdd.setAttribute('aria-expanded','false');topAdd.classList.remove('open');dockEl.classList.remove('quick-open');if(back)addTrigger().focus();
}
document.addEventListener('click',function(e){if(quickEl.classList.contains('on')&&!e.target.closest('.qmenu')&&!e.target.closest('#dock-add')&&!e.target.closest('#top-add'))closeQuick(false)});
quickEl.addEventListener('keydown',function(e){
  var its=Array.prototype.slice.call(quickEl.querySelectorAll('.q-it')),i=its.indexOf(document.activeElement);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();its[(i+(e.key==='ArrowDown'?1:-1)+its.length)%its.length].focus()}
});
function moveDock(){
  var b=dockEl.querySelector('.dk[aria-current="page"]');
  if(!b||!b.offsetWidth){dockPill.classList.remove('on');return}
  dockPill.style.width=b.offsetWidth+'px';dockPill.style.transform='translateX('+b.offsetLeft+'px)';dockPill.style.background=(MOD[b.dataset.v]||MOD.dash)[0];dockPill.classList.add('on');
}
/* called from showView: keep the dock in step with the sidebar */
function syncShell(v){
  Array.prototype.forEach.call(dockEl.querySelectorAll('.dk[data-v]'),function(b){b.setAttribute('aria-current',b.dataset.v===v?'page':'false')});
  moveDock();closeQuick(false);closeMenu(false);
}
window.addEventListener('resize',moveDock);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){moveDock();moveInd()});
syncShell(cur);
