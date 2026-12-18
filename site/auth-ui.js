/* Login/register page behaviour that is not about authentication itself:
   show/hide password, smooth Login<->Register switch (same page, real URLs kept), motion on/off, optional ?mascot=demo panel.
   Everything is progressive: without this file the two pages are ordinary working forms linked to each other. */
(function () {
  'use strict';
  var W = window, D = document, root = D.documentElement, $ = function (s, r) { return (r || D).querySelector(s); };
  var form = $('#auth-form'); if (!form) return;
  var body = D.body, card = $('#lc-card');
  function emit(n, d) { try { W.dispatchEvent(new CustomEvent(n, { detail: d || {} })); } catch (e) {} }

  /* ── motion preference: saved choice wins, else the OS "reduce motion" setting ── */
  function saved() { try { return localStorage.getItem('kloze.motion'); } catch (e) { return null; } }
  function osReduced() { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function motionOn() { var s = saved(); return s === 'on' ? true : s === 'off' ? false : !osReduced(); }
  var mBtn = $('#lc-motion'), mTxt = $('#lc-motion-t');
  function paintMotion() {
    var on = motionOn(); root.classList.toggle('lc-still', !on);
    if (mBtn) { mBtn.setAttribute('aria-pressed', String(!on)); mTxt.textContent = on ? 'หยุดการเคลื่อนไหว' : 'เปิดการเคลื่อนไหว'; }
  }
  paintMotion();
  if (mBtn) mBtn.addEventListener('click', function () {
    var on = !motionOn(); try { localStorage.setItem('kloze.motion', on ? 'on' : 'off'); } catch (e) {}
    paintMotion(); if (W.KlozeCity) W.KlozeCity.setMotion(on); emit('kloze-motion', { on: on });
  });
  if (W.matchMedia) { var mq = W.matchMedia('(prefers-reduced-motion: reduce)'); if (mq.addEventListener) mq.addEventListener('change', function () { if (!saved()) { paintMotion(); emit('kloze-motion', { on: motionOn() }); } }); }

  /* ── show / hide password (both password fields on the register form) ── */
  var eye = $('#lc-eye'), pw = $('#f-pw'), pw2 = $('#f-pw2');
  if (eye) eye.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the caret in the password field
  if (eye) eye.addEventListener('click', function () {
    var show = eye.getAttribute('aria-pressed') !== 'true';
    eye.setAttribute('aria-pressed', String(show)); eye.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
    pw.type = show ? 'text' : 'password'; if (pw2) pw2.type = show ? 'text' : 'password';
    emit('kloze-pw-visibility', { visible: show });
  });

  /* ── Login <-> Register in place ── */
  var T = {
    login: { title: 'เข้าสู่ระบบ', sub: 'เข้าสู่ระบบเพื่อใช้งานข้อมูลของคุณบนทุกเครื่องในอนาคต', submit: 'เข้าสู่ระบบ', alt: 'ยังไม่มีบัญชี? สมัครสมาชิก', to: 'register', href: '/register/', auto: 'current-password', doc: 'เข้าสู่ระบบ · Kloze' },
    register: { title: 'สมัครสมาชิก', sub: 'สร้างบัญชีเพื่อซิงก์ข้อมูลข้ามเครื่องในอนาคต', submit: 'สมัครสมาชิก', alt: 'มีบัญชีอยู่แล้ว? เข้าสู่ระบบ', to: 'login', href: '/login/', auto: 'new-password', doc: 'สมัครสมาชิก · Kloze' }
  };
  var sw = $('#lc-switch'), cur = form.getAttribute('data-mode') || 'login', swapT = 0;
  function setText(el, txt, animate) {
    if (!el) return; if (!animate) { el.textContent = txt; return; }
    el.classList.add('is-out'); setTimeout(function () { el.textContent = txt; el.classList.remove('is-out'); }, 140);
  }
  function apply(m, animate) {
    if (m === cur) return; var t = T[m]; cur = m; var anim = animate && motionOn();
    form.setAttribute('data-mode', m); body.setAttribute('data-mode', m);
    Array.prototype.forEach.call(D.querySelectorAll('.lc-sw'), function (el) { setText(el, t[el.getAttribute('data-k')], anim); });
    sw.setAttribute('href', t.href); sw.setAttribute('data-to', t.to);
    if (pw) pw.setAttribute('autocomplete', t.auto);
    Array.prototype.forEach.call(D.querySelectorAll('.reg-only input'), function (i) { i.tabIndex = m === 'register' ? 0 : -1; });
    D.title = t.doc; var msg = $('#auth-msg'); if (msg) { msg.textContent = ''; msg.className = 'auth-msg'; }
    emit('kloze-auth-mode', { mode: m });
  }
  if (sw) sw.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!W.history || !history.pushState) return;                 // old browsers just follow the link
    e.preventDefault();
    var to = sw.getAttribute('data-to'); apply(to, true);
    try { history.pushState({ lc: to }, '', '/' + to + '/' + location.search + location.hash); } catch (x) {}
  });
  W.addEventListener('popstate', function () { apply(/\/register\/?$/.test(location.pathname) ? 'register' : 'login', true); });

  /* ── optional: ?mascot=demo shows a clearly-labelled panel to preview the bird's moods without an account ── */
  if (/[?&]mascot=demo\b/.test(location.search)) {
    var p = D.createElement('div'); p.className = 'lc-demo'; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'ตัวอย่างท่าทางของนก');
    p.innerHTML = '<p><b>ตัวอย่างท่าทางนก</b> เพื่อตรวจดีไซน์เท่านั้น ไม่ใช่การเข้าสู่ระบบจริง ในการใช้งานจริงนกดีใจเฉพาะเมื่อระบบตอบว่าเข้าสู่ระบบสำเร็จ</p><div></div>';
    [['fly', 'บินมาเกาะ'], ['flinch', 'สะดุ้ง (ล้มเหลว)'], ['joy', 'ดีใจ (สำเร็จ)'], ['away', 'หันหน้าหนี'], ['cover', 'ยกปีกปิดตา'], ['idle', 'ปกติ']].forEach(function (b) {
      var x = D.createElement('button'); x.type = 'button'; x.textContent = b[1]; x.addEventListener('click', function () { if (W.KlozeMascot) W.KlozeMascot.demo(b[0]); }); p.lastChild.appendChild(x);
    });
    D.body.appendChild(p);
  }
})();
