/* ---------- V3 design helpers: icons, illustrations, drawer, motion ---------- */
var REDUCED=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var ICONS={
  dash:'<rect x="3" y="3" width="7" height="9" rx="2.2"/><rect x="14" y="3" width="7" height="5" rx="2.2"/><rect x="14" y="12" width="7" height="9" rx="2.2"/><rect x="3" y="16" width="7" height="5" rx="2.2"/>',
  studio:'<path d="M12 3.2l1.9 5 5 1.9-5 1.9-1.9 5-1.9-5-5-1.9 5-1.9z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  props:'<path d="M3.5 11.2L12 4l8.5 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-4v-5.2h-5v5.2H5A1.5 1.5 0 0 1 3.5 19z"/>',
  discover:'<circle cx="12" cy="12" r="8.6"/><path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
  customers:'<circle cx="9" cy="8.2" r="3.4"/><path d="M2.8 19.8c.6-3.5 3.1-5.3 6.2-5.3s5.6 1.8 6.2 5.3"/><circle cx="17.2" cy="9.2" r="2.5"/><path d="M17.6 14.6c2.3.2 3.8 1.6 4.2 4.4"/>',
  import:'<path d="M12 15.5V4.2m0 0L8 8.2m4-4l4 4"/><path d="M4 14.5v3.3A2.2 2.2 0 0 0 6.2 20h11.6a2.2 2.2 0 0 0 2.2-2.2v-3.3"/>',
  data:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  heart:'<path d="M12 20s-7.5-4.6-9.3-9.2C1.5 7.5 3.6 4.5 6.8 4.5c1.9 0 3.5 1 5.2 3 1.7-2 3.3-3 5.2-3 3.2 0 5.3 3 4.1 6.3C19.5 15.4 12 20 12 20z"/>',
  grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  list:'<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1"/><circle cx="4.8" cy="12" r="1"/><circle cx="4.8" cy="17.5" r="1"/>',
  board:'<rect x="3.5" y="4" width="5.2" height="16" rx="1.8"/><rect x="9.8" y="4" width="5.2" height="10" rx="1.8"/><rect x="16.1" y="4" width="4.4" height="13" rx="1.8"/>',
  left:'<path d="M14.5 5.5L8 12l6.5 6.5"/>',right:'<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  close:'<path d="M6 6l12 12M18 6L6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',
  out:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  pin:'<path d="M12 21s6.5-5.6 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.4 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  proposals:'<path d="M7 3.5h7.5L19 8v11a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14 3.5V8h5M9 13h6M9 16.5h4"/>',
  brand:'<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.8 0-1.2-1-1.5-1-2.6 0-1 .8-1.6 1.8-1.6H17a3.5 3.5 0 0 0 3.5-3.5C20.5 6.7 16.8 3.5 12 3.5z"/><circle cx="8" cy="11" r="1.1"/><circle cx="11.5" cy="7.6" r="1.1"/><circle cx="16" cy="8.4" r="1.1"/>',
  compare:'<rect x="3.5" y="4" width="7" height="16" rx="2"/><rect x="13.5" y="4" width="7" height="16" rx="2"/><path d="M6 9h2M6 13h2M16 9h2M16 13h2"/>',
  coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-.9-1.5-1.4-2.8-1.4-1.6 0-2.7.8-2.7 2 0 3 5.6 1.2 5.6 4.2 0 1.2-1.2 2.1-2.9 2.1-1.4 0-2.5-.6-3-1.6M12 6.4v1.4M12 16.4v1.2"/>',
  check:'<path d="M5 12.5l4.2 4.2L19 7"/>',bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  img:'<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
  deals:'<path d="M3.5 12.5l4-4 3.2 1.6a2 2 0 0 0 1.8 0l2-1 5 4"/><path d="M4 13l4.6 4.6a1.6 1.6 0 0 0 2.3 0l.4-.4M10 18.2a1.6 1.6 0 0 0 2.3 0l.8-.8M13 17.6l1.4-1.4a1.6 1.6 0 0 0 0-2.3L12 11.5"/>',
  match:'<circle cx="9.2" cy="12" r="5.8"/><circle cx="14.8" cy="12" r="5.8"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3.2v3.6M16 3.2v3.6"/>',
  menu:'<path d="M4.5 7h15M4.5 12h15M4.5 17h9"/>',
  user:'<circle cx="12" cy="8.4" r="3.8"/><path d="M4.5 20c.7-4 3.6-6 7.5-6s6.8 2 7.5 6"/>',
  collapse:'<rect x="3.5" y="4" width="17" height="16" rx="3.6"/><path d="M9.5 4v16M15.5 9.5L13 12l2.5 2.5"/>',
  calc:'<rect x="5" y="3.5" width="14" height="17" rx="3.2"/><path d="M8.5 8h7M8.5 12.2h.01M12 12.2h.01M15.5 12.2h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>'
};
/* one icon family: 24px grid, 1.8 stroke, round caps. Closed shapes get a soft same-colour fill (duotone). */
var DUO={dash:1,studio:1,props:1,discover:1,customers:1,proposals:1,brand:1,data:1,coin:1,deals:1,match:1,calendar:1,user:1,calc:1,compare:1,img:1,bell:1,pin:1,collapse:1};
function ico(name,size){
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('width',size||20);s.setAttribute('height',size||20);s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  s.setAttribute('fill',name==='heart'?'currentColor':'none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.8');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
  s.innerHTML=ICONS[name]||'';s.setAttribute('class','ico'+(DUO[name]?' duo':''));return s; // ICONS is static markup written in this file, never user data
}
var MOD={dash:['#CDECE1','#1F6B63','#EDF8F3'],studio:['#FFF1C9','#7A5A00','#FFF9E6'],props:['#D5E6FC','#2F67A8','#EEF5FE'],discover:['#CDECE1','#1F6B63','#EDF8F3'],customers:['#E6DDF8','#5B4795','#F3EFFC'],import:['#D5E6FC','#2F67A8','#EEF5FE'],data:['#CDECE1','#1F6B63','#EDF8F3'],deals:['#FFF1C9','#8F6A00','#FFF8E3'],proposals:['#D5E6FC','#2F67A8','#EEF5FE'],brand:['#E6DDF8','#5B4795','#F3EFFC']};
/* soft isometric illustrations, drawn once as inline SVG (static strings, no user data) */
var defsDone=false;
function ensureDefs(){ // shared gradients live in one always-rendered svg: a display:none view must not own them
  if(defsDone)return;defsDone=true;
  var d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML='<svg width="0" height="0" focusable="false"><defs><linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9F6F0"/><stop offset="1" stop-color="#BFE4D5"/></linearGradient><linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF5D6"/><stop offset="1" stop-color="#FFE8A8"/></linearGradient><linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4F6EE"/><stop offset="1" stop-color="#BFE5D3"/></linearGradient><linearGradient id="gD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6F1FF"/><stop offset="1" stop-color="#BBD6F7"/></linearGradient><linearGradient id="gE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EFE8FB"/><stop offset="1" stop-color="#CFC0EE"/></linearGradient></defs></svg>';document.body.appendChild(d);
}
function illo(kind,cls){
  ensureDefs();var g='';
  var star=function(x,y,s,c){return '<path class="il il-st" d="M'+x+' '+(y-s)+'l'+(s*.28)+' '+(s*.72)+' '+(s*.72)+' '+(s*.28)+'-'+(s*.72)+' '+(s*.28)+'-'+(s*.28)+' '+(s*.72)+'-'+(s*.28)+'-'+(s*.72)+'-'+(s*.72)+'-'+(s*.28)+' '+(s*.72)+'-'+(s*.28)+'z" fill="'+c+'"/>'};
  var tower=function(x,y,w,hh,fill,sideFill,topFill){
    var dx=w*.4,dy=w*.2,s='<g class="il il-tw"><polygon points="'+(x+w)+','+y+' '+(x+w+dx)+','+(y-dy)+' '+(x+w+dx)+','+(y+hh-dy)+' '+(x+w)+','+(y+hh)+'" fill="'+sideFill+'"/><polygon points="'+x+','+y+' '+(x+dx)+','+(y-dy)+' '+(x+w+dx)+','+(y-dy)+' '+(x+w)+','+y+'" fill="'+topFill+'"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="2" fill="'+fill+'"/>';
    var cols=3,rows=Math.floor((hh-14)/22);
    for(var r=0;r<rows;r++)for(var c=0;c<cols;c++)s+='<rect x="'+(x+8+c*((w-16)/cols))+'" y="'+(y+10+r*22)+'" width="'+((w-16)/cols-6)+'" height="12" rx="3" fill="#fff" opacity="'+(((r*3+c)%5===1)?.95:.62)+'"/>';
    return s+'</g>';
  };
  var house=function(x,y,fill,side,roof,roofSide){
    return '<g class="il il-hs"><polygon points="'+(x+70)+','+(y+40)+' '+(x+94)+','+(y+28)+' '+(x+94)+','+(y+98)+' '+(x+70)+','+(y+110)+'" fill="'+side+'"/><rect x="'+x+'" y="'+(y+40)+'" width="70" height="70" rx="3" fill="'+fill+'"/><polygon points="'+(x+35)+','+y+' '+(x+78)+','+(y+40)+' '+(x+102)+','+(y+28)+' '+(x+59)+','+(y-12)+'" fill="'+roofSide+'"/><polygon points="'+(x-8)+','+(y+40)+' '+(x+35)+','+y+' '+(x+78)+','+(y+40)+'" fill="'+roof+'"/><rect x="'+(x+12)+'" y="'+(y+68)+'" width="20" height="42" rx="5" fill="#fff" opacity=".85"/><circle cx="'+(x+27)+'" cy="'+(y+90)+'" r="1.8" fill="#D8C27A"/><rect x="'+(x+42)+'" y="'+(y+62)+'" width="19" height="19" rx="4" fill="#fff" opacity=".7"/></g>';
  };
  var tree=function(x,y,s){return '<g class="il il-tr"><rect x="'+(x-2)+'" y="'+y+'" width="4" height="'+(14*s)+'" rx="2" fill="#B9CDBF"/><circle cx="'+x+'" cy="'+(y-6*s)+'" r="'+(15*s)+'" fill="url(#gC)"/><circle cx="'+(x+9*s)+'" cy="'+(y-1*s)+'" r="'+(10*s)+'" fill="#CBEBDC"/></g>'};
  var body;
  if(kind==='hero'){
    body='<svg viewBox="0 0 380 230" role="img" aria-label="ภาพประกอบอาคารสีพาสเทล">'+g+'<circle class="il il-sun" cx="300" cy="52" r="30" fill="#FFF1C9"/><ellipse cx="190" cy="208" rx="176" ry="13" fill="#2F7F7A" opacity=".10"/><g class="il il-cl" opacity=".95"><rect x="28" y="40" width="68" height="20" rx="10" fill="#fff"/><rect x="48" y="28" width="40" height="20" rx="10" fill="#fff"/></g><g class="il il-cl il-cl2" opacity=".95"><rect x="250" y="96" width="62" height="18" rx="9" fill="#fff"/></g>'+tower(222,48,62,158,'url(#gA)','#9FD6C0','#F1FAF6')+tower(150,98,42,108,'url(#gD)','#A7C7EF','#EEF5FE')+house(40,100,'url(#gB)','#F0D68A','#D9CCF2','#C3B1EA')+tree(24,170,1)+tree(352,176,.9)+star(120,50,9,'#FFF1C9')+star(336,128,7,'#fff')+star(196,36,6,'#E6DDF8')+'</svg>';
  }else if(kind==='props'){
    body='<svg viewBox="0 0 200 150" role="img" aria-label="ภาพประกอบบ้านสีพาสเทล">'+g+'<circle cx="150" cy="38" r="20" fill="#FFF1C9"/><ellipse cx="100" cy="134" rx="84" ry="9" fill="#2F7F7A" opacity=".10"/>'+house(48,44,'url(#gD)','#A7C7EF','#C9DDF8','#B1CDF1')+tree(30,116,.85)+star(160,88,7,'#fff')+star(34,48,6,'#D5E6FC')+'</svg>';
  }else if(kind==='customers'){
    body='<svg viewBox="0 0 200 150" role="img" aria-label="ภาพประกอบลูกค้า">'+g+'<ellipse cx="100" cy="134" rx="84" ry="9" fill="#2F7F7A" opacity=".10"/><circle cx="78" cy="58" r="22" fill="url(#gE)"/><path d="M38 128c2-28 18-42 40-42s38 14 40 42z" fill="url(#gE)"/><circle cx="130" cy="66" r="17" fill="url(#gA)"/><path d="M98 128c2-22 14-34 32-34s30 12 32 34z" fill="url(#gA)"/><path d="M150 30c-4-8-16-4-12 5 3 6 12 11 12 11s9-5 12-11c4-9-8-13-12-5z" transform="translate(-4 -6)" fill="#CFC0EE"/>'+star(40,52,6,'#FFF1C9')+star(170,96,6,'#fff')+'</svg>';
  }else if(kind==='discover'){
    body='<svg viewBox="0 0 200 150" role="img" aria-label="ภาพประกอบการค้นหาทรัพย์">'+g+'<ellipse cx="100" cy="134" rx="84" ry="9" fill="#2F7F7A" opacity=".10"/>'+tower(54,52,44,82,'url(#gC)','#A9D8C1','#EDF8F3')+house(112,66,'url(#gB)','#F0D68A','#D9CCF2','#C3B1EA')+'<circle cx="112" cy="62" r="30" fill="#fff" opacity=".35" stroke="#2F7F7A" stroke-width="6"/><path d="M134 84l22 22" stroke="#2F7F7A" stroke-width="8" stroke-linecap="round"/>'+star(30,48,7,'#FFF1C9')+star(170,40,6,'#fff')+'</svg>';
  }else if(kind==='import'){
    body='<svg viewBox="0 0 200 150" role="img" aria-label="ภาพประกอบการนำเข้าไฟล์">'+g+'<ellipse cx="100" cy="134" rx="84" ry="9" fill="#2F7F7A" opacity=".10"/><rect x="58" y="26" width="76" height="98" rx="10" fill="url(#gD)"/><rect x="70" y="42" width="52" height="7" rx="3.5" fill="#fff" opacity=".9"/><rect x="70" y="58" width="40" height="7" rx="3.5" fill="#fff" opacity=".7"/><rect x="70" y="74" width="48" height="7" rx="3.5" fill="#fff" opacity=".7"/><circle cx="142" cy="96" r="24" fill="url(#gA)"/><path d="M142 106V86m0 0l-8 8m8-8l8 8" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+star(42,50,7,'#FFF1C9')+star(166,40,6,'#E6DDF8')+'</svg>';
  }else{
    body='<svg viewBox="0 0 200 150" role="img" aria-label="ภาพประกอบ">'+g+'<ellipse cx="100" cy="134" rx="84" ry="9" fill="#2F7F7A" opacity=".10"/>'+tower(64,40,50,94,'url(#gA)','#9FD6C0','#F1FAF6')+tree(150,112,1)+star(40,52,7,'#FFF1C9')+star(168,50,6,'#fff')+'</svg>';
  }
  var w=document.createElement('span');w.className='illo'+(cls?' '+cls:'');w.innerHTML=body;return w; // static strings above, no user data
}
function emptyState(kind,title,text,actions){
  return h('div',{class:'empty-state'},[illo(kind),h('b',{text:title}),h('p',{text:text}),actions&&actions.length?h('div',{class:'bar c'},actions):null]);
}
function vhead(view,title,sub,kind,actions){
  var m=MOD[view]||MOD.dash;
  var e=h('header',{class:'vhead',style:'--mc:'+m[0]+';--mi:'+m[1]+';--ms:'+m[2]},[h('div',{class:'vh-t'},[h('span',{class:'vh-ic'},[ico(view==='deals'?'dash':view,22)]),h('div',{},[h('h2',{text:title}),sub?h('p',{text:sub}):null])]),actions&&actions.length?h('div',{class:'bar'},actions):null]);
  if(kind)e.appendChild(illo(kind,'vh-art'));
  return e;
}
/* image with shimmer while it loads; falls back to a pastel placeholder */
function pic(src,alt,cls,ptype){
  var w=h('span',{class:'pic loading'+(cls?' '+cls:'')});
  if(!src){w.className='pic ph'+(cls?' '+cls:'');w.appendChild(ico('img',26));return w}
  var im=new Image();im.alt=alt||'';im.decoding='async';im.loading='lazy';im.referrerPolicy='no-referrer';
  im.onload=function(){w.classList.remove('loading');if(cls==='fit'&&/^(data:image\/|https?:|blob:)/i.test(src))w.style.setProperty('--bgimg','url("'+String(src).replace(/["\\\n\r]/g,encodeURIComponent)+'")')};
  im.onerror=function(){if(ptype!==undefined&&w.parentNode){w.replaceWith(phArt(ptype,alt));return}w.className='pic ph'+(cls?' '+cls:'');clear(w);w.appendChild(ico('img',26))};
  im.src=src;w.appendChild(im);return w;
}
/* scroll-snap carousel with arrows and dots */
function carousel(urls,alt,ptype,fit){
  var wrap=h('div',{class:'car'});
  if(!urls.length){wrap.appendChild(ptype!==undefined?phArt(ptype,alt):pic('',alt));return wrap}
  var track=h('div',{class:'car-t',tabindex:'0','aria-label':'รูปภาพ '+urls.length+' รูป'});
  urls.forEach(function(u,i){track.appendChild(h('div',{class:'car-s'},[pic(u,alt+' รูปที่ '+(i+1),fit?'fit':'',ptype)]))});
  wrap.appendChild(track);
  if(urls.length>1){
    var dots=h('div',{class:'dots','aria-hidden':'true'},urls.map(function(_,i){return h('i',{class:i?'':'on'})}));
    function go(d){track.scrollBy({left:d*track.clientWidth,behavior:REDUCED?'auto':'smooth'})}
    var l=h('button',{type:'button',class:'car-b l','aria-label':'รูปก่อนหน้า',onclick:function(e){e.stopPropagation();go(-1)}},[ico('left',16)]),
        r=h('button',{type:'button',class:'car-b r','aria-label':'รูปถัดไป',onclick:function(e){e.stopPropagation();go(1)}},[ico('right',16)]);
    track.addEventListener('scroll',function(){var i=Math.round(track.scrollLeft/Math.max(1,track.clientWidth));Array.prototype.forEach.call(dots.children,function(d,k){d.className=k===i?'on':''})},{passive:true});
    track.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}});
    wrap.appendChild(l);wrap.appendChild(r);wrap.appendChild(dots);
  }
  return wrap;
}
function skeletons(n,cls){var u=h('div',{class:cls||'gridlist','aria-busy':'true','aria-label':'กำลังโหลด'});for(var i=0;i<n;i++)u.appendChild(h('div',{class:'gcard skel'},[h('div',{class:'sk-m'}),h('div',{class:'sk-b'},[h('i'),h('i'),h('i')])]));return u}
/* slide-over panel: right side on desktop, full width sheet on phones */
var drawerEl=null,drawerBack=null,drawerFocus=null;
function closeDrawer(){
  if(!drawerEl)return;
  var d=drawerEl,b=drawerBack;drawerEl=drawerBack=null;
  d.classList.remove('on');b.classList.remove('on');
  ['views','mainwrap'].forEach(function(id){var e=$(id);if(e)e.inert=false});
  Array.prototype.forEach.call(document.querySelectorAll('.view,main,header.top,footer.appnote'),function(e){e.inert=false});
  setTimeout(function(){d.remove();b.remove()},REDUCED?0:300);
  if(drawerFocus&&document.contains(drawerFocus))drawerFocus.focus();
  document.removeEventListener('keydown',drawerKey);
  if(typeof drawTray==='function')drawTray();
}
function drawerKey(e){if(e.key==='Escape'&&drawerEl){e.preventDefault();closeDrawer()}}
function openDrawer(title,content,view){
  closeDrawer();
  var m=MOD[view]||MOD.dash;drawerFocus=document.activeElement;
  var b=h('div',{class:'dback',onclick:closeDrawer});
  var d=h('aside',{class:'drawer',role:'dialog','aria-modal':'true','aria-label':title,style:'--mc:'+m[0]+';--mi:'+m[1]+';--ms:'+m[2]},[
    h('div',{class:'dhead'},[h('h3',{text:title}),h('button',{type:'button',class:'iconbtn','aria-label':'ปิด',onclick:closeDrawer},[ico('close',20)])]),
    h('div',{class:'dbody'},[content])]);
  document.body.appendChild(b);document.body.appendChild(d);drawerEl=d;drawerBack=b;if(typeof drawTray==='function')drawTray();
  Array.prototype.forEach.call(document.querySelectorAll('.view,main,header.top,footer.appnote,#views'),function(e){e.inert=true});
  requestAnimationFrame(function(){b.classList.add('on');d.classList.add('on');var f=d.querySelector('input,select,textarea,button:not(.iconbtn)');(f||d.querySelector('.iconbtn')).focus({preventScroll:true})});
  document.addEventListener('keydown',drawerKey);
  return d;
}
/* a few pastel specks for a finished action; skipped for reduced motion */
function celebrate(anchor){
  if(REDUCED)return;
  var r=(anchor&&anchor.getBoundingClientRect)?anchor.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/3,width:0,height:0};
  var cx=r.left+r.width/2,cy=r.top+r.height/2,cols=['#CDECE1','#E6DDF8','#FFF1C9','#CDECE1','#D5E6FC','#FFF1C9'];
  var box=h('div',{class:'confetti','aria-hidden':'true'});
  for(var i=0;i<16;i++){
    var a=(Math.PI*2*i)/16+Math.random()*.4,d=44+Math.random()*50,s=h('i',{});
    s.style.cssText='left:'+cx+'px;top:'+cy+'px;background:'+cols[i%cols.length]+';--dx:'+Math.round(Math.cos(a)*d)+'px;--dy:'+Math.round(Math.sin(a)*d-18)+'px;--rt:'+Math.round(Math.random()*240-120)+'deg;animation-delay:'+(i*8)+'ms';
    box.appendChild(s);
  }
  document.body.appendChild(box);setTimeout(function(){box.remove()},1100);
}
