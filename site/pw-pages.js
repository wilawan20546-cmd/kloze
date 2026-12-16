(function () {
  'use strict';
  var C = window.KlozeCloud, form = document.getElementById('pw-form'); if (!form) return;
  var mode = form.getAttribute('data-mode'), msg = document.getElementById('pw-msg'), btn = document.getElementById('pw-submit'), notice = document.getElementById('auth-notice');
  function say(t, k) { msg.textContent = t; msg.className = 'auth-msg ' + (k || ''); }
  function enable(on) { Array.prototype.forEach.call(form.querySelectorAll('input'), function (i) { i.disabled = !on; }); btn.disabled = !on; btn.setAttribute('aria-disabled', String(!on)); if (notice) notice.hidden = on; }
  if (!C || !C.configured) { enable(false); return; }
  if (mode === 'forgot') {
    enable(true);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.elements.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('กรอกอีเมลให้ถูกต้อง', 'err'); return; }
      btn.disabled = true; say('กำลังส่ง…', '');
      C.auth.resetPassword(email).then(function (r) {
        btn.disabled = false;
        if (r.error && r.error !== 'AUTH_NOT_CONFIGURED' && /rate|ถี่/.test(r.message || '')) { say(r.message, 'err'); return; }
        // same answer whether or not the address has an account (no account enumeration)
        say('ถ้าอีเมลนี้มีบัญชีอยู่ คุณจะได้รับลิงก์ตั้งรหัสผ่านใหม่ภายในไม่กี่นาที (ตรวจโฟลเดอร์สแปมด้วย)', 'ok');
      });
    });
    return;
  }
  // reset: the emailed link carries a one-time code that supabase-js exchanges for a recovery session
  enable(false); if (notice) notice.hidden = true; say('กำลังตรวจลิงก์…', '');
  var armed = false;
  function arm() { if (armed) return; armed = true; enable(true); say('', ''); }
  C.auth.onChange(function (ev, s) { if (ev === 'PASSWORD_RECOVERY' || (ev === 'SIGNED_IN' && s)) arm(); });
  setTimeout(function () { C.auth.getSession().then(function (r) { if (r.session) arm(); else if (!armed) say('ลิงก์นี้หมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่', 'err'); }); }, 2500);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var pw = form.elements.password.value;
    if (pw.length < 8) { say('รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร', 'err'); return; }
    if (pw !== form.elements.confirm.value) { say('รหัสผ่านสองช่องไม่ตรงกัน', 'err'); return; }
    btn.disabled = true; say('กำลังบันทึก…', '');
    C.auth.updatePassword(pw).then(function (r) {
      form.elements.password.value = ''; form.elements.confirm.value = ''; btn.disabled = false;
      if (r.error) { say(r.message, 'err'); return; }
      say('ตั้งรหัสผ่านใหม่แล้ว กำลังพาไปหน้าบัญชี…', 'ok'); setTimeout(function () { location.assign('/account/'); }, 1200);
    });
  });
})();
