(function () {
  'use strict';
  var A = window.KlozeAuth, $ = function (s) { return document.querySelector(s) };
  var form = $('#auth-form'); if (!form) return;
  var mode = form.getAttribute('data-mode'), msg = $('#auth-msg'), notice = $('#auth-notice'), btn = $('#auth-submit');
  function say(t, kind) { msg.textContent = t; msg.className = 'auth-msg ' + (kind || ''); }
  function sync() {
    var on = !!(A && A.enabled);
    Array.prototype.forEach.call(form.querySelectorAll('input'), function (i) { i.disabled = !on; });
    btn.disabled = !on; btn.setAttribute('aria-disabled', String(!on));
    if (notice) notice.hidden = on;
    if (on) say('', '');
  }
  window.addEventListener('kloze-auth-change', sync); sync();
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!A || !A.enabled) { say('ระบบบัญชียังไม่เปิดใช้งาน', 'err'); return; }
    var email = form.elements.email.value.trim(), pw = form.elements.password.value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('กรอกอีเมลให้ถูกต้อง', 'err'); form.elements.email.focus(); return; }
    var p;
    if (mode === 'register') {
      if (pw.length < 8) { say('รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร', 'err'); form.elements.password.focus(); return; }
      if (pw !== form.elements.confirm.value) { say('รหัสผ่านสองช่องไม่ตรงกัน', 'err'); form.elements.confirm.focus(); return; }
      p = A.signUp({ name: form.elements.name.value.trim(), email: email, password: pw });
    } else {
      if (!pw) { say('กรอกรหัสผ่าน', 'err'); form.elements.password.focus(); return; }
      p = A.signIn(email, pw);
    }
    btn.disabled = true; say('กำลังดำเนินการ…', '');
    p.then(function (r) {
      form.elements.password.value = ''; if (form.elements.confirm) form.elements.confirm.value = '';
      btn.disabled = false;
      if (r && r.error) { say(r.error === 'AUTH_NOT_CONFIGURED' ? 'ระบบบัญชียังไม่เปิดใช้งาน' : (r.message || 'ดำเนินการไม่สำเร็จ ลองใหม่อีกครั้ง'), 'err'); return; }
      if (r && r.notice) { say(r.notice, 'ok'); form.reset(); return; }
      say(mode === 'register' ? 'สมัครสำเร็จ' : 'เข้าสู่ระบบสำเร็จ', 'ok');
      var nx = new URLSearchParams(location.search).get('next');
      var to = nx && /^\/(?![\/\\])[A-Za-z0-9\/_.\-?=&%#]*$/.test(nx) ? nx : (r && r.redirect);
      if (to && /^\/(?![\/\\])/.test(to)) location.assign(to);
    });
  });
})();
