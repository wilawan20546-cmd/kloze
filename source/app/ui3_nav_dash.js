/* ---------- views / navigation ---------- */
var VIEWS=[['dash','ภาพรวม','dash'],['studio','สตูดิโอ','studio'],['props','ทรัพย์ของฉัน','props','props'],['discover','ค้นหาทรัพย์','discover','discover'],['customers','ลูกค้า','customers','customers'],['proposals','ข้อเสนอ','proposals','proposals'],['brand','แบรนด์','brand','brand'],['import','นำเข้า','import','import'],['data','ข้อมูล & สำรอง','data','data']];
FLAGS.dash=1;FLAGS.proposals=1;FLAGS.brand=1;
var RENDER={},cur='dash',nav=$('views'),ind=h('span',{class:'vind','aria-hidden':'true'});
nav.appendChild(ind);
var indPlaced=false;
function moveInd(){
  var b=nav.querySelector('[aria-current="page"]');if(!b||!b.offsetWidth){return}
  if(!indPlaced){indPlaced=true;ind.classList.add('nt');requestAnimationFrame(function(){requestAnimationFrame(function(){ind.classList.remove('nt')})})}
  var side=window.matchMedia('(min-width:1024px)').matches;
  if(side){ // sidebar: the indicator slides vertically behind the active item
    ind.style.width='';ind.style.height=b.offsetHeight+'px';ind.style.transform='translateY('+b.offsetTop+'px)';ind.style.background=MOD[b.dataset.m][0];return;
  }
  ind.style.height='';ind.style.width=b.offsetWidth+'px';ind.style.transform='translateX('+b.offsetLeft+'px)';ind.style.background=MOD[b.dataset.m][0];
}
/* page transition: the view being left fades out as a light ghost while the new one rises in, so there is never an empty frame.
   Fast switching (a second click within 450 ms) skips the ghost and the stagger, and the latest click always wins. */
var navTok=0,navLast=0,ghosts=[];
function dropGhosts(){ghosts.forEach(function(g){try{g.remove()}catch(e){}});ghosts=[]}
function makeGhost(old){
  if(REDUCED||!old||old.hidden||old.id==='v-studio'||old.tagName==='MAIN'||window.scrollY>160)return;
  var r=old.getBoundingClientRect();if(!r.width||!r.height)return;
  var n=old.getElementsByTagName('*').length;if(n>1800)return;
  var g=old.cloneNode(true);g.removeAttribute('id');g.removeAttribute('hidden');
  Array.prototype.forEach.call(g.querySelectorAll('[id]'),function(e){e.removeAttribute('id')});
  Array.prototype.forEach.call(g.querySelectorAll('canvas,textarea,input,select'),function(e){e.setAttribute('tabindex','-1')});
  g.classList.remove('vin');g.classList.add('vghost');g.setAttribute('aria-hidden','true');g.inert=true;
  g.style.cssText='position:absolute;left:'+(r.left+window.scrollX)+'px;top:'+(r.top+window.scrollY)+'px;width:'+r.width+'px;margin:0;pointer-events:none;z-index:30';
  document.body.appendChild(g);ghosts.push(g);
  setTimeout(function(){var i=ghosts.indexOf(g);if(i>=0)ghosts.splice(i,1);try{g.remove()}catch(e){}},130);
}
function go(v){ // every menu entry point: only the newest click is applied
  var t=++navTok;
  return K.flushNow().then(function(){if(t===navTok)showView(v)});
}
function showView(v){
  if(!RENDER[v]&&v!=='studio')v='dash';
  var nowT=Date.now(),fast=nowT-navLast<450;navLast=nowT;navTok++;
  var prev=cur===v?null:(cur==='studio'?document.querySelector('main'):$('v-'+cur));
  dropGhosts();if(prev&&!fast)makeGhost(prev);
  document.body.classList.toggle('fastnav',fast);
  cur=v;closeDrawer();document.body.setAttribute('data-view',v);
  document.querySelector('main').hidden=v!=='studio';
  VIEWS.forEach(function(x){var s=$('v-'+x[0]);if(s)s.hidden=x[0]!==v});
  Array.prototype.forEach.call(nav.querySelectorAll('.vtab'),function(b){b.setAttribute('aria-current',b.dataset.v===v?'page':'false')});
  moveInd();if(typeof syncShell==='function')syncShell(v);
  try{history.replaceState(null,'',v==='dash'?location.pathname+location.search:'#'+v)}catch(e){}
  if(v!=='studio')RENDER[v]();
  var t=v==='studio'?document.querySelector('main'):$('v-'+v);
  if(t){t.classList.remove('vin');void t.offsetWidth;t.classList.add('vin')}
  window.scrollTo({top:0});
  if(typeof drawTray==='function')drawTray();
}
VIEWS.forEach(function(x){
  if(x[3]&&!FLAGS[x[3]])return;
  var m=MOD[x[2]];
  nav.appendChild(h('button',{type:'button',class:'vtab','data-v':x[0],'data-m':x[2],style:'--ci:'+m[1],onclick:function(){go(x[0])}},[ico(x[2],18),h('span',{text:x[1]})]));
});
K.setShowView(showView);
window.addEventListener('resize',moveInd);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(moveInd);
// the header buttons (sample listing, saved listings dialog) act on the Studio, so bring it back first
$('sample').addEventListener('click',function(){showView('studio')});
// autosave confirmation: a small check pops beside the status text
(function(){
  var st=$('save-status');if(!st||!window.MutationObserver)return;
  new MutationObserver(function(){
    var ok=/^บันทึกอัตโนมัติแล้ว/.test(st.textContent);st.classList.toggle('saved',ok);
    if(ok&&!REDUCED){st.classList.remove('pop');void st.offsetWidth;st.classList.add('pop')}
  }).observe(st,{childList:true,characterData:true,subtree:true});
})();

/* ---------- DASHBOARD (real data only) ---------- */
var STAGES=[['new','ใหม่','#CDECE1'],['contact','กำลังติดต่อ','#D5E6FC'],['viewing','นัดชมทรัพย์','#CDECE1'],['nego','เจรจา','#FFF1C9'],['won','ปิดดีล','#FFF1C9'],['hold','พักไว้','#E3ECEE']];
function stageOf(c){return STAGES.filter(function(s){return s[0]===(c.stage||'new')})[0]||STAGES[0]}
var OPEN_CUSTOMER=null;
function sv(tag,a,kids){var e=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.keys(a||{}).forEach(function(k){e.setAttribute(k,a[k])});(kids||[]).forEach(function(c){e.appendChild(c)});return e}
function dayDiff(s){var d=new Date(s+'T00:00:00');if(isNaN(d))return NaN;var t=new Date();t.setHours(0,0,0,0);return Math.round((d-t)/864e5)}
function followInfo(c){
  if(!c.follow)return null;var d=dayDiff(c.follow);if(isNaN(d))return null;
  var txt=d<0?'เลยกำหนด '+(-d)+' วัน':d===0?'วันนี้':d===1?'พรุ่งนี้':dateStr(Date.parse(c.follow+'T00:00:00'));
  return {d:d,txt:txt,late:d<0,soon:d>=0&&d<=2};
}
function bigMoney(v){return v>=1e6?(v/1e6).toLocaleString('en-US',{maximumFractionDigits:1})+' ล้านบาท':money(v)+' บาท'}
function lastBackup(){try{return parseInt(localStorage.getItem('kloze.lastBackup'),10)||0}catch(e){return 0}}
/* renderDash lives in ui5_dash.js */

