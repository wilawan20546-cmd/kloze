/* ---------- DISCOVER: image-first, authorized feeds and my own inventory ---------- */
var D={q:'',pmin:'',pmax:'',type:'',deal:'',bed:'',bath:'',src:'',set:'feed',fav:false,view:'grid'};
try{D.view=localStorage.getItem('kloze.dview')==='list'?'list':'grid'}catch(e){}
function feedImgs(r){var a=Array.isArray(r.images)?r.images:(r.images?[r.images]:[]);return a.map(safeUrl).filter(Boolean).slice(0,8)}
function feedToInventory(f){
  var now=Date.now(),r=Object.assign({},f);
  ['importedAt','srcName','rights','images'].forEach(function(k){delete r[k]});
  r.sourceUrl=safeUrl(f.sourceUrl||f.url);r.id=uid('l');r.updatedAt=now;r.createdAt=now;r.photos=[];
  r.priceHistory=num(r.price)>0?[{t:now,price:r.price}]:[];
  return K.putMany([r]).then(function(){K.refreshCount();K.toast('บันทึกเข้าทรัพย์ของฉันแล้ว');return r});
}
function renderDiscover(){
  var root=clear($('v-discover')),box=h('div',{class:'vwrap wide'});root.appendChild(box);
  box.appendChild(vhead('discover','ค้นหาทรัพย์','ดูทรัพย์จากแหล่งที่คุณมีสิทธิ์ใช้และนำเข้าเอง หรือจากคลังของคุณ เน้นรูปภาพ ไม่มีข้อมูลจำลองและไม่ดึงข้อมูลจากเว็บอื่นอัตโนมัติ','discover'));
  var sk=skeletons(6);box.appendChild(sk);
  Promise.all([xAll('feed'),K.allListings()]).then(function(ab){
    sk.remove();
    var feed=ab[0],mine=ab[1],haveInv={};mine.forEach(function(r){haveInv[dupKey(r)]=1});
    var srcs={};feed.forEach(function(f){var s=srcs[f.source]=srcs[f.source]||{n:0,t:0};s.n++;s.t=Math.max(s.t,f.importedAt||0)});
    // sources and connection (collapsed once feeds exist)
    var st=h('details',{class:'card status',open:!feed.length},[h('summary',{},[h('b',{text:'แหล่งข้อมูลและการเชื่อมต่อ'}),h('span',{class:'chip '+(feed.length?'ok':'warn'),text:feed.length?Object.keys(srcs).length+' แหล่ง · '+feed.length+' รายการ':'ยังไม่เชื่อมต่อ'})])]);
    if(!feed.length)st.appendChild(h('p',{class:'warnbox',text:'ยังไม่มีแหล่งข้อมูลภายนอกเชื่อมต่อ หน้านี้จะแสดงเฉพาะรายการจากแหล่งที่คุณมีสิทธิ์ใช้และนำเข้าเอง (ฟีด CSV/Excel/JSON หรือ API ของพาร์ตเนอร์) ส่วนคลังของคุณดูได้ที่แท็บ "คลังของฉัน"'}));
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
    imp.appendChild(h('p',{class:'hint',text:'คอลัมน์รูปภาพ (ไม่บังคับ): ใส่ลิงก์รูป https:// หลายรูปคั่นด้วย | หรือเว้นวรรค หัวคอลัมน์ เช่น images, image, รูปภาพ รูปจะถูกโหลดจากเซิร์ฟเวอร์ของแหล่งนั้นโดยตรง ไม่ถูกคัดลอกมาเก็บ'}));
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
    st.appendChild(h('p',{class:'hint',text:'แหล่งตัวอย่างที่ต้องมี API/Partner feed หรือข้อตกลงอนุญาตก่อนจึงจะเชื่อมได้: DDproperty, LivingInsider, Kaidee, FazWaz ยังไม่ได้เชื่อมต่อ และ Kloze ไม่ดึงข้อมูลจากเว็บเหล่านี้โดยการสแกนหน้าเว็บ แผนที่ยังไม่เปิดใช้ เพราะฟีดยังไม่มีพิกัดและยังไม่ได้เชื่อมบริการแผนที่'}));
    box.appendChild(st);
    // set switch: feed / mine
    var setSeg=h('div',{class:'segx',role:'group','aria-label':'แหล่งที่แสดง'});
    [['feed','ฟีดที่เชื่อมต่อ ('+feed.length+')'],['mine','คลังของฉัน ('+mine.length+')']].forEach(function(o){setSeg.appendChild(h('button',{type:'button','aria-pressed':String(D.set===o[0]),text:o[1],onclick:function(){D.set=o[0];Array.prototype.forEach.call(setSeg.children,function(x,i){x.setAttribute('aria-pressed',String(['feed','mine'][i]===o[0]))});list()}}))});
    var q=inp('search','จังหวัด / เขต / ทำเล / ชื่อโครงการ',D.q),pmin=inp('text','ราคาต่ำสุด',D.pmin),pmax=inp('text','ราคาสูงสุด',D.pmax),
      pt=sel([['','ทุกประเภท']].concat(PT.map(function(t){return [t,t]})),D.type),
      bed=inp('number','ไม่ระบุ',D.bed),bath=inp('number','ไม่ระบุ',D.bath),
      src=sel([['','ทุกแหล่ง']].concat(Object.keys(srcs).map(function(s){return [s,s]})),D.src);
    [[q,'ค้นหา'],[pmin,'ราคาต่ำสุด'],[pmax,'ราคาสูงสุด'],[pt,'ประเภท'],[bed,'ห้องนอนอย่างน้อย'],[bath,'ห้องน้ำอย่างน้อย'],[src,'แหล่งข้อมูล']].forEach(function(x){x[0].setAttribute('aria-label',x[1])});
    var favb=h('button',{type:'button',class:'chipbtn','aria-pressed':String(D.fav),title:'รายการโปรด'},[ico('heart',16),h('span',{class:'lbl',text:' โปรด'})]);favb.onclick=function(){D.fav=!D.fav;favb.setAttribute('aria-pressed',String(D.fav));list()};
    var tog=viewToggle(function(){return D.view},function(v){D.view=v;try{localStorage.setItem('kloze.dview',v)}catch(e){}list()});
    var fb=fbar({lead:setSeg,q:q,seg:{aria:'ขายหรือเช่า',opts:[['','ทั้งหมด'],['sale','ขาย'],['rent','เช่า']],get:function(){return D.deal},set:function(v){D.deal=v}},
      panel:[['ราคาต่ำสุด (บาท)',pmin],['ราคาสูงสุด (บาท)',pmax],['ประเภท',pt],['ห้องนอนอย่างน้อย',bed],['ห้องน้ำอย่างน้อย',bath],['แหล่งข้อมูล',src]],extras:[favb,tog],
      panelCount:function(){return (D.pmin?1:0)+(D.pmax?1:0)+(D.type?1:0)+(num(D.bed)>0?1:0)+(num(D.bath)>0?1:0)+(D.src?1:0)},
      active:function(){var a=[];
        if(D.q)a.push({label:'ค้นหา: '+D.q,clear:function(){D.q='';q.value=''}});
        if(D.deal)a.push({label:D.deal==='rent'?'เช่า':'ขาย',clear:function(){D.deal=''}});
        if(D.type)a.push({label:'ประเภท: '+D.type,clear:function(){D.type='';pt.value=''}});
        if(D.pmin)a.push({label:'ราคา ≥ '+D.pmin,clear:function(){D.pmin='';pmin.value=''}});
        if(D.pmax)a.push({label:'ราคา ≤ '+D.pmax,clear:function(){D.pmax='';pmax.value=''}});
        if(num(D.bed)>0)a.push({label:'นอน ≥ '+D.bed,clear:function(){D.bed='';bed.value=''}});
        if(num(D.bath)>0)a.push({label:'น้ำ ≥ '+D.bath,clear:function(){D.bath='';bath.value=''}});
        if(D.src)a.push({label:'แหล่ง: '+D.src,clear:function(){D.src='';src.value=''}});
        if(D.fav)a.push({label:'โปรด',clear:function(){D.fav=false;favb.setAttribute('aria-pressed','false')}});
        return a},
      clearAll:function(){D.q=D.pmin=D.pmax=D.type=D.deal=D.bed=D.bath=D.src='';D.fav=false;[q,pmin,pmax,pt,bed,bath,src].forEach(function(x){x.value=''});favb.setAttribute('aria-pressed','false')},
      onChange:function(){list()}});
    [q,pmin,pmax,bed,bath].forEach(function(x){x.addEventListener('input',list)});[pt,src].forEach(function(x){x.addEventListener('change',list)});
    box.appendChild(h('div',{class:'toolbar disc'},[fb.el]));
    var info=fb.info,ul=h('ul',{class:'gridlist'});
    function norm2(r,kind){return {kind:kind,r:r}}
    function list(){
      D.q=q.value;D.pmin=pmin.value;D.pmax=pmax.value;D.type=pt.value;D.bed=bed.value;D.bath=bath.value;D.src=src.value;
      ul.className='gridlist'+(D.view==='list'?' list':'');
      var n=norm(D.q),a=num(D.pmin),b=num(D.pmax),pool=D.set==='mine'?mine.map(function(r){return norm2(r,'mine')}):feed.map(function(r){return norm2(r,'feed')});
      var rows=pool.filter(function(it){
        var r=it.r;
        if(D.type&&r.ptype!==D.type)return false;if(D.deal&&r.deal!==D.deal)return false;if(D.fav&&!r.fav)return false;if(D.src&&it.kind==='feed'&&r.source!==D.src)return false;
        var p=num(r.price);if(a>0&&!(p>=a))return false;if(b>0&&!(p<=b))return false;
        if(num(D.bed)>0&&!(num(r.bed)>=num(D.bed)))return false;if(num(D.bath)>0&&!(num(r.bath)>=num(D.bath)))return false;
        if(n&&norm([r.name,r.prov,r.dist,r.area,r.high].join(' ')).indexOf(n)<0)return false;return true;
      });
      rows.sort(function(x,y){return (Date.parse(y.r.posted)||y.r.importedAt||y.r.updatedAt||0)-(Date.parse(x.r.posted)||x.r.importedAt||x.r.updatedAt||0)});
      info.textContent=(D.set==='mine'?'แสดง '+rows.length+' จาก '+mine.length+' รายการในคลังของคุณ':(feed.length?'แสดง '+rows.length+' จาก '+feed.length+' รายการในฟีดที่นำเข้า':''));
      fb.refresh();clear(ul);
      if(!rows.length){ul.className='';
        ul.appendChild(h('li',{class:'full'},[(D.set==='feed'&&!feed.length)?emptyState('discover','ยังไม่มีฟีดที่เชื่อมต่อ','เชื่อมต่อไฟล์หรือฟีดที่คุณมีสิทธิ์ใช้ได้ที่ด้านบน หรือดูทรัพย์ในคลังของคุณ',[h('button',{type:'button',class:'btn solid',text:'ดูคลังของฉัน',onclick:function(){setSeg.lastChild.click()}})]):(D.set==='mine'&&!mine.length)?emptyState('props','คลังยังว่าง','เพิ่มทรัพย์ในสตูดิโอหรือนำเข้าจากไฟล์',[h('button',{type:'button',class:'btn solid',text:'เริ่มที่สตูดิโอ',onclick:function(){K.newInStudio()}})]):emptyFiltered('discover',fb.labels(),[h('button',{type:'button',class:'btn solid',text:'ล้างตัวกรอง',onclick:function(){fb.clearAll();list()}}),D.set==='feed'&&mine.length?h('button',{type:'button',class:'btn',text:'ดูคลังของฉัน',onclick:function(){setSeg.lastChild.click()}}):null],'ลองขยายช่วงราคา ลดจำนวนห้อง หรือเปลี่ยนแหล่งที่แสดง')]));return}
      rows.slice(0,120).forEach(function(it){ul.appendChild(it.kind==='mine'?dcardMine(it.r):dcardFeed(it.r))});
      if(rows.length>120)ul.appendChild(h('li',{class:'full'},[h('p',{class:'hint',text:'แสดง 120 รายการแรก ใช้ตัวกรองเพื่อจำกัดผล'})]));
      listAnim(ul);
    }
    function dcardMine(r){
      return lcard({imgs:r.photos||[],alt:r.name,name:r.name,fav:r.fav,src:'คลังของฉัน',price:priceText(r),deal:r.deal,ptype:r.ptype,size:sizeText(r),bed:r.bed,bath:r.bath,loc:locText(r),
        onFav:function(on){r.fav=on;K.patchListing(r.id,{fav:on},true)},onOpen:function(){quick(r,'mine')},
        actions:[h('button',{type:'button',class:'btn',text:'ดูด่วน',onclick:function(){quick(r,'mine')}}),h('button',{type:'button',class:'btn solid',text:'สร้างโบรชัวร์',onclick:function(){K.openInStudio(r)}})]});
    }
    function dcardFeed(r){
      var u=safeUrl(r.sourceUrl||r.url),chips=[];
      if(haveInv[dupKey(r)])chips.push(chipEl('อยู่ในคลังของคุณแล้ว','ok'));
      chips.push(chipEl(r.posted?'ลงประกาศ '+(isFinite(Date.parse(r.posted))?dateStr(Date.parse(r.posted)):r.posted):'นำเข้า '+dateStr(r.importedAt)));
      return lcard({imgs:feedImgs(r),alt:r.name,name:r.name,fav:r.fav,src:'แหล่ง: '+r.source,price:priceText(r),deal:r.deal,ptype:r.ptype,size:sizeText(r),bed:r.bed,bath:r.bath,loc:locText(r),chips:chips,
        onFav:function(on){r.fav=on;xPutMany('feed',[r])},onOpen:function(){quick(r,'feed')},
        actions:[h('button',{type:'button',class:'btn',text:'ดูด่วน',onclick:function(){quick(r,'feed')}}),h('button',{type:'button',class:'btn solid',text:'ส่งไปทำโบรชัวร์',onclick:function(){feedToInventory(r).then(function(rec){K.openInStudio(rec)})}})]});
    }
    function quick(r,kind){
      var u=safeUrl(r.sourceUrl||r.url),c=h('div',{class:'dcontent pdr'}),imgs=kind==='mine'?(r.photos||[]):feedImgs(r);
      c.appendChild(carousel(imgs,r.name,r.ptype||'',true));
      if(!imgs.length)c.appendChild(h('p',{class:'hint noimg'},[ico('img',15),' ไม่มีรูปในข้อมูลนี้ ภาพนี้เป็นภาพประกอบ']));
      c.appendChild(psum(r));
      var bar=h('div',{class:'bar dact'});
      if(kind==='mine'){bar.appendChild(h('button',{type:'button',class:'btn solid',onclick:function(){closeDrawer();K.openInStudio(r)}},[ico('studio',16),' สร้างโบรชัวร์']))}
      else{
        bar.appendChild(h('button',{type:'button',class:'btn solid',text:'ส่งไปทำโบรชัวร์',onclick:function(){feedToInventory(r).then(function(rec){closeDrawer();K.openInStudio(rec)})}}));
        bar.appendChild(h('button',{type:'button',class:'btn',text:'บันทึกเข้าคลัง',onclick:function(){feedToInventory(r)}}));
      }
      c.appendChild(bar);
      var A=dsec('pub','eye','ข้อมูลสำหรับลูกค้า','ส่วนนี้ใช้ในโบรชัวร์และข้อเสนอที่ส่งให้ลูกค้า','ลูกค้าเห็นได้');
      A.appendChild(h('div',{class:'kvs'},[kvRow('ประเภท',(r.deal==='rent'?'ให้เช่า ':'ขาย ')+(r.ptype||'')),kvRow('พื้นที่',sizeText(r)),kvRow('ห้องนอน',r.bed),kvRow('ห้องน้ำ',r.bath),kvRow('ทำเล',locText(r))]));
      if(r.high)A.appendChild(h('div',{class:'hl'},[h('h5',{text:'จุดเด่น'}),h('ul',{},String(r.high).split('\n').filter(Boolean).slice(0,9).map(function(x){return h('li',{text:x})}))]));
      c.appendChild(A);
      var B=dsec('priv','lock','ข้อมูลภายในของนายหน้า','ที่มาของข้อมูลนี้ ไว้ตรวจสอบและอ้างอิงเอง','ข้อมูลภายใน');
      B.appendChild(h('div',{class:'kvs'},[kvRow('แหล่ง',kind==='mine'?'คลังของฉัน':r.source),kvRow('ลงประกาศ',r.posted?(isFinite(Date.parse(r.posted))?dateStr(Date.parse(r.posted)):r.posted):''),kvRow('หมวดหมู่',r.cat)]));
      if(kind==='feed'&&u)B.appendChild(h('a',{class:'btn small',href:u,target:'_blank',rel:'noopener noreferrer'},[ico('out',16),' เปิดประกาศต้นฉบับ']));
      c.appendChild(B);
      openDrawer(r.name,c,'discover');
    }
    box.appendChild(info);box.appendChild(ul);list();
  });
}
RENDER.discover=renderDiscover;
