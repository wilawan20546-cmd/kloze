(function () {
  'use strict';
  var W = window, A = W.KlozeAuth, $ = function (s) { return document.querySelector(s) };
  var form = $('#auth-form'); if (!form) return;
  var msg = $('#auth-msg'), notice = $('#auth-notice'), btn = $('#auth-submit');
  function mode() { return form.getAttribute('data-mode') || 'login'; }
  function say(t, kind) { msg.textContent = t; msg.className = 'auth-msg ' + (kind || ''); }
  function emit(name, detail) { try { W.dispatchEvent(new CustomEvent(name, { detail: detail || {} })); } catch (e) {} }
  // The fields stay usable even before an account provider is connected (typing is local, nothing is sent or stored);
  // only the submit tells the truth: "not enabled yet". Once a provider is configured the notice disappears.
  function sync() {
    var on = !!(A && A.enabled);
    if (notice) notice.hidden = on;
    if (on) say('', '');
  }
  W.addEventListener('kloze-auth-change', sync); sync();

  var redirecting = false;
  function go(to) { if (redirecting) return; redirecting = true; W.location.assign(to); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = mode();
    if (!A || !A.enabled) { say('ระบบบัญชียังไม่เปิดใช้งาน', 'err'); emit('kloze-auth-result', { ok: false, kind: 'not-configured', mode: m }); return; }
    var email = form.elements.email.value.trim(), pw = form.elements.password.value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('กรอกอีเมลให้ถูกต้อง', 'err'); form.elements.email.focus(); emit('kloze-auth-result', { ok: false, kind: 'validation', mode: m }); return; }
    var p;
    if (m === 'register') {
      if (pw.length < 8) { say('รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร', 'err'); form.elements.password.focus(); emit('kloze-auth-result', { ok: false, kind: 'validation', mode: m }); return; }
      if (pw !== form.elements.confirm.value) { say('รหัสผ่านสองช่องไม่ตรงกัน', 'err'); form.elements.confirm.focus(); emit('kloze-auth-result', { ok: false, kind: 'validation', mode: m }); return; }
      p = A.signUp({ name: form.elements.name.value.trim(), email: email, password: pw });
    } else {
      if (!pw) { say('กรอกรหัสผ่าน', 'err'); form.elements.password.focus(); emit('kloze-auth-result', { ok: false, kind: 'validation', mode: m }); return; }
      p = A.signIn(email, pw);
    }
    btn.disabled = true; say('กำลังดำเนินการ…', '');
    p.then(function (r) {
      form.elements.password.value = ''; if (form.elements.confirm) form.elements.confirm.value = '';
      btn.disabled = false;
      if (r && r.error) {
        say(r.error === 'AUTH_NOT_CONFIGURED' ? 'ระบบบัญชียังไม่เปิดใช้งาน' : (r.message || 'ดำเนินการไม่สำเร็จ ลองใหม่อีกครั้ง'), 'err');
        emit('kloze-auth-result', { ok: false, kind: 'rejected', mode: m }); return;
      }
      if (r && r.notice) { say(r.notice, 'ok'); form.reset(); emit('kloze-auth-result', { ok: true, kind: 'notice', mode: m }); return; }
      say(m === 'register' ? 'สมัครสำเร็จ' : 'เข้าสู่ระบบสำเร็จ', 'ok');
      var nx = new URLSearchParams(location.search).get('next');
      var to = nx && /^\/(?![\/\\])[A-Za-z0-9\/_.\-?=&%#]*$/.test(nx) ? nx : (r && r.redirect);
      var res = { ok: true, kind: 'success', mode: m, wait: 0 };
      emit('kloze-auth-result', res);                         // the bird may celebrate and report how long (ms) it wants
      if (to && /^\/(?![\/\\])/.test(to)) {
        var wait = Math.min(900, +res.wait || 0);
        if (!wait) { go(to); return; }
        var skip = function () { document.removeEventListener('pointerdown', skip, true); document.removeEventListener('keydown', skip, true); clearTimeout(tm); go(to); };
        var tm = setTimeout(skip, wait);                      // never forced: any click or key goes on at once
        document.addEventListener('pointerdown', skip, true); document.addEventListener('keydown', skip, true);
      }
    });
  });
})();
