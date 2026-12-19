  var OKS=[['สำรอง/กู้คืนข้อมูลเป็นไฟล์ JSON','ข้อมูลทั้งหมดในเครื่องนี้ (ทรัพย์ ลูกค้า ฟีด การตั้งค่า) กู้คืนแบบรวมข้อมูล ไม่ทับของเดิม'],['ข้อมูลอยู่ในเครื่องผู้ใช้เท่านั้น','ยังไม่มีการส่งข้อมูลทรัพย์/ลูกค้าไปเซิร์ฟเวอร์ใด จึงไม่มีข้อมูลของลูกค้าคนอื่นปนกัน (แต่ก็ไม่ซิงก์ข้ามเครื่อง)'],
    ['ข้อเสนอลูกค้า / โปรไฟล์ตัวแทน เป็นไฟล์ HTML','ไม่ใส่ข้อมูลเจ้าของ โน้ตส่วนตัว ประวัติราคา หรือแหล่งที่มา และไม่มีสคริปต์'],['บันทึกข้อผิดพลาดในเครื่อง','เก็บข้อความ error ล่าสุดไว้ในเครื่อง คัดลอกส่งทีมซัพพอร์ตได้ (ด้านล่าง)']];
  var R=[['สมัครสมาชิก / เข้าสู่ระบบ / ฐานข้อมูลคลาวด์ / ลิงก์ข้อเสนอออนไลน์','โค้ดพร้อมแล้ว แต่เจ้าของระบบต้องสร้างโปรเจกต์ Supabase รัน SQL และใส่ URL กับ anon key ในไฟล์ตั้งค่า ดูการ์ด "บัญชีและคลาวด์" ด้านบน'],['ฐานข้อมูลคลาวด์ + แยกข้อมูลตามบัญชี + ซิงก์ข้ามเครื่อง','ต้องมีฐานข้อมูลคลาวด์พร้อม Row Level Security ที่ทดสอบแล้ว ก่อนรับลูกค้าที่จ่ายเงิน'],
    ['ชำระเงิน / แพ็กเกจสมาชิก / ขีดจำกัดการใช้งาน','ต้องเลือกผู้ให้บริการชำระเงินและ backend ตรวจสิทธิ์ ยังไม่เชื่อมต่อ'],['ลิงก์ข้อเสนอ/โปรไฟล์ออนไลน์ + เผยแพร่/ยกเลิกเผยแพร่','ต้องมี backend เก็บและเสิร์ฟหน้า ตอนนี้ส่งเป็นไฟล์แทน'],
    ['นโยบายความเป็นส่วนตัว / เงื่อนไขการใช้งาน / ช่องทางซัพพอร์ต','ต้องเป็นข้อความที่คุณหรือที่ปรึกษากฎหมายรับรอง (PDPA) และช่องทางติดต่อจริง ผมไม่ได้เขียนข้อความทางกฎหมายแทน'],
    ['ติดตามข้อผิดพลาดจากเครื่องผู้ใช้ทุกคน','ต้องมีบริการเช่น Sentry พร้อมบัญชีและความยินยอมผู้ใช้ ตอนนี้มีเฉพาะบันทึกในเครื่อง'],
    ['นำเข้าจากลิงก์ประกาศอัตโนมัติ / แหล่งข้อมูล Discover ภายนอก','ต้องมี backend และสิทธิ์ใช้ข้อมูลจากเจ้าของข้อมูล (ฟีดที่ได้รับอนุญาต หรือ API พาร์ตเนอร์)']];
  var cloudP=h('p',{class:'hint',role:'status',text:'กำลังตรวจสถานะ…'}),cloudBar=h('div',{class:'bar'});
  box.appendChild(h('div',{class:'card'},[h('h3',{text:'บัญชีและคลาวด์'}),cloudP,cloudBar]));
  (function(){function lo(s){return new Promise(function(r,j){var e=document.createElement('script');e.src=s;e.onload=r;e.onerror=function(){j(new Error('x'))};document.head.appendChild(e)})}
    if(!/^https?:$/.test(location.protocol)){cloudP.textContent='ฟีเจอร์บัญชีและคลาวด์ใช้ได้เมื่อเปิด Kloze จากเว็บไซต์ (ไม่ใช่ไฟล์ในเครื่อง) ข้อมูลของคุณยังอยู่ในเครื่องนี้ครบ';return}
    lo('/site/online.js').then(function(){return window.KlozeOnline.state()}).then(function(s){
      if(s.state==='off'){cloudP.textContent='ยังไม่เปิดใช้งาน เจ้าของระบบยังไม่ได้เชื่อมต่อบริการบัญชีและฐานข้อมูล ข้อมูลของคุณยังอยู่ในเครื่องนี้และใช้งานได้ครบตามปกติ';return}
      if(s.state==='out'){cloudP.textContent='เข้าสู่ระบบเพื่อสำรองข้อมูลขึ้นคลาวด์ เผยแพร่ข้อเสนอเป็นลิงก์ และใช้ข้อมูลหลายเครื่อง ข้อมูลในเครื่องนี้ไม่ถูกลบ';cloudBar.appendChild(h('a',{class:'btn solid',href:'/login/?next=/account/',text:'เข้าสู่ระบบ'}));cloudBar.appendChild(h('a',{class:'btn',href:'/register/',text:'สมัครสมาชิก'}));return}
      cloudP.textContent='เข้าสู่ระบบอยู่ในชื่อ '+s.email+' · ย้ายข้อมูลจากเครื่องนี้ขึ้นคลาวด์ จัดการโปรไฟล์ และลบบัญชีได้ที่หน้าบัญชี';cloudBar.appendChild(h('a',{class:'btn solid',href:'/account/',text:'จัดการบัญชีและย้ายข้อมูล'}));
    },function(){cloudP.textContent='ยังไม่เปิดใช้งาน ข้อมูลของคุณยังอยู่ในเครื่องนี้และใช้งานได้ครบตามปกติ'})})();
  box.appendChild(h('div',{class:'card'},[h('h3',{text:'สถานะความพร้อมเชิงพาณิชย์'}),h('p',{class:'hint',text:'ส่วนที่ต้องใช้เซิร์ฟเวอร์หรือบัญชีภายนอก ยังไม่ถูกจำลองในแอป นี่คือสถานะจริง เป้าหมาย Paid Beta 31 ธ.ค. 2569 ต้องผ่านรายการ "ยังไม่เชื่อมต่อ" ด้านล่างก่อนรับเงิน'}),
    h('h4',{text:'ทำงานจริงแล้ว'}),h('ul',{class:'ready'},OKS.map(function(x){return h('li',{},[h('b',{text:x[0]}),h('span',{class:'chip ok',text:'ใช้ได้'}),h('span',{class:'meta',text:x[1]})])})),
    h('h4',{text:'ยังไม่เชื่อมต่อ'}),h('ul',{class:'ready'},R.map(function(x){return h('li',{},[h('b',{text:x[0]}),h('span',{class:'chip warn',text:'ยังไม่เชื่อมต่อ'}),h('span',{class:'meta',text:'ขาดอะไร: '+x[1]})])}))]));
  // local error log (messages only, kept on this device)
  var elog=lsGet('kloze.errlog',[]);if(!Array.isArray(elog))elog=[];
  var ecard=h('div',{class:'card'},[h('h3',{text:'บันทึกข้อผิดพลาดในเครื่อง'}),h('p',{class:'hint',text:elog.length?'พบ '+elog.length+' รายการล่าสุด มีเฉพาะข้อความ error เวลา และหน้าที่เปิดอยู่ ไม่มีข้อมูลทรัพย์หรือลูกค้า':'ยังไม่พบข้อผิดพลาด'})]);
  if(elog.length){
    ecard.appendChild(h('ul',{class:'ready'},elog.slice(-5).reverse().map(function(e){return h('li',{},[h('b',{text:String(e.m).slice(0,120)}),h('span',{class:'meta',text:new Date(e.t).toLocaleString('th-TH')+' · '+(e.v||'')})])})));
    var em=h('span',{class:'hint',role:'status'});
    ecard.appendChild(h('div',{class:'bar'},[h('button',{type:'button',class:'btn',text:'คัดลอกรายงานให้ซัพพอร์ต',onclick:function(){var t=JSON.stringify({app:'kloze',ua:navigator.userAgent,log:elog},null,1);(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){em.textContent='คัดลอกแล้ว'},function(){em.textContent='คัดลอกอัตโนมัติไม่ได้'})}}),h('button',{type:'button',class:'textbtn',text:'ล้างบันทึก',onclick:function(){lsSet('kloze.errlog',[]);renderData()}}),em]));
  }
  box.appendChild(ecard);
}
