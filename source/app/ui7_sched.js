/* ---------- POST REMINDERS (schedule a post; Kloze reminds you, copies the caption and opens Facebook / TikTok. It never posts for you) ---------- */
(function(){
var KEY='kloze.sched.v1',CH={fb:{name:'Facebook',url:'https://www.facebook.com/'},tt:{name:'TikTok',url:'https://www.tiktok.com/'}};
function load(){try{var a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(function(x){return x&&x.id&&CH[x.ch]&&isFinite(x.at)}):[]}catch(e){return[]}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a.slice(-200)));return true}catch(e){return false}}
function pad(n){return(n<10?'0':'')+n}
function fmt(ms){var d=new Date(ms),mo=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];return d.getDate()+' '+mo[d.getMonth()]+' '+(d.getFullYear()+543)+' เวลา '+pad(d.getHours())+':'+pad(d.getMinutes())+' น.'}
function localInput(ms){var d=new Date(ms);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
function copyText(t){
  return new Promise(function(res){
    var ok=false,a=document.activeElement,x=document.createElement('textarea');x.value=t;x.setAttribute('readonly','');x.style.cssText='position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(x);x.select();try{ok=document.execCommand('copy')}catch(e){}x.remove();if(a&&a.focus)a.focus({preventScroll:true});
    if(ok)return res(true);
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){res(true)},function(){res(false)});else res(false);
  });
}
function openCh(it){
  copyText(it.text).then(function(ok){
    K.toast(ok?'คัดลอกแคปชั่นแล้ว กำลังเปิด '+CH[it.ch].name+' กดวางแล้วโพสต์ได้เลย':'คัดลอกไม่สำเร็จ เปิดรายการในสตูดิโอแล้วคัดลอกเอง');
    try{window.open(CH[it.ch].url,'_blank','noopener,noreferrer')}catch(e){}
  });
}
/* calendar file: gives a reminder on the phone even when Kloze is closed */
function icsEsc(s){return String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
function fold(line){
  var out=[],cur='',bytes=0,enc=window.TextEncoder?new TextEncoder():null;
  Array.from(line).forEach(function(c){var b=enc?enc.encode(c).length:c.length;if(bytes+b>70){out.push(cur);cur=' '+c;bytes=1+b}else{cur+=c;bytes+=b}});
  out.push(cur);return out.join('\r\n');
}
function ics(it){
  var d=new Date(it.at),e=new Date(it.at+15*60000);
  function z(t){return t.getUTCFullYear()+pad(t.getUTCMonth()+1)+pad(t.getUTCDate())+'T'+pad(t.getUTCHours())+pad(t.getUTCMinutes())+'00Z'}
  var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Kloze//Post reminder//TH','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+it.id+'@kloze','DTSTAMP:'+z(new Date()),'DTSTART:'+z(d),'DTEND:'+z(e),
    'SUMMARY:'+icsEsc('โพสต์ขาย '+CH[it.ch].name+(it.title?': '+it.title:'')),
    'DESCRIPTION:'+icsEsc('เปิด Kloze แล้วกด "คัดลอกและเปิด '+CH[it.ch].name+'" หรือวางข้อความนี้:\n\n'+it.text),
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Kloze','TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR'];
  return L.map(fold).join('\r\n')+'\r\n';
}
function download(it){
  var b=new Blob([ics(it)],{type:'text/calendar;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download='kloze-post-'+localInput(it.at).replace(/[-:T]/g,'')+'.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);
}
function setStatus(id,fn){var a=load(),i=a.findIndex(function(x){return x.id===id});if(i<0)return;var r=fn(a[i]);if(r===null)a.splice(i,1);save(a);refresh()}
/* ----- the due-now bar ----- */
var bar=null;
function ensureBar(){if(bar)return bar;bar=document.createElement('div');bar.id='sched-bar';bar.className='sched-bar';bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');bar.hidden=true;document.body.appendChild(bar);return bar}
function renderBar(){
  var b=ensureBar(),now=Date.now(),due=load().filter(function(x){return x.status!=='done'&&x.at<=now}).sort(function(a,c){return a.at-c.at});
  if(!due.length){b.hidden=true;b.textContent='';return}
  var it=due[0];b.textContent='';
  b.appendChild(h('div',{class:'sb-t'},[h('b',{text:'ถึงเวลาโพสต์แล้ว'}),h('span',{text:' '+CH[it.ch].name+(it.title?' · '+it.title:'')+' · ตั้งไว้ '+fmt(it.at)+(due.length>1?' (และอีก '+(due.length-1)+' รายการ)':'')})]));
  b.appendChild(h('div',{class:'sb-b'},[
    h('button',{type:'button',class:'btn solid',text:'คัดลอกและเปิด '+CH[it.ch].name,onclick:function(){openCh(it)}}),
    h('button',{type:'button',class:'btn',text:'เลื่อน 1 ชม.',onclick:function(){setStatus(it.id,function(x){x.at=Date.now()+3600000})}}),
    h('button',{type:'button',class:'btn',text:'โพสต์แล้ว',onclick:function(){setStatus(it.id,function(x){x.status='done'})}}),
    h('button',{type:'button',class:'btn',text:'ลบ',onclick:function(){setStatus(it.id,function(){return null})}})
  ]));
  b.hidden=false;
}
/* ----- the card in the Studio ----- */
var card=null,wrap=null,listEl=null,msgEl=null;
function renderList(){
  if(!listEl)return;listEl.textContent='';
  var a=load().sort(function(x,y){return x.at-y.at}),now=Date.now();
  if(wrap)wrap.hidden=!a.length;
  if(!a.length)return;
  a.forEach(function(it){
    var late=it.status!=='done'&&it.at<=now;
    listEl.appendChild(h('li',{class:'sc-it'+(it.status==='done'?' done':'')+(late?' late':'')},[
      h('div',{class:'sc-m'},[h('b',{text:CH[it.ch].name+(it.title?' · '+it.title:'')}),h('span',{text:fmt(it.at)+(it.status==='done'?' · โพสต์แล้ว':late?' · ถึงเวลาแล้ว':'')})]),
      h('div',{class:'sc-a'},[
        it.status==='done'?null:h('button',{type:'button',class:'btn',text:'คัดลอกและเปิด',onclick:function(){openCh(it)}}),
        it.status==='done'?null:h('button',{type:'button',class:'btn',text:'ปฏิทิน (.ics)',title:'ดาวน์โหลดไฟล์ปฏิทินเพื่อให้โทรศัพท์เตือนแม้ปิด Kloze',onclick:function(){download(it)}}),
        h('button',{type:'button',class:'btn',text:'ลบ',onclick:function(){setStatus(it.id,function(){return null})}})
      ].filter(Boolean))
    ]));
  });
}
function refresh(){renderBar();renderList()}
function build(){
  var anchor=document.querySelector('#sp-caption .quick');if(!anchor||card)return;
  var when=h('input',{type:'datetime-local',id:'sc-when','aria-label':'วันและเวลาที่จะโพสต์'}),sel=h('select',{id:'sc-ch','aria-label':'ช่องทาง'},[h('option',{value:'fb',text:'Facebook (โปรไฟล์ส่วนตัว)'}),h('option',{value:'tt',text:'TikTok (ใช้แคปชั่นนี้เป็นคำบรรยายคลิป)'})]);
  msgEl=h('p',{class:'hint',role:'status'});listEl=h('ul',{class:'sc-list'});
  var t=new Date(Date.now()+3600000);t.setMinutes(0,0,0);when.value=localInput(t.getTime());
  card=h('div',{class:'quick sched'},[
    h('h4',{text:'ตั้งเวลาเตือนโพสต์'}),
    h('div',{class:'sc-f'},[h('label',{for:'sc-when',text:'เวลา'}),when,h('label',{for:'sc-ch',text:'ช่องทาง'}),sel,
      h('button',{type:'button',class:'btn solid',text:'ตั้งเตือน',onclick:function(){
        var cap=document.getElementById('caption'),text=cap?cap.value.trim():'';
        if(!text){msgEl.textContent='สร้างแคปชั่นในสตูดิโอก่อน แล้วค่อยตั้งเวลา';return}
        var ms=new Date(when.value).getTime();if(!isFinite(ms)){msgEl.textContent='เลือกวันและเวลาก่อน';return}
        if(ms<Date.now()-60000){msgEl.textContent='เวลาที่เลือกผ่านไปแล้ว เลือกเวลาใหม่';return}
        var nm=document.getElementById('name'),it={id:'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ch:sel.value,at:ms,title:(nm&&nm.value||'').trim().slice(0,80),text:text,status:'pending',created:Date.now()};
        var a=load();a.push(it);
        if(!save(a)){msgEl.textContent='บันทึกไม่ได้ (พื้นที่เบราว์เซอร์เต็มหรือถูกบล็อก)';return}
        msgEl.textContent='ตั้งเตือนแล้ว: '+CH[it.ch].name+' '+fmt(ms)+' (เก็บข้อความตามที่เห็นตอนนี้)';refresh();
      }})]),
    h('p',{class:'hint',text:'Kloze เตือนเมื่อเปิดแอปอยู่ แล้วคัดลอกแคปชั่นและเปิดช่องทางให้ คุณกดวางและโพสต์เอง ระบบไม่โพสต์แทนคุณ ถ้าอยากให้โทรศัพท์เตือนแม้ปิดแอป ให้ดาวน์โหลดไฟล์ปฏิทิน (.ics) จากรายการ'}),
    msgEl
  ]);
  anchor.parentNode.insertBefore(card,anchor.nextSibling);
  var tabs=document.querySelector('.tabs');
  wrap=h('section',{id:'sched-all',class:'sched-all','aria-label':'โพสต์ที่ตั้งเวลาไว้'},[h('h4',{text:'โพสต์ที่ตั้งเวลาไว้'}),listEl]);
  if(tabs&&tabs.parentNode)tabs.parentNode.insertBefore(wrap,tabs);else anchor.parentNode.appendChild(wrap);
  renderList();
}
function init(){build();refresh();setInterval(renderBar,30000);document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh()});window.addEventListener('storage',function(e){if(e.key===KEY)refresh()})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
