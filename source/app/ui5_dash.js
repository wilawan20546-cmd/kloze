/* ---------- DASHBOARD V7 (pastel bento; every number and chart comes from the user's real records) ---------- */
function spark(vals,label){
  var W=100,H=30,n=vals.length,mx=Math.max.apply(null,vals.concat([1])),pts=vals.map(function(v,i){return [i*(W/(n-1)),H-3-(v/mx)*(H-9)]});
  var line='M'+pts.map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1)}).join(' L'),area=line+' L'+W+' '+H+' L0 '+H+'Z',last=pts[n-1];
  var s=sv('svg',{viewBox:'0 0 100 30',class:'spark',preserveAspectRatio:'none',role:'img','aria-label':label},[sv('path',{d:area,class:'sp-a'}),sv('path',{d:line,class:'sp-l',pathLength:'1'}),sv('circle',{cx:last[0],cy:last[1],r:'2.4',class:'sp-d'})]);
  return s;
}
function ring(pct,size,label){
  var r=15.5,C=2*Math.PI*r;
  return sv('svg',{viewBox:'0 0 40 40',width:size,height:size,class:'ringc',role:'img','aria-label':label},[sv('circle',{cx:20,cy:20,r:r,fill:'none',class:'rg-b','stroke-width':5}),sv('circle',{cx:20,cy:20,r:r,fill:'none',class:'rg-v','stroke-width':5,'stroke-linecap':'round','stroke-dasharray':C.toFixed(2),'stroke-dashoffset':(C*(1-pct/100)).toFixed(2),transform:'rotate(-90 20 20)',style:'--c:'+C.toFixed(2)})]);
}
function dashSkeleton(){
  function sk(c,hh){return h('div',{class:'bt sk '+c,style:'min-height:'+hh+'px','aria-hidden':'true'},[h('i'),h('i'),h('i')])}
  return h('div',{class:'bento','aria-busy':'true','aria-label':'กำลังโหลดภาพรวม',role:'status'},[sk('hero',250),h('div',{class:'stats-g'},[sk('stat',118),sk('stat',118),sk('stat',118),sk('stat',118)]),sk('qa',96),sk('recent',240),sk('match',240)]);
}
function renderDash(){
  var root=clear($('v-dash')),box=h('div',{class:'bentowrap'});root.appendChild(box);box.appendChild(dashSkeleton());
  Promise.all([K.allListings(),xAll('customers'),xAll('feed')]).then(function(a){
    var L=a[0],Cu=a[1],ct=contact(),now=new Date();
    var ready=L.filter(function(r){return !r.status||r.status==='ready'}),done=L.length-ready.length;
    var value=0;ready.forEach(function(r){if(r.deal==='sale'){var p=num(r.price);if(p>0)value+=p}});
    var greet=now.getHours()<12?'อรุณสวัสดิ์':now.getHours()<17?'สวัสดีตอนบ่าย':'สวัสดีตอนเย็น';
    var dateTxt='';try{dateTxt=now.toLocaleDateString('th-TH',{weekday:'long',day:'numeric',month:'long'})}catch(e){}
    function weekly(arr,key){var wk=[],i;for(i=0;i<8;i++)wk.push(0);arr.forEach(function(r){var t=r[key]||r.updatedAt;if(!t)return;var w=Math.floor((Date.now()-t)/6048e5);if(w>=0&&w<8)wk[7-w]++});return wk}
    var wkL=weekly(L,'createdAt'),wkC=weekly(Cu,'createdAt');
    // follow-up buckets (real dates the user typed on customer cards)
    var open=Cu.filter(function(c){return c.stage!=='won'&&c.stage!=='hold'});
    var fu=open.map(function(c){return {c:c,f:followInfo(c)}}).filter(function(x){return x.f}).sort(function(x,y){return x.f.d-y.f.d});
    var due=fu.filter(function(x){return x.f.d<=0}),late=fu.filter(function(x){return x.f.late}).length,soon=fu.filter(function(x){return x.f.d>=1&&x.f.d<=7});
    // ---- welcome banner
    var paste=h('textarea',{class:'in',rows:'2',placeholder:'วางข้อความทรัพย์จาก LINE ที่นี่ ระบบแยกข้อมูลแล้วพาไปสตูดิโอให้เลย','aria-label':'วางข้อความจาก LINE'});
    var chips=[];
    if(due.length-late>0)chips.push(['วันนี้ติดตาม '+(due.length-late)+' คน','tod']);
    if(late)chips.push(['เลยกำหนด '+late+' คน','late']);
    if(wkL[7])chips.push(['ทรัพย์ใหม่สัปดาห์นี้ '+wkL[7]+' รายการ','new']);
    if(wkC[7])chips.push(['ลูกค้าใหม่สัปดาห์นี้ '+wkC[7]+' คน','new']);
    if(!chips.length&&(L.length||Cu.length))chips.push(['วันนี้ไม่มีงานติดตามค้าง','ok']);
    var hero=h('section',{class:'bt hero'},[h('div',{class:'hero-t'},[h('span',{class:'eyebrow',text:dateTxt}),h('h2',{text:greet+(ct.n?' '+ct.n:'')}),
      h('p',{text:L.length?'วันนี้มีทรัพย์พร้อมเสนอ '+ready.length+' รายการ'+(Cu.length?' และลูกค้า '+Cu.length+' คน':''):'เริ่มจากวางข้อความจาก LINE แล้ว Kloze จะทำโพสต์ โบรชัวร์ และตัวเลขผ่อนให้ในที่เดียว'}),
      chips.length?h('ul',{class:'hchips','aria-label':'สรุปวันนี้'},chips.map(function(c){return h('li',{class:'hc-'+c[1],text:c[0]})})):null,
      h('div',{class:'hero-paste'},[paste,h('button',{type:'button',class:'btn solid',text:'แยกข้อมูลแล้วไปสตูดิโอ',onclick:function(){if(!paste.value.trim()){paste.focus();return}K.pasteLine(paste.value)}})])]),illo('hero','hero-art')]);
    // ---- statistic cards (claymorphism + count-up + mini charts)
    var nSale=L.filter(function(r){return r.deal==='sale'}).length;
    var cnt={};Cu.forEach(function(c){var s=stageOf(c)[0];cnt[s]=(cnt[s]||0)+1});
    var activeDeals=Cu.filter(function(c){return c.stage==='viewing'||c.stage==='nego'});
    function stat(cls,icon,label,num0,fmt,sub,onclick,mini){
      var b=h('b',{text:fmt(num0)});countUp(b,num0,fmt);
      return h('button',{type:'button',class:'bt stat '+cls,onclick:onclick},[clay(icon,46,'st-i'),h('span',{class:'sl',text:label}),b,h('span',{class:'ss',text:sub}),mini||null]);
    }
    var I=function(v){return String(Math.round(v))};
    var pipe=h('span',{class:'mpipe','aria-hidden':'true'},STAGES.filter(function(s){return cnt[s[0]]}).map(function(s){return h('i',{style:'flex:'+cnt[s[0]]+';background:'+s[2]})}));
    var stats=h('div',{class:'stats-g'},[
      stat('s-sky','inventory','ทรัพย์ทั้งหมด',L.length,I,'พร้อมเสนอ '+ready.length+' · ขาย '+nSale+' · เช่า '+(L.length-nSale)+(done?' · ปิดแล้ว '+done:''),function(){showView('props')},L.length?spark(wkL,'ทรัพย์ที่เพิ่มต่อสัปดาห์ 8 สัปดาห์ล่าสุด '+wkL.join(', ')):null),
      stat('s-lav','customers','ลูกค้า',Cu.length,I,Cu.length?'ติดตามอยู่ '+open.length+' คน':'ยังไม่มีลูกค้า',function(){showView('customers')},Cu.length?pipe:null),
      stat('s-butter','finance','มูลค่าทรัพย์ขายที่พร้อมขาย',value,function(v){return v?bigMoney(v):'–'},value?'รวมจากราคาที่ระบุไว้':'ยังไม่มีราคาทรัพย์ขาย',function(){showView('props')},null),
      stat('s-peach','deals','ดีลที่กำลังเดินหน้า',activeDeals.length,I,activeDeals.length?'นัดชม '+(cnt.viewing||0)+' · เจรจา '+(cnt.nego||0):'ยังไม่มีลูกค้าที่นัดชมหรือเจรจา',function(){C.view='board';showView('customers')},null)]);
    // ---- quick actions (clay tiles)
    function qt(icon,label,sub,fn){return h('button',{type:'button',class:'qt',onclick:fn},[clay(icon,52),h('b',{text:label}),h('span',{text:sub})])}
    function openCalc(){showView('studio');setTimeout(function(){var t=$('t-calc');if(t)t.click()},80)}
    var qa=h('section',{class:'bt qa','aria-label':'ทางลัด'},[h('h3',{class:'sr',text:'ทางลัด'}),h('div',{class:'qa-g'},[
      qt('studio','ทรัพย์ใหม่','โพสต์และโบรชัวร์',function(){K.newInStudio()}),
      qt('customers','ลูกค้าใหม่','บันทึกความต้องการ',function(){OPEN_CUSTOMER='new';showView('customers')}),
      qt('import','นำเข้าไฟล์','CSV · Excel · PDF',function(){showView('import')}),
      qt('proposal','ข้อเสนอ','ส่งให้ลูกค้า',function(){showView('proposals')}),
      qt('finance','คิดค่างวด','เครื่องมือการเงิน',openCalc),
      qt('matching','ค้นหาทรัพย์','ฟีดที่เชื่อมต่อ',function(){showView('discover')})])]);
    // ---- recent properties (image first)
    var rec=L.slice(0,5),recT=h('section',{class:'bt recent'},[h('div',{class:'bt-h'},[h('h3',{text:'ทรัพย์ล่าสุด'}),L.length?h('button',{type:'button',class:'textbtn',text:'ดูทั้งหมด',onclick:function(){showView('props')}}):null])]);
    if(!rec.length)recT.appendChild(emptyState('props','ยังไม่มีทรัพย์ในคลัง','ใส่ชื่อและราคาในสตูดิโอ ระบบจะบันทึกให้เอง หรือนำเข้าจากไฟล์',[h('button',{type:'button',class:'btn solid',text:'เริ่มที่สตูดิโอ',onclick:function(){K.newInStudio()}}),h('button',{type:'button',class:'btn',text:'นำเข้าไฟล์',onclick:function(){showView('import')}})]));
    else{var rl=h('ul',{class:'rlist'});rec.forEach(function(r){rl.appendChild(h('li',{},[h('button',{type:'button',class:'rrow',onclick:function(){K.openInStudio(r)}},[pic(r.photos&&r.photos[0],'', 'rth'),h('span',{class:'rt'},[h('b',{text:r.name||'(ไม่มีชื่อ)'}),h('span',{class:'meta',text:metaLine(r)})]),h('span',{class:'chip st-'+(r.status||'ready'),text:statusText(r)})])]))});recT.appendChild(rl)}
    // ---- property matching (real rules from the customers module)
    var mt=Cu.map(function(c){var ms=[];L.forEach(function(r){var m=matchOne(c,r,'inv');if(m)ms.push(m)});ms.sort(function(x,y){return y.score-x.score});return {c:c,ms:ms}}).filter(function(x){return x.ms.length}).sort(function(x,y){return y.ms[0].score-x.ms[0].score||y.ms.length-x.ms.length});
    var mx=Math.max.apply(null,mt.map(function(x){return x.ms[0].score}).concat([1]));
    var matchT=h('section',{class:'bt match'},[h('div',{class:'bt-h'},[h('span',{class:'bt-t'},[clay('matching',30),h('h3',{text:'จับคู่ทรัพย์กับลูกค้า'})]),Cu.length?h('button',{type:'button',class:'textbtn',text:'ลูกค้าทั้งหมด',onclick:function(){showView('customers')}}):null])]);
    if(!Cu.length)matchT.appendChild(h('p',{class:'hint',text:'เพิ่มลูกค้าพร้อมงบและทำเล แล้ว Kloze จะหาทรัพย์ในคลังที่ตรงเงื่อนไขให้'}));
    else if(!mt.length)matchT.appendChild(h('p',{class:'hint',text:'ตอนนี้ยังไม่มีทรัพย์ในคลังที่ตรงกับเงื่อนไขของลูกค้า ลองปรับงบหรือทำเลในการ์ดลูกค้า'}));
    else{matchT.appendChild(h('p',{class:'hint',text:mt.length+' จากลูกค้า '+Cu.length+' คน มีทรัพย์ในคลังที่ตรงเงื่อนไข'}));
      var ml=h('ul',{class:'dmlist'});mt.slice(0,4).forEach(function(x,i){
        var best=x.ms[0],w=Math.max(12,Math.round(best.score/mx*100));
        ml.appendChild(h('li',{},[h('button',{type:'button',class:'mrow',onclick:function(){OPEN_CUSTOMER=x.c.id;showView('customers')}},[avatar(x.c),h('span',{class:'mt'},[h('b',{text:x.c.name}),h('span',{class:'meta',text:'ตรง '+x.ms.length+' ทรัพย์ · ดีที่สุด: '+(best.r.name||'ทรัพย์')}),h('span',{class:'mbar'},[h('i',{style:'--w:'+w+'%;--i:'+i})])])])]))});
      matchT.appendChild(ml)}
    // ---- follow-ups due now / upcoming week
    function fuRow(x){return h('li',{},[h('button',{type:'button',class:'frow'+(x.f.late?' late':''),onclick:function(){OPEN_CUSTOMER=x.c.id;showView('customers')}},[h('span',{class:'fd',text:x.f.txt}),h('b',{text:x.c.name}),h('span',{class:'chip',style:'background:'+stageOf(x.c)[2],text:stageOf(x.c)[1]})])])}
    var fuT=h('section',{class:'bt follow'},[h('div',{class:'bt-h'},[h('h3',{text:'ติดตามลูกค้า'}),Cu.length?h('button',{type:'button',class:'textbtn',text:'ลูกค้าทั้งหมด',onclick:function(){showView('customers')}}):null])]);
    if(!Cu.length)fuT.appendChild(emptyState('customers','ยังไม่มีลูกค้า','บันทึกความต้องการของลูกค้า แล้วให้ Kloze จับคู่ทรัพย์ให้',[h('button',{type:'button',class:'btn solid',text:'เพิ่มลูกค้า',onclick:function(){OPEN_CUSTOMER='new';showView('customers')}})]));
    else if(!due.length)fuT.appendChild(h('p',{class:'hint',text:fu.length?'ไม่มีงานติดตามที่ถึงกำหนดวันนี้':'ยังไม่มีนัดติดตาม ตั้งวันติดตามได้ในการ์ดลูกค้า'}));
    else{var fl=h('ul',{class:'flist'});due.slice(0,5).forEach(function(x){fl.appendChild(fuRow(x))});fuT.appendChild(fl)}
    var days=[],wd=['อา','จ','อ','พ','พฤ','ศ','ส'];
    for(var k=1;k<=7;k++){var dt=new Date(now.getFullYear(),now.getMonth(),now.getDate()+k);days.push({d:k,w:wd[dt.getDay()],n:dt.getDate(),c:soon.filter(function(x){return x.f.d===k}).length})}
    var upT=h('section',{class:'bt upcoming'},[h('div',{class:'bt-h'},[h('span',{class:'bt-t'},[clay('calendar',30),h('h3',{text:'7 วันข้างหน้า'})])]),
      h('ol',{class:'wkstrip','aria-label':'จำนวนนัดติดตามในแต่ละวัน'},days.map(function(d){return h('li',{class:d.c?'has':''},[h('span',{text:d.w}),h('b',{text:String(d.n)}),h('i',{text:d.c?String(d.c):'',title:d.c?d.c+' นัด':''})])}))]);
    if(soon.length){var ul=h('ul',{class:'flist'});soon.slice(0,3).forEach(function(x){ul.appendChild(fuRow(x))});upT.appendChild(ul)}
    else upT.appendChild(h('p',{class:'hint',text:Cu.length?'ยังไม่มีนัดติดตามใน 7 วันข้างหน้า':'นัดติดตามลูกค้าจะแสดงที่นี่'}));
    // ---- active deals
    var byId={};L.forEach(function(r){byId[r.id]=r});
    var dealT=h('section',{class:'bt deals'},[h('div',{class:'bt-h'},[h('span',{class:'bt-t'},[clay('deals',30),h('h3',{text:'ดีลที่กำลังเดินหน้า'})]),activeDeals.length?h('button',{type:'button',class:'textbtn',text:'ดูบอร์ด',onclick:function(){C.view='board';showView('customers')}}):null])]);
    if(!activeDeals.length)dealT.appendChild(h('p',{class:'hint',text:Cu.length?'ยังไม่มีลูกค้าในขั้นนัดชมทรัพย์หรือเจรจา เลื่อนขั้นลูกค้าได้จากหน้าลูกค้า':'ดีลจะแสดงที่นี่เมื่อมีลูกค้าที่กำลังนัดชมหรือเจรจา'}));
    else{var dl=h('ul',{class:'flist dl'});activeDeals.slice(0,4).forEach(function(c){var pr=byId[c.dealProp],dv=num(c.dealValue);
      dl.appendChild(h('li',{},[h('button',{type:'button',class:'frow',onclick:function(){OPEN_CUSTOMER=c.id;showView('customers')}},[h('span',{class:'chip',style:'background:'+stageOf(c)[2],text:stageOf(c)[1]}),h('span',{class:'dt'},[h('b',{text:c.name}),h('span',{class:'meta',text:(pr?pr.name:'ยังไม่ได้เลือกทรัพย์')+(dv>0?' · '+bigMoney(dv):'')})])])]))});dealT.appendChild(dl)}
    // ---- commission summary
    var ctt=commTotals(Cu),commT;
    if(ctt.n){var rp=ctt.mine>0?Math.round(Math.min(100,ctt.received/ctt.mine*100)):0;
      var f1=h('b',{text:bigMoney(ctt.mine)}),f2=h('b',{text:bigMoney(ctt.received)}),f3=h('b',{text:bigMoney(ctt.outstanding)});countUp(f1,ctt.mine,bigMoney);countUp(f2,ctt.received,bigMoney);countUp(f3,ctt.outstanding,bigMoney);
      commT=h('section',{class:'bt cmsum'},[h('div',{class:'bt-h'},[h('span',{class:'bt-t'},[clay('commission',30),h('h3',{text:'คอมมิชชัน'})]),h('button',{type:'button',class:'textbtn',text:'ดูลูกค้า',onclick:function(){showView('customers')}})]),
        h('p',{class:'hint',text:'ส่วนของคุณ จาก '+ctt.n+' ดีลที่กรอกข้อมูลไว้ (ก่อน VAT/ภาษี)'}),
        h('div',{class:'cm-body'},[h('div',{class:'ringw'},[ring(rp,92,'ได้รับแล้ว '+rp+' เปอร์เซ็นต์'),h('span',{class:'rg-t',text:rp+'%'})]),h('div',{class:'cm-fig'},[h('div',{},[h('span',{class:'sl',text:'คาดว่าจะได้'}),f1]),h('div',{},[h('span',{class:'sl',text:'ได้รับแล้ว'}),f2]),h('div',{},[h('span',{class:'sl',text:'ค้างรับ'}),f3])])]),
        h('p',{class:'meta',text:ctt.unpaid?'ดีลที่ยังค้างรับ '+ctt.unpaid+' ราย':'ได้รับครบทุกดีลที่บันทึกไว้'})])}
    else commT=h('section',{class:'bt cmsum'},[h('div',{class:'bt-h'},[h('span',{class:'bt-t'},[clay('commission',30),h('h3',{text:'คอมมิชชัน'})])]),h('p',{class:'hint',text:'ยังไม่มีดีลที่กรอกมูลค่าและค่าคอม เมื่อกรอกในการ์ดลูกค้า ยอดคาดการณ์และยอดค้างรับจะสรุปที่นี่'}),h('button',{type:'button',class:'btn',text:'ไปที่ลูกค้า',onclick:function(){showView('customers')}})]);
    // ---- sales path (every number is a real count, each step opens the module that owns it)
    var props1=lsGet(PROP_KEY,[]);if(!Array.isArray(props1))props1=[];
    var matched=mt.length,won=Cu.filter(function(c){return c.stage==='won'}).length,dueN=Cu.filter(function(c){return c.follow&&c.stage!=='won'&&c.stage!=='hold'}).length,withPhoto=L.filter(function(r){return r.photos&&r.photos.length}).length;
    var FL=[['props','คลังทรัพย์',L.length,'นำเข้า / เพิ่มแล้ว',function(){showView('props')}],['customers','จับคู่ลูกค้า',matched,'ลูกค้าที่มีทรัพย์ตรง',function(){showView('customers')}],['studio','สตูดิโอ',withPhoto,'ทรัพย์ที่มีรูป พร้อมทำโบรชัวร์',function(){showView('props')}],
      ['proposals','ข้อเสนอ',props1.length,props1.filter(function(p){return p.status==='sent'}).length+' ส่งแล้ว',function(){showView('proposals')}],['customers','ติดตาม',dueN,'ลูกค้าที่ตั้งนัดไว้',function(){showView('customers')}],['deals','ปิดดีล',won,'ลูกค้าที่ปิดได้',function(){C.view='board';showView('customers')}]];
    var flow=h('section',{class:'bt flow','aria-label':'เส้นทางงานขาย'},[h('div',{class:'bt-h'},[h('h3',{text:'เส้นทางงานขายของคุณ'}),h('span',{class:'hint',text:'ตัวเลขจริงจากข้อมูลในเครื่องนี้'})]),
      h('ol',{class:'flow-l'},FL.map(function(x,i){var m=MOD[x[0]]||MOD.dash;return h('li',{},[h('button',{type:'button',class:'fstep',style:'--mc:'+m[0]+';--mi:'+m[1],onclick:x[4]},[h('span',{class:'fn',text:String(i+1)}),h('b',{text:x[1]}),h('span',{class:'fv',text:String(x[2])}),h('span',{class:'meta',text:x[3]})])])}))]);
    // ---- portfolio charts
    var types={};L.forEach(function(r){types[r.ptype||'อื่นๆ']=(types[r.ptype||'อื่นๆ']||0)+1});
    var tkeys=Object.keys(types).sort(function(x,y){return types[y]-types[x]}),tmax=Math.max.apply(null,tkeys.map(function(k){return types[k]}).concat([1]));
    var tcol=['#CDECE1','#D5E6FC','#E6DDF8','#FFDBD2','#F9DCE5','#FFF1C9'];
    var chT=h('section',{class:'bt chart'},[h('h3',{text:'ประเภททรัพย์ในคลัง'})]);
    if(!L.length)chT.appendChild(h('p',{class:'hint',text:'กราฟจะขึ้นเมื่อมีทรัพย์ในคลัง'}));
    else tkeys.forEach(function(k,i){chT.appendChild(h('div',{class:'hbar'},[h('span',{text:k}),h('i',{},[h('u',{style:'--w:'+Math.max(6,Math.round(types[k]/tmax*100))+'%;--i:'+i+';background:'+tcol[i%tcol.length]})]),h('em',{text:String(types[k])})]))});
    var parts=[['พร้อม',ready.length,'#CDECE1'],['ขายแล้ว',L.filter(function(r){return r.status==='sold'}).length,'#FFDBD2'],['ให้เช่าแล้ว',L.filter(function(r){return r.status==='rented'}).length,'#D5E6FC']];
    var chS=h('section',{class:'bt chart'},[h('h3',{text:'สถานะพอร์ต'})]);
    if(!L.length)chS.appendChild(h('p',{class:'hint',text:'ยังไม่มีข้อมูล'}));
    else{
      var C0=2*Math.PI*36,off=0,si=0,dn=sv('svg',{viewBox:'0 0 100 100',class:'donut',role:'img','aria-label':parts.map(function(p){return p[0]+' '+p[1]}).join(' ')},[sv('circle',{cx:50,cy:50,r:36,fill:'none',stroke:'#EDF8F3','stroke-width':14})]);
      parts.forEach(function(p){if(!p[1])return;var len=p[1]/L.length*C0;dn.appendChild(sv('circle',{class:'seg',style:'--i:'+(si++),cx:50,cy:50,r:36,fill:'none',stroke:p[2],'stroke-width':14,'stroke-dasharray':(len-1.5)+' '+(C0-len+1.5),'stroke-dashoffset':-off,transform:'rotate(-90 50 50)','stroke-linecap':'round'}));off+=len});
      dn.appendChild(sv('text',{x:50,y:55,'text-anchor':'middle','font-size':'18','font-weight':'800',fill:'#405C66'},[document.createTextNode(String(L.length))]));
      chS.appendChild(h('div',{class:'donutw'},[dn,h('ul',{class:'legend'},parts.map(function(p){return h('li',{},[h('i',{style:'background:'+p[2]}),p[0]+' '+p[1]])}))]));
    }
    // ---- backup reminder (real: last export time kept on this device)
    var lb=lastBackup(),bk=h('section',{class:'bt bk'+((!lb&&L.length)?' warn':'')},[ico('data',22),h('div',{},[h('b',{text:lb?'สำรองข้อมูลล่าสุด '+dateStr(lb):'ยังไม่เคยสำรองข้อมูล'}),h('p',{text:L.length?'ข้อมูลอยู่ในเบราว์เซอร์เครื่องนี้ ดาวน์โหลดไฟล์สำรองเก็บไว้กันข้อมูลหาย':'เมื่อมีทรัพย์แล้ว อย่าลืมสำรองข้อมูลเป็นระยะ'})]),h('button',{type:'button',class:'btn',text:'ไปสำรองข้อมูล',onclick:function(){showView('data')}})]);
    var grid=h('div',{class:'bento'},[hero,stats,qa,recT,fuT,upT,matchT,dealT,commT,chT,chS,flow,bk]);
    clear(box).appendChild(grid);
    var seq=0;[hero].concat(Array.prototype.slice.call(stats.children),[qa,recT,fuT,upT,matchT,dealT,commT,chT,chS,flow,bk]).forEach(function(e){e.style.setProperty('--d',Math.min(seq++,8)*45+'ms')});
  });
}
RENDER.dash=renderDash;
