/* Kloze bird mascot (login / register).
   An original round pastel bird built from inline SVG + CSS, driven by what the visitor really does:
   flies in from the city and perches on the card · tilts its head and looks at the field while you type ·
   turns its back while the password is hidden · covers its eyes with a wing when "show password" is on ·
   flinches when a sign-in fails · jumps for joy with 3-D hearts only when the account system really answers "success".
   It never blocks the form: no focus, no pointer capture except a harmless tap on the bird itself. */
(function () {
  'use strict';
  var W = window, D = document, root = D.documentElement, slot = D.getElementById('lc-bird'), form = D.getElementById('auth-form');
  if (!slot || !form) return;

  var FRONT = '<svg class="mb-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
    '<defs>' +
    '<radialGradient id="mbBody" cx="34%" cy="26%" r="85%"><stop offset="0" stop-color="#F1F8FF"/><stop offset=".42" stop-color="#C6E0F8"/><stop offset="1" stop-color="#93BCEA"/></radialGradient>' +
    '<radialGradient id="mbBack" cx="34%" cy="26%" r="85%"><stop offset="0" stop-color="#DDEBFB"/><stop offset=".45" stop-color="#B2D0F1"/><stop offset="1" stop-color="#86AEE2"/></radialGradient>' +
    '<radialGradient id="mbBelly" cx="45%" cy="30%" r="80%"><stop offset="0" stop-color="#FFFDF6"/><stop offset="1" stop-color="#FFEBC2"/></radialGradient>' +
    '<linearGradient id="mbWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4DAFA"/><stop offset="1" stop-color="#B7A3E8"/></linearGradient>' +
    '<linearGradient id="mbBeak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD7A8"/><stop offset="1" stop-color="#FFA97E"/></linearGradient>' +
    '</defs>' +
    '<ellipse class="mb-shadow" cx="60" cy="110" rx="34" ry="5" fill="rgba(100,90,160,.22)"/>' +
    '<g class="mb-tail"><path d="M88 84 Q112 84 116 104 Q98 104 84 94Z" fill="#CBBBF1"/><path d="M84 90 Q104 96 104 112 Q90 108 78 98Z" fill="#B7A3E8"/></g>' +
    '<g class="mb-feet" stroke="#F6A98A" stroke-width="3.6" stroke-linecap="round" fill="none"><path d="M46 102 V110 M42 111 H50 M74 102 V110 M70 111 H78"/></g>' +
    '<g class="mb-body">' +
    '<ellipse cx="60" cy="68" rx="41" ry="37" fill="url(#mbBody)"/>' +
    '<ellipse cx="60" cy="80" rx="26" ry="21" fill="url(#mbBelly)"/>' +
    '<g class="mb-crest"><path d="M54 34 Q48 18 40 20 Q42 30 50 38Z" fill="#CBBBF1"/><path d="M60 33 Q58 14 67 12 Q70 24 64 36Z" fill="#B7A3E8"/><path d="M66 35 Q74 22 82 25 Q78 34 70 39Z" fill="#CBBBF1"/></g>' +
    '<g class="mb-wing mb-wl"><path d="M0 -8 C-13 -2 -15 24 -3 42 C5 48 14 32 12 6 Z" fill="url(#mbWing)"/><path d="M-3 8 Q-6 22 -2 34 M3 8 Q1 22 4 32" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>' +
    '<ellipse cx="35" cy="76" rx="6.5" ry="4.2" fill="#F9B2C4" opacity=".62"/><ellipse cx="85" cy="76" rx="6.5" ry="4.2" fill="#F9B2C4" opacity=".62"/>' +
    '<g class="mb-eyes"><g class="mb-look">' +
    '<g class="eyes-open"><ellipse cx="46" cy="62" rx="5.4" ry="6.5" fill="#405C66"/><circle cx="47.8" cy="59.6" r="1.9" fill="#fff"/><ellipse cx="74" cy="62" rx="5.4" ry="6.5" fill="#405C66"/><circle cx="75.8" cy="59.6" r="1.9" fill="#fff"/></g>' +
    '<g class="eyes-happy" fill="none" stroke="#405C66" stroke-width="3.4" stroke-linecap="round"><path d="M40 64 Q46 55 52 64"/><path d="M68 64 Q74 55 80 64"/></g>' +
    '<g class="eyes-ouch" fill="none" stroke="#405C66" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M41 57 L51 62 L41 67"/><path d="M79 57 L69 62 L79 67"/></g>' +
    '</g></g>' +
    '<g class="mb-beak"><ellipse class="mb-mouth" cx="60" cy="76" rx="5" ry="0.1" fill="#E98C8C"/><path d="M52 70 Q60 63 68 70 Q66 80 60 82 Q54 80 52 70Z" fill="url(#mbBeak)"/><path d="M55 69 Q60 66 65 69" stroke="rgba(255,255,255,.7)" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>' +
    '<g class="mb-wing mb-wr"><path d="M0 -8 C13 -2 15 24 3 42 C-5 48 -14 32 -12 6 Z" fill="url(#mbWing)"/><path d="M3 8 Q6 22 2 34 M-3 8 Q-1 22 -4 32" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>' +
    '</g></svg>';
  var BACK = '<svg class="mb-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
    '<ellipse cx="60" cy="110" rx="34" ry="5" fill="rgba(100,90,160,.22)"/>' +
    '<g stroke="#F6A98A" stroke-width="3.6" stroke-linecap="round" fill="none"><path d="M46 102 V110 M42 111 H50 M74 102 V110 M70 111 H78"/></g>' +
    '<path d="M48 98 Q50 118 60 120 Q70 118 72 98Z" fill="#B7A3E8"/><path d="M54 98 Q55 114 60 116 Q65 114 66 98Z" fill="#CBBBF1"/>' +
    '<ellipse cx="60" cy="68" rx="41" ry="37" fill="url(#mbBack)"/>' +
    '<ellipse cx="60" cy="56" rx="30" ry="24" fill="#C3DCF6" opacity=".65"/>' +
    '<path d="M54 34 Q48 18 40 20 Q42 30 50 38Z" fill="#CBBBF1"/><path d="M60 33 Q58 14 67 12 Q70 24 64 36Z" fill="#B7A3E8"/><path d="M66 35 Q74 22 82 25 Q78 34 70 39Z" fill="#CBBBF1"/>' +
    '<path d="M30 54 Q14 80 36 102 Q56 92 52 60Z" fill="url(#mbWing)"/><path d="M90 54 Q106 80 84 102 Q64 92 68 60Z" fill="url(#mbWing)"/>' +
    '<path d="M24 74 Q30 86 38 92 M32 66 Q36 80 44 88 M96 74 Q90 86 82 92 M88 66 Q84 80 76 88" stroke="rgba(255,255,255,.55)" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
    '<path d="M44 44 Q60 36 76 44" stroke="rgba(255,255,255,.6)" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  var HEART = '<svg viewBox="0 0 32 30" aria-hidden="true"><defs><radialGradient id="mbHeart" cx="32%" cy="26%" r="80%"><stop offset="0" stop-color="#FFE3EC"/><stop offset=".5" stop-color="#F7A9C2"/><stop offset="1" stop-color="#EA7FA3"/></radialGradient></defs><path d="M16 28 C5 20 1 14 1 9 C1 4.5 4.6 1.5 8.6 1.5 C11.8 1.5 14.6 3.3 16 6.2 C17.4 3.3 20.2 1.5 23.4 1.5 C27.4 1.5 31 4.5 31 9 C31 14 27 20 16 28Z" fill="url(#mbHeart)"/><path d="M7 7 Q9 4.8 12 5.4" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".85"/></svg>';

  slot.innerHTML = '<div class="mb-fly"><div class="mb-pose"><div class="mb-3d"><div class="mb-face mb-front">' + FRONT + '</div><div class="mb-face mb-back">' + BACK + '</div></div><span class="mb-sweat"></span></div><div class="mb-hearts"></div></div>';
  var fly = slot.querySelector('.mb-fly'), pose = slot.querySelector('.mb-pose'), look = slot.querySelector('.mb-look'), hearts = slot.querySelector('.mb-hearts');
  slot.classList.add('is-live'); slot.setAttribute('aria-hidden', 'true');

  function saved() { try { return localStorage.getItem('kloze.motion'); } catch (e) { return null; } }
  function motionOn() { var s = saved(); if (s === 'on') return true; if (s === 'off') return false; return !(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function anim(el, kf, opt) { try { if (!el.animate) return null; return el.animate(kf, opt); } catch (e) { return null; } }

  var S = { perched: false, flying: false, text: null, pw: false, visible: false, busyUntil: 0, hop: 0 }, timers = [];
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function now() { return Date.now(); }

  /* ── face + pose from state ── */
  function paint() {
    var busy = now() < S.busyUntil;
    var cover = !busy && S.visible, away = !busy && S.pw && !S.visible, lk = !busy && !!S.text;
    slot.classList.toggle('is-cover', cover); slot.classList.toggle('is-away', away); slot.classList.toggle('is-look', lk);
    if (!busy) { slot.classList.remove('is-joy', 'is-ouch'); }
    if (lk) aim(S.text); else look.style.transform = '';
  }
  function aim(inp) {
    if (!inp) return; var r = inp.getBoundingClientRect(), b = slot.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
    var caret = r.left + Math.min(r.width - 18, 16 + (inp.value || '').length * 8.2), dx = clamp((caret - bx) / 170, -1, 1), dy = clamp((r.top + r.height / 2 - by) / 260, .3, 1);
    look.style.transform = 'translate(' + (dx * 3.2).toFixed(2) + 'px,' + (1.2 + dy * 2.6).toFixed(2) + 'px)';
  }
  function busy(ms, cls) { S.busyUntil = now() + ms; slot.classList.add(cls); slot.classList.remove('is-cover', 'is-away', 'is-look'); later(function () { slot.classList.remove(cls); paint(); }, ms + 20); }

  /* ── idle life ── */
  function blink() { if (!motionOn() || now() < S.busyUntil) return; slot.classList.add('is-blink'); later(function () { slot.classList.remove('is-blink'); }, 130); }
  function idleLoop() {
    var n = 2200 + Math.random() * 3200;
    later(function () {
      if (S.perched && motionOn() && D.visibilityState !== 'hidden') {
        blink(); var r = Math.random();
        if (r < .25 && !S.text && !S.pw && !S.visible && now() >= S.busyUntil) anim(pose, [{ transform: 'rotate(0)' }, { transform: 'rotate(7deg) translateY(-1px)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], { duration: 1100, easing: 'ease-in-out', composite: 'add' });
        else if (r < .38 && !S.text && !S.pw && !S.visible) anim(pose, [{ transform: 'translateY(0)' }, { transform: 'translateY(-9px)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.4,1)', composite: 'add' });
      }
      idleLoop();
    }, n);
  }

  /* ── flight from the city onto the card ── */
  function land(instant) {
    S.flying = false; S.perched = true; slot.classList.remove('is-fly');
    fly.style.transform = '';
    if (!instant && motionOn()) anim(pose, [{ transform: 'scale(1.1,.86)' }, { transform: 'scale(.96,1.06) translateY(-3px)', offset: .5 }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.3,1.5,.5,1)', composite: 'add' });
    paint();
  }
  function flyIn() {
    if (S.flying) return; S.perched = false;
    if (!motionOn() || !fly.animate) { land(true); return; }
    var vw = W.innerWidth, vh = W.innerHeight, r = slot.getBoundingClientRect(), tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    var p0 = { x: vw * .16 - tx, y: vh * .2 - ty }, p1 = { x: p0.x + vw * .2, y: p0.y - vh * .14 }, p2 = { x: -vw * .12, y: -vh * .26 }, p3 = { x: 0, y: 0 }, kf = [], N = 44, i;
    for (i = 0; i <= N; i++) {
      var t = i / N, u = 1 - t, x = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
      var dxn = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x), bank = clamp(dxn / 900, -.4, .4) * 26, sc = .34 + .66 * Math.pow(t, .7);
      kf.push({ transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ') rotate(' + bank.toFixed(1) + 'deg)', opacity: i < 3 ? i / 3 : 1, offset: t });
    }
    S.flying = true; slot.classList.add('is-fly');
    var a = anim(fly, kf, { duration: 2700, easing: 'cubic-bezier(.4,.05,.25,1)', fill: 'both' });
    if (!a) { land(true); return; }
    a.onfinish = function () { try { a.cancel(); } catch (e) {} land(false); };
    a.oncancel = function () { if (S.flying) land(true); };
  }

  /* ── reactions ── */
  function flinch(light) {
    if (!S.perched) return;
    busy(light ? 700 : 1250, 'is-ouch');
    if (motionOn()) {
      var d = light ? 3 : 6, k = [{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + (-d) + 'px,2px) scale(.93,1.06)' }, { transform: 'translate(' + d + 'px,0) scale(.96,1.04)' }, { transform: 'translate(' + (-d * .7) + 'px,1px)' }, { transform: 'translate(' + (d * .6) + 'px,0)' }, { transform: 'translate(0,0) scale(1)' }];
      anim(pose, k, { duration: light ? 420 : 640, easing: 'ease-out', composite: 'add' });
      if (!light) { var sw = slot.querySelector('.mb-sweat'); sw.classList.remove('go'); void sw.offsetWidth; sw.classList.add('go'); }
    }
  }
  function spawnHearts() {
    var n = 9, i; hearts.textContent = '';
    for (i = 0; i < n; i++) {
      var h = D.createElement('span'); h.className = 'mb-heart'; h.innerHTML = HEART;
      h.style.setProperty('--dx', ((i - (n - 1) / 2) * 15 + (Math.random() - .5) * 14).toFixed(0) + 'px'); h.style.setProperty('--up', (92 + Math.random() * 70).toFixed(0) + 'px');
      h.style.setProperty('--sz', (15 + Math.random() * 12).toFixed(0) + 'px'); h.style.setProperty('--dl', (i * 85 + Math.random() * 60).toFixed(0) + 'ms'); h.style.setProperty('--rot', ((Math.random() < .5 ? -1 : 1) * (240 + Math.random() * 300)).toFixed(0) + 'deg');
      hearts.appendChild(h);
    }
    later(function () { hearts.textContent = ''; }, 2900);
  }
  function joy() {
    if (!S.perched) { S.pendingJoy = true; return 0; }
    busy(1900, 'is-joy'); spawnHearts();
    if (motionOn()) anim(pose, [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-26px) rotate(-8deg)', offset: .18 }, { transform: 'translateY(0) rotate(0)', offset: .36 }, { transform: 'translateY(-26px) rotate(8deg)', offset: .54 }, { transform: 'translateY(0) rotate(0)', offset: .72 }, { transform: 'translateY(-12px)', offset: .86 }, { transform: 'translateY(0)' }], { duration: 1500, easing: 'ease-out', composite: 'add' });
    return motionOn() ? 800 : 0;
  }
  function hop() { if (S.perched && motionOn() && now() >= S.busyUntil) anim(pose, [{ transform: 'translateY(0)' }, { transform: 'translateY(-14px) rotate(-6deg)' }, { transform: 'translateY(0)' }], { duration: 440, easing: 'cubic-bezier(.3,.8,.4,1)', composite: 'add' }); }

  /* ── events: the visitor, then the account system ── */
  function isPw(el) { return el && el.name && (el.name === 'password' || el.name === 'confirm'); }
  form.addEventListener('focusin', function (e) {
    var t = e.target; if (!t || t.tagName !== 'INPUT') return;
    if (isPw(t)) { S.pw = true; S.text = null; } else { S.pw = false; S.text = t; }
    paint();
  });
  form.addEventListener('focusout', function (e) { var t = e.target; if (!t || t.tagName !== 'INPUT') return; setTimeout(function () { var a = D.activeElement; if (!a || a.tagName !== 'INPUT' || !form.contains(a)) { S.pw = false; S.text = null; paint(); } }, 0); });
  form.addEventListener('input', function (e) {
    var t = e.target; if (!t || t.tagName !== 'INPUT' || !S.perched || now() < S.busyUntil) return;
    if (S.text === t) { aim(t); if (motionOn()) anim(pose, [{ transform: 'translateY(0)' }, { transform: 'translateY(2.5px) rotate(-3deg)' }, { transform: 'translateY(0)' }], { duration: 170, easing: 'ease-out', composite: 'add' }); }
  });
  W.addEventListener('kloze-pw-visibility', function (e) { S.visible = !!(e.detail && e.detail.visible); paint(); if (S.visible && motionOn()) anim(pose, [{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], { duration: 260, composite: 'add' }); });
  W.addEventListener('kloze-auth-mode', function () { hop(); });
  W.addEventListener('kloze-auth-result', function (e) {
    var d = e.detail || {}; if (d.ok) { d.wait = joy(); } else flinch(d.kind === 'validation');
  });
  W.addEventListener('kloze-motion', function (e) {
    if (!(e.detail && e.detail.on)) { timers.forEach(clearTimeout); timers = []; slot.classList.remove('is-blink'); if (S.flying) { try { fly.getAnimations().forEach(function (a) { a.finish(); }); } catch (x) {} } }
    else if (!timers.length) idleLoop();
  });
  slot.addEventListener('click', function () { hop(); blink(); });
  W.addEventListener('resize', function () { aim(S.text); }, { passive: true });

  W.KlozeMascot = {
    celebrate: joy, flinch: flinch, fly: function () { S.perched = false; S.flying = false; slot.classList.remove('is-fly'); flyIn(); },
    state: function () { return { perched: S.perched, flying: S.flying, cls: slot.className, text: !!S.text, pw: S.pw, visible: S.visible }; },
    demo: function (n) {
      S.visible = false; S.pw = false; S.text = null;
      if (n === 'fly') { W.KlozeMascot.fly(); return; }
      if (!S.perched) { land(true); }
      if (n === 'flinch') flinch(false); else if (n === 'joy') joy(); else if (n === 'away') { S.pw = true; paint(); } else if (n === 'cover') { S.visible = true; paint(); } else paint();
    }
  };
  function begin() { idleLoop(); later(flyIn, 350); }
  if (D.readyState === 'complete') begin(); else W.addEventListener('load', begin);
})();
