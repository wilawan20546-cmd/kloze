(function(){'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var CFG=window.KLOZE_SITE||{};

/* returning visitor (data already in this browser): offer a way back, never force it unless the owner flips autoOpenApp */
(function(){
  var has=false;try{['proagent.contact.v1','kloze.flags','kloze.brand.v1','kloze.proposals.v1'].forEach(function(k){if(localStorage.getItem(k)!==null)has=true})}catch(e){}
  if(!has)return;
  if(CFG.autoOpenApp&&!/[?&]site\b/.test(location.search)){location.replace('/app/');return}
  var b=$('#back-note');if(b)b.hidden=false;
})();

/* nav */
(function(){
  var nav=$('#nav'),t=$('#nav-toggle');if(!nav||!t)return;
  function set(o){nav.classList.toggle('open',o);t.setAttribute('aria-expanded',String(o));t.setAttribute('aria-label',o?'ปิดเมนู':'เปิดเมนู')}
  t.addEventListener('click',function(){set(!nav.classList.contains('open'))});
  $$('#nav-links a').forEach(function(a){a.addEventListener('click',function(){set(false)})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){set(false);t.focus()}});
})();

/* hero: one orchestrated sequence (scene, note, post typed line by line, payment chip) + pointer parallax */
(function(){
  var st=$('#stage');if(!st)return;
  var lines=$$('#hero-post span');
  if(!RM){lines.forEach(function(l){l.style.visibility='hidden'})}
  function run(){
    st.classList.add('go');
    if(RM)return;
    var i=0;setTimeout(function(){var iv=setInterval(function(){if(i<lines.length){lines[i].style.visibility='visible';i++}else clearInterval(iv)},70)},1900);
  }
  (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(function(){requestAnimationFrame(run)});
  setTimeout(function(){if(!st.classList.contains('go'))run()},1200);
  if(RM||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
  var kids=$$('[data-depth]',st),raf=0;
  document.querySelector('.hero').addEventListener('pointermove',function(e){
    if(innerWidth<1021)return;var r=st.getBoundingClientRect();
    var nx=((e.clientX-r.left)/r.width-.5)*2,ny=((e.clientY-r.top)/r.height-.5)*2;
    cancelAnimationFrame(raf);raf=requestAnimationFrame(function(){kids.forEach(function(k){var d=+k.getAttribute('data-depth');k.style.setProperty('--px',(-nx*d).toFixed(1)+'px');k.style.setProperty('--py',(-ny*d*.7).toFixed(1)+'px')})});
  });
  document.querySelector('.hero').addEventListener('pointerleave',function(){kids.forEach(function(k){k.style.setProperty('--px','0px');k.style.setProperty('--py','0px')})});
})();

/* hero headline, second line: soft fade + slide through the phrases (all phrases share one grid cell, so layout never moves) */
(function(){
  var items=$$('#rot .rot-i');if(items.length<2||RM)return;
  var cur=0,paused=false,hero=$('.hero');
  function show(n){
    var a=items[cur],b=items[n];
    a.classList.remove('on');a.classList.add('out');a.setAttribute('aria-hidden','true');
    b.classList.remove('out');b.classList.add('on');b.setAttribute('aria-hidden','false');
    setTimeout(function(){a.classList.remove('out')},560);
    cur=n;
  }
  setInterval(function(){if(paused||document.hidden)return;show((cur+1)%items.length)},3800);
  var h1=$('.hero h1');
  ['mouseenter','focusin'].forEach(function(e){h1.addEventListener(e,function(){paused=true})});
  ['mouseleave','focusout'].forEach(function(e){h1.addEventListener(e,function(){paused=false})});
})();

/* showcase: real screenshots, tabs + device switch */
(function(){
  var DESK=[['dash','ภาพรวม','/site/img/d_dash.webp','ภาพรวม: จำนวนทรัพย์ ลูกค้า และเส้นทางงานขายหกขั้นตอน'],
    ['studio','สตูดิโอ','/site/img/d_studio_post.webp','สตูดิโอ: วางโน้ตแล้วได้แคปชันโพสต์หลายสไตล์ พร้อมยอดผ่อนประมาณ'],
    ['props','ทรัพย์','/site/img/d_props.webp','ทรัพย์ของฉัน: คลังทรัพย์แบบการ์ด ค้นหา กรอง และเลือกเพื่อเทียบหรือทำข้อเสนอ'],
    ['cust','ลูกค้า','/site/img/d_board.webp','ลูกค้า: บอร์ดสถานะตั้งแต่ใหม่จนถึงปิดดีล พร้อมวันนัดติดตาม'],
    ['cmp','เทียบทรัพย์','/site/img/d_compare.webp','เทียบทรัพย์: ราคา ราคาต่อ ตร.ม. ค่างวด และผลตอบแทนค่าเช่า ถ้าไม่มีข้อมูลจะบอกตรงๆ ว่าไม่มีข้อมูล'],
    ['brand','แบรนด์','/site/img/d_brand.webp','แบรนด์: สี โลโก้ ลายน้ำ และข้อมูลติดต่อ ใช้ร่วมกันทั้งโบรชัวร์และข้อเสนอ']];
  var MOB=[['dash','ภาพรวม','/site/img/m_dash.webp','ภาพรวมบนมือถือ'],['props','ทรัพย์','/site/img/m_props.webp','ทรัพย์ของฉันบนมือถือ'],['cust','ลูกค้า','/site/img/m_customers.webp','ลูกค้าบนมือถือ'],
    ['cmp','เทียบทรัพย์','/site/img/m_compare.webp','เทียบทรัพย์บนมือถือ เลื่อนตารางดูได้'],['brand','แบรนด์','/site/img/m_brand.webp','แบรนด์บนมือถือ']];
  var tabs=$('#show-tabs'),stage=$('#show-stage'),cap=$('#show-cap'),dev='d',cur=0;
  if(!tabs)return;
  var S={d:{shots:$('#shots-d'),list:DESK,frame:$('#frame-d')},m:{shots:$('#shots-m'),list:MOB,frame:$('#frame-m')}};
  ['d','m'].forEach(function(k){S[k].list.forEach(function(it,i){var im=new Image();im.src=it[2];im.alt=it[3];im.decoding='async';if(k==='d'){im.width=1600;im.height=1025}else{im.width=780;im.height=1688}if(i>0)im.loading='lazy';if(i===0&&k==='d')im.className='on';S[k].shots.appendChild(im)})});
  function draw(){
    tabs.textContent='';
    S[dev].list.forEach(function(it,i){
      var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.id='st-'+dev+i;b.textContent=it[1];b.setAttribute('aria-selected',String(i===cur));b.tabIndex=i===cur?0:-1;
      b.addEventListener('click',function(){pick(i)});
      b.addEventListener('keydown',function(e){var n=S[dev].list.length,j=-1;if(e.key==='ArrowRight')j=(cur+1)%n;else if(e.key==='ArrowLeft')j=(cur-1+n)%n;if(j>=0){e.preventDefault();pick(j);$('#st-'+dev+j).focus()}});
      tabs.appendChild(b);
    });
    $$('img',S[dev].shots).forEach(function(im,i){im.classList.toggle('on',i===cur)});
    cap.textContent=S[dev].list[cur][3];
  }
  function pick(i){cur=i;draw()}
  $$('#show-device button').forEach(function(b){b.addEventListener('click',function(){
    dev=b.getAttribute('data-d');cur=0;$$('#show-device button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});
    S.d.frame.classList.toggle('hidden',dev!=='d');S.m.frame.classList.toggle('hidden',dev!=='m');stage.setAttribute('data-device',dev);
    $$('img',S[dev].shots).forEach(function(im){im.loading='eager'});draw();
  })});
  draw();
})();

/* demo 1: note -> post (outputs captured from the real app) */
(function(){
  var D=window.KLOZE_DEMO;if(!D||!D.length)return;
  var pk=$('#picker'),note=$('#conv-note'),fields=$('#conv-fields'),post=$('#conv-post'),go=$('#conv-go'),cp=$('#conv-copy'),msg=$('#copy-msg'),cur=0,timers=[];
  function clearT(){timers.forEach(clearTimeout);timers=[]}
  function reset(){clearT();fields.textContent='';post.textContent='กดปุ่ม "แปลงเป็นโพสต์" เพื่อดูผลลัพธ์';post.className='postout empty';cp.disabled=true;msg.textContent=''}
  function select(i){cur=i;$$('button',pk).forEach(function(b,j){b.setAttribute('aria-pressed',String(j===i))});note.textContent=D[i].note;reset()}
  D.forEach(function(d,i){var b=document.createElement('button');b.type='button';b.textContent=d.label;b.setAttribute('aria-pressed','false');b.addEventListener('click',function(){select(i)});pk.appendChild(b)});
  go.addEventListener('click',function(){
    reset();var d=D[cur];
    d.chips.forEach(function(c,i){var s=document.createElement('span');s.textContent=c;fields.appendChild(s);timers.push(setTimeout(function(){s.classList.add('on')},RM?0:i*110))});
    var after=RM?0:d.chips.length*110+150;
    var lines=d.post.split('\n'),n=0;post.className='postout';post.textContent='';
    function step(){n=Math.min(lines.length,n+1);post.textContent=lines.slice(0,n).join('\n');if(n<lines.length)timers.push(setTimeout(step,RM?0:55));else{cp.disabled=false}}
    timers.push(setTimeout(function(){if(RM){post.textContent=d.post;cp.disabled=false}else step()},after));
  });
  cp.addEventListener('click',function(){
    var t=D[cur].post;
    function ok(){msg.textContent='คัดลอกแล้ว'}
    function fb(){var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy')?ok():msg.textContent='คัดลอกอัตโนมัติไม่ได้ เลือกข้อความแล้วคัดลอกเอง'}catch(e){msg.textContent='คัดลอกอัตโนมัติไม่ได้ เลือกข้อความแล้วคัดลอกเอง'}document.body.removeChild(ta)}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb();
  });
  select(0);
})();

/* demo 2: comparison (same formulas as the app's compare drawer) */
(function(){
  var tb=$('#cmp');if(!tb)return;
  var P=[{n:'เดอะลิฟวิ่ง ตัวอย่าง สุขุมวิท 77',price:3590000,size:34.5,unit:'ตร.ม.',bed:1,rent:16000},
         {n:'สวนตัวอย่าง ลาดพร้าว',price:7900000,size:62,unit:'ตร.ว.',bed:4,rent:35000},
         {n:'ทาวน์โฮมตัวอย่าง บางนา',price:4250000,size:22,unit:'ตร.ว.',bed:3,rent:20000}];
  var iR=$('#i-rate'),iY=$('#i-years'),iD=$('#i-down');
  var f=function(n){return Math.round(n).toLocaleString('en-US')};
  function pay(price,rate,yrs,down){var p=price*(1-down/100),r=rate/100/12,n=yrs*12;if(p<=0)return 0;return r===0?p/n:p*r/(1-Math.pow(1+r,-n))}
  function calc(){
    var rate=+iR.value,yrs=+iY.value,down=+iD.value;
    $('#o-rate').textContent=rate+'%';$('#o-years').textContent=yrs+' ปี';$('#o-down').textContent=down+'%';
    var R=P.map(function(p){var sqm=p.unit==='ตร.ว.'?p.size*4:p.size;return{p:p,sqm:sqm,ppsqm:p.price/sqm,m:pay(p.price,rate,yrs,down),y:p.rent*12/p.price*100}});
    var best={price:Math.min.apply(null,R.map(function(r){return r.p.price})),pp:Math.min.apply(null,R.map(function(r){return r.ppsqm})),m:Math.min.apply(null,R.map(function(r){return r.m})),y:Math.max.apply(null,R.map(function(r){return r.y}))};
    function row(label,fn,key,bv){return '<tr><th scope="row">'+label+'</th>'+R.map(function(r){var v=fn(r);return '<td'+(key&&Math.abs(v.cmp-bv)<1e-6?' class="best"':'')+'>'+v.t+(v.s?'<small>'+v.s+'</small>':'')+'</td>'}).join('')+'</tr>'}
    var h='<thead><tr><th></th>'+R.map(function(r){return '<th scope="col">'+r.p.n+'</th>'}).join('')+'</tr></thead><tbody>';
    h+=row('ราคา',function(r){return{t:f(r.p.price)+' บาท',cmp:r.p.price}},1,best.price);
    h+=row('ราคาต่อ ตร.ม.',function(r){return{t:f(r.ppsqm)+' บาท/ตร.ม.',cmp:r.ppsqm,s:r.p.unit==='ตร.ว.'?'แปลงจาก '+r.p.size+' ตร.ว.':''}},1,best.pp);
    h+=row('ขนาด',function(r){return{t:r.p.size+' '+r.p.unit}});
    h+=row('ห้องนอน',function(r){return{t:String(r.p.bed)}});
    h+=row('ค่างวดต่อเดือน (ประมาณ)',function(r){return{t:f(r.m)+' บาท',cmp:r.m}},1,best.m);
    h+=row('ผลตอบแทนค่าเช่า',function(r){return{t:r.y.toFixed(2)+'% ต่อปี',cmp:r.y,s:'ค่าเช่าสมมติ '+f(r.p.rent)+' บาท/เดือน'}},1,best.y);
    tb.innerHTML=h+'</tbody>';
  }
  [iR,iY,iD].forEach(function(i){i.addEventListener('input',calc)});calc();
})();

/* contact: show only channels the owner configured */
(function(){
  var box=$('#contact-btns'),txt=$('#contact-text');if(!box)return;
  var any=false;
  if(CFG.lineUrl&&/^https:\/\//.test(CFG.lineUrl)){var a=document.createElement('a');a.className='btn btn-p btn-s';a.href=CFG.lineUrl;a.rel='noopener';a.target='_blank';a.textContent='ทักผ่าน LINE';box.appendChild(a);any=true}
  if(CFG.email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(CFG.email)){var m=document.createElement('a');m.className='btn btn-s';m.href='mailto:'+CFG.email;m.textContent='ส่งอีเมล';m.style.marginLeft=any?'8px':'0';box.appendChild(m);any=true}
  if(any)txt.textContent='ถามเรื่องการใช้งาน ขอทดลองใช้ หรือส่งความเห็นได้ทางช่องทางด้านล่าง';
})();
})();
