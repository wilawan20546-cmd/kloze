/* Kloze account page (V6). All text is written with textContent (never innerHTML) so stored data can't inject markup. */
(function () {
  'use strict';
  var C = window.KlozeCloud, M = window.KlozeMigrate;
  var gate = document.getElementById('acc-gate'), main = document.getElementById('acc-main');
  var client = null, user = null, leaving = false;

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'onclick') e.addEventListener('click', attrs[k]); else if (k === 'onsubmit') e.addEventListener('submit', attrs[k]); else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function msgEl() { return h('p', { class: 'acc-msg', role: 'status', 'aria-live': 'polite' }); }
  function say(el, t, k) { el.textContent = t; el.className = 'acc-msg ' + (k || ''); }
  function field(label, input) { var id = 'f' + Math.random().toString(36).slice(2, 8); input.id = id; return h('div', {}, [h('label', { for: id, text: label }), input]); }
  function input(type, val, extra) { var i = h('input', Object.assign({ type: type }, extra || {})); if (val != null) i.value = val; return i; }
  function card(title, kids) { return h('section', { class: 'acc-card' }, [h('h2', { text: title })].concat(kids)); }
  function btn(text, fn, cls) { return h('button', { type: 'button', class: 'btn ' + (cls || ''), text: text, onclick: fn }); }
  function stamp() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); }
  function download(name, text) {
    var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function fmt(t) { try { return new Date(t).toLocaleString('th-TH'); } catch (e) { return String(t || '-'); } }
  function ok(r) { if (r && r.error) throw r.error; return r; }
  function errText(e) { return (e && e.message && /[ก-๙]/.test(e.message)) ? e.message : C.thaiError(e); }

  function show(text) { gate.hidden = false; gate.textContent = text; main.hidden = true; }
  function notConfigured() { show(C && C.unsafeKey ? 'ตรวจพบคีย์แบบ service_role ในไฟล์ตั้งค่า ระบบปิดการเชื่อมต่อเพื่อความปลอดภัย กรุณาใช้เฉพาะ anon / publishable key' : 'ระบบบัญชียังไม่เปิดใช้งาน เจ้าของระบบยังไม่ได้เชื่อมต่อบริการบัญชีและฐานข้อมูล'); }

  function backupFromLocal(L) {
    var ls = {}; Object.keys(M.LS).forEach(function (k) { var key = M.LS[k]; if (L.ls[key] != null) ls[key] = L.ls[key]; });
    return { app: 'kloze', schema_version: 2, exportedAt: new Date().toISOString(), listings: L.listings, customers: L.customers, feed: L.feed, settings: ls };
  }

  /* ---------- sections ---------- */
  function profileCard() {
    var f = { name: input('text', '', { maxlength: 120, autocomplete: 'name' }), company: input('text', '', { maxlength: 160 }), phone: input('tel', '', { maxlength: 40, autocomplete: 'tel' }), line: input('text', '', { maxlength: 120 }), email: input('email', '', { maxlength: 200 }), bio: h('textarea', { maxlength: 2000 }) };
    var m = msgEl();
    client.from('agent_profiles').select('*').maybeSingle().then(function (r) {
      var p = r.data || {}; f.name.value = p.display_name || ''; f.company.value = p.company || ''; f.phone.value = p.phone || ''; f.line.value = p.line_id || ''; f.email.value = p.public_email || ''; f.bio.value = p.bio || '';
    });
    return card('โปรไฟล์ตัวแทน', [
      h('p', { text: 'ข้อมูลนี้ใช้เป็นข้อมูลติดต่อบนข้อเสนอออนไลน์ที่คุณเลือกเผยแพร่เท่านั้น' }),
      h('div', { class: 'acc-grid' }, [field('ชื่อที่แสดง', f.name), field('บริษัท / สังกัด', f.company), field('เบอร์โทร', f.phone), field('LINE ID', f.line), field('อีเมลติดต่อ (สาธารณะ)', f.email)]),
      field('แนะนำตัวสั้น ๆ', f.bio),
      h('div', { class: 'acc-row' }, [
        btn('บันทึกโปรไฟล์', function () {
          var row = { display_name: f.name.value.trim() || null, company: f.company.value.trim() || null, phone: f.phone.value.trim() || null, line_id: f.line.value.trim() || null, public_email: f.email.value.trim() || null, bio: f.bio.value.trim() || null };
          if (row.public_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.public_email)) return say(m, 'อีเมลติดต่อไม่ถูกต้อง', 'err');
          client.from('agent_profiles').upsert(row, { onConflict: 'user_id' }).then(function (r) { say(m, r.error ? errText(r.error) : 'บันทึกแล้ว', r.error ? 'err' : 'ok'); });
        }, 'btn-p'),
        btn('ดึงจากข้อมูลในเครื่องนี้', function () {
          M.readLocal().then(function (L) { var c = {}; try { c = JSON.parse(L.ls[M.LS.contact] || '{}') || {}; } catch (e) {} f.name.value = c.n || f.name.value; f.phone.value = c.p || f.phone.value; f.line.value = c.l || f.line.value; f.company.value = c.c || f.company.value; say(m, c.n || c.p || c.l || c.c ? 'ดึงข้อมูลแล้ว ตรวจสอบและกดบันทึก' : 'ไม่พบข้อมูลติดต่อในเครื่องนี้', 'ok'); });
        })
      ]), m]);
  }

  function accountCard() {
    var m = msgEl(), m2 = msgEl(), m3 = msgEl(), nem = input('email', '', { autocomplete: 'email' }), cur = input('password', '', { autocomplete: 'current-password' }), n1 = input('password', '', { autocomplete: 'new-password' }), n2 = input('password', '', { autocomplete: 'new-password' });
    var verified = !!user.email_confirmed_at;
    var kv = h('dl', { class: 'acc-kv' }, [h('dt', { text: 'อีเมล' }), h('dd', {}, [user.email || '-', ' ', h('span', { class: 'acc-badge' + (verified ? '' : ' warn'), text: verified ? 'ยืนยันแล้ว' : 'ยังไม่ยืนยัน' })]), h('dt', { text: 'สมัครเมื่อ' }), h('dd', { text: fmt(user.created_at) }), h('dt', { text: 'เข้าสู่ระบบล่าสุด' }), h('dd', { text: fmt(user.last_sign_in_at) })]);
    var kids = [kv];
    if (!verified) kids.push(h('div', { class: 'acc-row' }, [btn('ส่งอีเมลยืนยันอีกครั้ง', function () { C.auth.resendConfirmation(user.email).then(function (r) { say(m, r.error ? r.message : 'ส่งแล้ว ตรวจกล่องจดหมาย', r.error ? 'err' : 'ok'); }); })]));
    kids.push(m);
    kids.push(h('h3', { text: 'เปลี่ยนอีเมล' }), field('อีเมลใหม่', nem), h('div', { class: 'acc-row' }, [btn('เปลี่ยนอีเมล', function () {
      var v = nem.value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return say(m2, 'กรอกอีเมลให้ถูกต้อง', 'err');
      C.auth.updateEmail(v).then(function (r) { say(m2, r.error ? r.message : 'ส่งลิงก์ยืนยันไปที่อีเมลใหม่แล้ว อีเมลจะเปลี่ยนเมื่อคุณกดยืนยัน', r.error ? 'err' : 'ok'); });
    })]), m2);
    kids.push(h('h3', { text: 'เปลี่ยนรหัสผ่าน' }), field('รหัสผ่านปัจจุบัน', cur), field('รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)', n1), field('ยืนยันรหัสผ่านใหม่', n2), h('div', { class: 'acc-row' }, [btn('เปลี่ยนรหัสผ่าน', function () {
      if (n1.value.length < 8) return say(m3, 'รหัสผ่านใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร', 'err');
      if (n1.value !== n2.value) return say(m3, 'รหัสผ่านใหม่สองช่องไม่ตรงกัน', 'err');
      C.auth.reauth(user.email, cur.value).then(function (r) { if (r.error) throw r; return C.auth.updatePassword(n1.value); }).then(function (r) { if (r.error) throw r; cur.value = n1.value = n2.value = ''; say(m3, 'เปลี่ยนรหัสผ่านแล้ว', 'ok'); }).catch(function (e) { say(m3, e && e.message ? e.message : errText(e), 'err'); });
    })]), m3);
    return card('ข้อมูลบัญชี', kids);
  }

  /* where this browser's data lives: it is NOT per account, so say so plainly */
  var LOCAL_NOTE = 'ออกจากระบบไม่ลบข้อมูลที่เก็บในเบราว์เซอร์เครื่องนี้ (Kloze เก็บข้อมูลไว้ในเครื่องก่อน) ใครเปิดเบราว์เซอร์นี้จะยังเห็นทรัพย์และลูกค้าในแอป ถ้าใช้เครื่องร่วมกับคนอื่น ให้ดาวน์โหลดไฟล์สำรอง แล้วล้างข้อมูลเบราว์เซอร์ของเว็บไซต์นี้เอง';
  var LO_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="lo-door" d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><g class="lo-arrow"><path d="M10 12h10"/><path d="M16 8l4 4-4 4"/></g></svg>';
  function topBar() {
    var m = msgEl();
    function doOut() { C.auth.signOut('local').then(function (r) { if (r.error) return say(m, r.message, 'err'); location.assign('/login/'); }); }
    var lo = h('button', { type: 'button', class: 'lo-btn', 'aria-label': 'ออกจากระบบ', title: 'ออกจากระบบ' });
    lo.innerHTML = LO_ICON;
    lo.addEventListener('click', function () { lo.classList.add('going'); setTimeout(doOut, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380); });
    var box = h('div', { class: 'acc-top' }, [h('div', { class: 'acc-pill' }, [h('span', { class: 'acc-who', text: user.email || '' }), lo]), m]);
    if (location.hash === '#signout') {   /* arrived from the app menu: ask once, then do it */
      var ask = h('div', { class: 'acc-confirm', role: 'alertdialog', 'aria-label': 'ยืนยันออกจากระบบ' }, [h('strong', { text: 'ออกจากระบบจากเครื่องนี้ใช่ไหม' }), h('p', { text: 'ข้อมูลที่เก็บในเบราว์เซอร์นี้ยังอยู่ และข้อมูลบนคลาวด์ของคุณไม่ถูกลบ' }),
        h('div', { class: 'acc-row' }, [btn('ใช่ ออกจากระบบ', doOut, 'btn-p'), btn('ไม่ ยกเลิก', function () { ask.remove(); try { history.replaceState(null, '', location.pathname); } catch (e) {} })])]);
      box.appendChild(ask);
    }
    return box;
  }
  function sessionCard() {
    var m = msgEl();
    function out(scope, text, redirect) { return btn(text, function () { C.auth.signOut(scope).then(function (r) { if (r.error) return say(m, r.message, 'err'); if (redirect) location.assign('/login/'); else say(m, 'ออกจากระบบเครื่องอื่นทั้งหมดแล้ว', 'ok'); }); }); }
    var cd = card('เซสชันและความปลอดภัย', [h('p', { class: 'acc-msg', text: LOCAL_NOTE }),
      h('p', { text: 'เซสชันหมดอายุและต่ออายุอัตโนมัติ หากสงสัยว่ามีคนอื่นใช้บัญชีของคุณ ให้ออกจากระบบทุกเครื่องแล้วเปลี่ยนรหัสผ่าน' }),
      h('div', { class: 'acc-row' }, [out('local', 'ออกจากระบบ', true)]),
      h('details', { class: 'acc-more' }, [h('summary', { text: 'สงสัยว่ามีคนอื่นใช้บัญชีของคุณ' }), h('div', { class: 'acc-row' }, [out('others', 'ออกจากระบบเครื่องอื่นทั้งหมด', false), out('global', 'ออกจากระบบทุกเครื่อง', true)])]), m]);
    cd.id = 'acc-session'; return cd;
  }

  function migrationCard() {
    var state = { rows: null, backedUp: false, running: false, ac: null };
    var out = h('div'), m = msgEl(), bar = h('i'), barw = h('div', { class: 'acc-bar', hidden: '' }, [bar]), result = h('div');
    var s1 = h('li'), s2 = h('li'), s3 = h('li'), s4 = h('li');
    var OWNER = 'kloze.localOwner.v1', other = null, sure = h('input', { type: 'checkbox', id: 'acc-sure' });
    try { var ow = JSON.parse(localStorage.getItem(OWNER) || 'null'); if (ow && ow.uid && ow.uid !== user.id) other = ow; } catch (e) {}
    var PH = { properties: 'ทรัพย์', customers: 'ลูกค้า', requirements: 'ความต้องการ', deals: 'ดีล', commissions: 'ค่าคอม', proposals: 'ข้อเสนอ', images: 'รูปภาพ', settings: 'การตั้งค่า', verify: 'ตรวจสอบ', done: 'เสร็จ' };
    function table(rows) {
      var t = h('table', { class: 'acc-table' }, [h('thead', {}, [h('tr', {}, rows.head.map(function (x, i) { return h('th', { class: i ? 'num' : '', text: x }); }))])]);
      var b = h('tbody'); rows.body.forEach(function (r) { b.appendChild(h('tr', {}, r.map(function (x, i) { return h('td', { class: i ? 'num' : '', text: String(x) }); }))); }); t.appendChild(b); return t;
    }
    function preview() {
      say(m, 'กำลังอ่านข้อมูลในเครื่องนี้…', '');
      return Promise.all([M.readLocal(), C.adapter()]).then(function (a) {
        var L = a[0], ad = a[1], R = M.buildRows(L); state.rows = R; state.local = L;
        return Promise.all([ad.select('properties', 'id'), ad.select('customers', 'id'), ad.select('proposals', 'id'), ad.select('property_images', 'id'), ad.select('migration_runs', 'status,started_at')]).then(function (cl) {
          var c = R.counts;
          while (out.firstChild) out.removeChild(out.firstChild);
          out.appendChild(table({ head: ['รายการ', 'ในเครื่องนี้', 'บนคลาวด์ตอนนี้'], body: [['ทรัพย์', c.properties, cl[0].length], ['รูปภาพ', c.images, cl[3].length], ['ลูกค้า', c.customers, cl[1].length], ['ข้อเสนอ', c.proposals, cl[2].length]] }));
          out.appendChild(h('p', { text: 'ความต้องการลูกค้า ' + c.requirements + ' · ดีล ' + c.deals + ' · ค่าคอม ' + c.commissions + ' · แบรนด์/ตั้งค่า/โปรไฟล์ ' + (c.brand + c.settings + c.agent) + ' · โลโก้/รูปโปรไฟล์ ' + c.assets }));
          if (R.skipped.length) {
            out.appendChild(h('p', { class: 'acc-msg err', text: 'มี ' + R.skipped.length + ' รายการที่จะไม่ถูกอัปโหลด (ยังอยู่ในเครื่องครบ):' }));
            out.appendChild(h('ul', { class: 'acc-list' }, R.skipped.slice(0, 12).map(function (s) { return h('li', { text: s.kind + (s.id ? ' · ' + s.id : '') + ' — ' + s.reason }); })));
          }
          var last = cl[4].sort(function (x, y) { return String(y.started_at).localeCompare(String(x.started_at)); })[0];
          if (last && last.status !== 'completed') out.appendChild(h('p', { class: 'acc-msg err', text: 'การย้ายข้อมูลครั้งก่อนไม่เสร็จสมบูรณ์ (' + last.status + ') กดอัปโหลดอีกครั้งเพื่อทำต่อ ระบบไม่สร้างข้อมูลซ้ำ' }));
          if (!c.properties && !c.customers && !c.proposals) say(m, 'ไม่พบข้อมูลในเครื่องนี้ที่จะย้าย (เปิดหน้านี้ในเบราว์เซอร์ที่ใช้งาน Kloze อยู่)', ''); else say(m, 'ตรวจแล้ว ไปขั้นตอนถัดไป', 'ok');
          s2.removeAttribute('data-off'); refresh();
        });
      }).catch(function (e) { say(m, errText(e), 'err'); });
    }
    function refresh() { if (state.backedUp && state.rows) s3.removeAttribute('data-off'); else s3.setAttribute('data-off', '1'); }
    s1.appendChild(h('strong', { text: 'ตรวจสอบข้อมูลในเครื่อง' })); s1.appendChild(h('p', { text: 'อ่านอย่างเดียว ยังไม่ส่งอะไรขึ้นคลาวด์' })); s1.appendChild(h('div', { class: 'acc-row' }, [btn('ตรวจข้อมูลในเครื่อง', preview, 'btn-p')])); s1.appendChild(out);
    s2.setAttribute('data-off', '1');
    s2.appendChild(h('strong', { text: 'สำรองไฟล์ไว้ก่อน' })); s2.appendChild(h('p', { text: 'ดาวน์โหลดไฟล์สำรองทั้งหมดของเครื่องนี้ เก็บไว้เผื่อต้องกู้คืน (ใช้ปุ่ม "กู้คืน" ในหน้า ข้อมูล & สำรอง ของ Kloze)' }));
    s2.appendChild(h('div', { class: 'acc-row' }, [btn('ดาวน์โหลดไฟล์สำรอง (.json)', function () {
      if (!state.local) return say(m, 'ตรวจข้อมูลในเครื่องก่อน', 'err');
      download('kloze-backup-before-cloud-' + stamp() + '.json', JSON.stringify(backupFromLocal(state.local))); state.backedUp = true; say(m, 'ดาวน์โหลดไฟล์สำรองแล้ว ตรวจว่าไฟล์อยู่ในเครื่องก่อนอัปโหลด', 'ok'); refresh();
    })]));
    s3.setAttribute('data-off', '1');
    s3.appendChild(h('strong', { text: 'อัปโหลดขึ้นคลาวด์' })); s3.appendChild(h('p', { text: 'ข้อมูลในเครื่องนี้ไม่ถูกลบหรือแก้ไข รูปภาพเก็บในที่เก็บส่วนตัว อัปโหลดซ้ำได้ ไม่ทำให้ข้อมูลซ้ำ ถ้าหลุดกลางทางให้กดอีกครั้งเพื่อทำต่อ' }));
    var startBtn = btn('เริ่มอัปโหลด', function () {
      if (state.running) return; if (!(state.backedUp && state.rows)) return say(m, 'ทำขั้นตอน 1 และ 2 ก่อน', 'err');
      if (other && !sure.checked) return say(m, 'ติ๊กยืนยันก่อนว่าข้อมูลในเครื่องนี้เป็นของบัญชีนี้', 'err');
      state.running = true; state.ac = new AbortController(); barw.hidden = false; bar.style.width = '0'; result.textContent = ''; say(m, 'กำลังอัปโหลด…', '');
      C.adapter().then(function (ad) {
        return M.run(ad, state.local, { signal: state.ac.signal, onProgress: function (p) { bar.style.width = (p.total ? Math.round(p.done / p.total * 100) : 100) + '%'; say(m, 'กำลังอัปโหลด: ' + (PH[p.phase] || p.phase) + ' ' + p.done + '/' + p.total, ''); } });
      }).then(function (r) {
        state.running = false; renderResult(r); if (r.ok) { try { localStorage.setItem(OWNER, JSON.stringify({ uid: user.id, email: user.email || '' })); } catch (e) {} } say(m, r.ok ? 'อัปโหลดและตรวจสอบเรียบร้อย' : 'อัปโหลดแล้วแต่การตรวจสอบพบความไม่ตรงกัน ดูผลด้านล่าง กดอัปโหลดซ้ำได้', r.ok ? 'ok' : 'err'); loadPublished();
      }).catch(function (e) { state.running = false; say(m, e && e.name === 'AbortError' ? 'ยกเลิกแล้ว ข้อมูลที่อัปโหลดไปแล้วยังอยู่ กดอัปโหลดอีกครั้งเพื่อทำต่อ' : 'อัปโหลดไม่เสร็จ: ' + errText(e) + ' (กดอัปโหลดอีกครั้งเพื่อทำต่อ)', 'err'); });
    }, 'btn-p');
    if (other) s3.appendChild(h('div', { class: 'acc-warn', role: 'alert' }, [h('strong', { text: 'ระวัง: ข้อมูลในเครื่องนี้เคยถูกย้ายไปบัญชีอื่น (' + (other.email || 'อีเมลอื่น') + ')' }), h('p', { text: 'เบราว์เซอร์เก็บข้อมูลแยกตามเครื่อง ไม่ใช่แยกตามบัญชี ถ้าอัปโหลดตอนนี้ ข้อมูลของบัญชีนั้นจะถูกคัดลอกเข้าบัญชีนี้ ถ้าไม่แน่ใจ ให้หยุดและใช้เบราว์เซอร์หรือโปรไฟล์อื่น' }), h('label', { class: 'acc-chk', for: 'acc-sure' }, [sure, ' ฉันยืนยันว่าข้อมูลในเครื่องนี้เป็นของบัญชีนี้'])]));
    s3.appendChild(h('div', { class: 'acc-row' }, [startBtn, btn('ยกเลิก', function () { if (state.ac) state.ac.abort(); })])); s3.appendChild(barw);
    s4.appendChild(h('strong', { text: 'ผลการตรวจสอบ' })); s4.appendChild(h('p', { text: 'หลังอัปโหลด ระบบอ่านข้อมูลกลับจากคลาวด์มาเทียบกับต้นฉบับทีละรายการ' })); s4.appendChild(result);
    function renderResult(r) {
      result.textContent = '';
      result.appendChild(table({ head: ['รายการตรวจ', 'ควรได้', 'ได้จริง'], body: r.report.checks.map(function (c) { return [(c.ok ? '✓ ' : '✗ ') + c.name, c.expected, c.actual]; }) }));
    }
    return card('ย้ายข้อมูลจากเครื่องนี้ขึ้นคลาวด์', [h('p', { text: 'ข้อมูลของคุณยังอยู่ในเบราว์เซอร์เครื่องนี้เสมอ การย้ายเป็นการคัดลอกขึ้นคลาวด์ ไม่ใช่การลบ' }), h('ol', { class: 'acc-steps' }, [s1, s2, s3, s4]), m]);
  }

  function publishedCard() {
    var list = h('ul', { class: 'acc-list' }), m = msgEl();
    function load() {
      client.from('proposals').select('id,title,share_slug,published_at,expires_at').eq('is_published', true).order('published_at', { ascending: false }).then(function (r) {
        list.textContent = '';
        if (r.error) return say(m, errText(r.error), 'err');
        if (!r.data.length) { list.appendChild(h('li', { text: 'ยังไม่มีข้อเสนอที่เผยแพร่ออนไลน์ เปิดข้อเสนอใน Kloze แล้วกด "เผยแพร่ออนไลน์"' })); return; }
        r.data.forEach(function (p) {
          var url = location.origin + '/p/' + p.share_slug + '/';
          list.appendChild(h('li', {}, [h('span', { text: (p.title || 'ข้อเสนอ') + ' · เผยแพร่ ' + fmt(p.published_at) + (p.expires_at ? ' · หมดอายุ ' + fmt(p.expires_at) : '') }), h('span', { class: 'acc-row' }, [
            h('a', { class: 'btn btn-s', href: url, target: '_blank', rel: 'noopener noreferrer', text: 'เปิดดู' }),
            btn('คัดลอกลิงก์', function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { say(m, 'คัดลอกลิงก์แล้ว', 'ok'); }, function () { say(m, url, ''); }); }),
            btn('ยกเลิกการเผยแพร่', function () { client.rpc('unpublish_proposal', { p_id: p.id }).then(function (x) { if (x.error) return say(m, errText(x.error), 'err'); say(m, 'ยกเลิกการเผยแพร่แล้ว ลิงก์นี้เปิดไม่ได้อีก', 'ok'); load(); }); }, 'btn-danger')])]));
        });
      });
    }
    loadPublished = load; load();
    return card('ข้อเสนอที่เผยแพร่ออนไลน์', [h('p', { text: 'ใครมีลิงก์ก็เปิดดูได้ ไม่ต้องเข้าสู่ระบบ ข้อเสนอแสดงเฉพาะข้อมูลที่ตั้งใจให้ลูกค้าเห็น ไม่มีข้อมูลเจ้าของทรัพย์ โน้ตส่วนตัว หรือข้อมูลลูกค้าอื่น' }), list, m]);
  }
  var loadPublished = function () {};

  function exportCard() {
    var m = msgEl();
    return card('ส่งออกและสำรองข้อมูล', [
      h('p', { text: 'ไฟล์สำรองเป็นรูปแบบเดียวกับที่ Kloze ใช้อยู่ นำไปกู้คืนได้ด้วยปุ่ม "ตรวจและกู้คืน" ในหน้า ข้อมูล & สำรอง' }),
      h('div', { class: 'acc-row' }, [
        btn('ดาวน์โหลดข้อมูลในเครื่องนี้', function () { M.readLocal().then(function (L) { download('kloze-backup-' + stamp() + '.json', JSON.stringify(backupFromLocal(L))); say(m, 'ดาวน์โหลดแล้ว', 'ok'); }); }),
        btn('ดาวน์โหลดข้อมูลจากคลาวด์', function () { say(m, 'กำลังรวบรวมข้อมูลจากคลาวด์…', ''); cloudExport().then(function (b) { download('kloze-cloud-backup-' + stamp() + '.json', JSON.stringify(b)); say(m, 'ดาวน์โหลดแล้ว (ทรัพย์ ' + b.listings.length + ' · ลูกค้า ' + b.customers.length + ')', 'ok'); }).catch(function (e) { say(m, errText(e), 'err'); }); }, 'btn-p')]), m,
      h('p', { text: 'การสำรองและกู้คืนอัตโนมัติของฐานข้อมูลขึ้นกับแพ็กเกจของบริการคลาวด์ที่เจ้าของระบบเลือก แนะนำให้ดาวน์โหลดไฟล์สำรองเก็บไว้เองเป็นประจำ' })]);
  }
  function cloudExport() {
    return C.adapter().then(function (ad) {
      return Promise.all([ad.select('properties', 'id,client_id,data'), ad.select('customers', 'client_id,data'), ad.select('proposals', 'client_id,data'), ad.select('property_images', 'property_id,storage_path'), ad.select('brand_kits', 'data'), ad.select('user_settings', 'data'), ad.select('agent_profiles', '*')]).then(function (a) {
        var idc = {}; a[0].forEach(function (p) { idc[p.id] = p.client_id; }); var by = {};
        function toUrl(blob) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(blob); }); }
        return a[3].reduce(function (p, i) {
          return p.then(function () { return ad.download(i.storage_path).then(toUrl).then(function (u) { var idx = Number(i.storage_path.split('/').pop().split('-')[0]); (by[idc[i.property_id]] = by[idc[i.property_id]] || []).push({ idx: idx, dataUrl: u }); }); });
        }, Promise.resolve()).then(function () {
          var ag = a[6][0] || null, assets = [];
          var pull = function (path, kind) { return path ? ad.download(path).then(toUrl).then(function (u) { assets.push({ kind: kind, raw: u }); }) : Promise.resolve(); };
          return pull(ag && ag.logo_path, 'logo').then(function () { return pull(ag && ag.avatar_path, 'avatar'); }).then(function () {
            return M.toBackup({ properties: a[0], customers: a[1], proposals: a[2], imagesByProperty: by, brand: a[4][0] && a[4][0].data, settings: a[5][0] && a[5][0].data, agent: ag, assets: assets });
          });
        });
      });
    });
  }

  function privacyCard() {
    var exp = h('select', {}, [['0', 'ไม่หมดอายุ (ยกเลิกเองได้ทุกเมื่อ)'], ['7', '7 วัน'], ['30', '30 วัน'], ['90', '90 วัน']].map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
    var hide = h('input', { type: 'checkbox', id: 'p-hide' }), m = msgEl();
    client.from('profiles').select('privacy').maybeSingle().then(function (r) { var p = (r.data && r.data.privacy) || {}; exp.value = String(p.proposal_expiry_days || 0); hide.checked = !!p.hide_contact_on_public; if (!exp.value) exp.value = '0'; });
    return card('ความเป็นส่วนตัว', [
      h('p', { text: 'ตั้งค่าเริ่มต้นสำหรับข้อเสนอที่คุณเผยแพร่ออนไลน์ใหม่' }),
      field('ลิงก์ข้อเสนอหมดอายุอัตโนมัติ', exp),
      h('label', { for: 'p-hide', style: 'display:flex;gap:10px;align-items:center;font-weight:500' }, [hide, h('span', { text: 'ซ่อนเบอร์โทรและ LINE ในข้อเสนอออนไลน์ (ลูกค้าจะเห็นเฉพาะชื่อและแบรนด์)' })]),
      h('div', { class: 'acc-row' }, [btn('บันทึกการตั้งค่า', function () {
        client.from('profiles').update({ privacy: { proposal_expiry_days: Number(exp.value) || 0, hide_contact_on_public: hide.checked } }).eq('id', user.id).then(function (r) { say(m, r.error ? errText(r.error) : 'บันทึกแล้ว', r.error ? 'err' : 'ok'); });
      }, 'btn-p')]), m]);
  }

  function deleteCard() {
    var em = input('email', '', { autocomplete: 'off', placeholder: 'พิมพ์อีเมลของคุณเพื่อยืนยัน' }), pw = input('password', '', { autocomplete: 'current-password' }), m = msgEl();
    return card('ลบบัญชี', [
      h('p', { text: 'การลบบัญชีจะลบข้อมูลทั้งหมดของคุณบนคลาวด์อย่างถาวร ได้แก่ ทรัพย์ ลูกค้า ข้อเสนอ รูปภาพ และลิงก์ที่เผยแพร่ทั้งหมด ย้อนกลับไม่ได้ ข้อมูลที่อยู่ในเบราว์เซอร์ของเครื่องนี้จะไม่ถูกลบ ดาวน์โหลดไฟล์สำรองไว้ก่อนเสมอ' }),
      field('อีเมลของคุณ', em), field('รหัสผ่านปัจจุบัน', pw),
      h('div', { class: 'acc-row' }, [btn('ลบบัญชีและข้อมูลบนคลาวด์ถาวร', function () {
        if (em.value.trim().toLowerCase() !== String(user.email).toLowerCase()) return say(m, 'อีเมลที่พิมพ์ไม่ตรงกับบัญชีนี้', 'err');
        if (!pw.value) return say(m, 'กรอกรหัสผ่านปัจจุบัน', 'err');
        say(m, 'กำลังตรวจรหัสผ่าน…', '');
        C.auth.reauth(user.email, pw.value).then(function (r) { if (r.error) throw r; return C.adapter(); }).then(function (ad) {
          say(m, 'กำลังลบไฟล์รูปภาพ…', '');
          return ad.listFiles().then(function (files) { var parts = []; for (var i = 0; i < files.length; i += 100) parts.push(files.slice(i, i + 100)); return parts.reduce(function (p, part) { return p.then(function () { return ad.removeFiles(part); }); }, Promise.resolve()); })
            .then(function () { say(m, 'กำลังลบบัญชี…', ''); return ad.rpc('delete_my_account', {}); });
        }).then(function () { leaving = true; return C.auth.signOut('local'); }).then(function () { main.hidden = true; show('ลบบัญชีและข้อมูลบนคลาวด์แล้ว ข้อมูลในเบราว์เซอร์เครื่องนี้ยังอยู่ครบ'); }).catch(function (e) { say(m, 'ลบไม่สำเร็จ: ' + (e && e.message && /[ก-๙]/.test(e.message) ? e.message : errText(e)), 'err'); });
      }, 'btn-danger')]), m]);
  }

  /* ---------- boot ---------- */
  function render() {
    gate.hidden = true; main.hidden = false; main.textContent = '';
    var old = document.getElementById('acc-top'); if (old) old.remove();
    var tb = topBar(); tb.id = 'acc-top'; if (main.parentNode) main.parentNode.insertBefore(tb, main);
    [profileCard(), accountCard(), migrationCard(), publishedCard(), exportCard(), privacyCard(), sessionCard(), deleteCard()].forEach(function (c) { main.appendChild(c); });
    if (location.hash === '#signout') { try { history.scrollRestoration = 'manual'; } catch (e) {} window.scrollTo(0, 0); setTimeout(function () { window.scrollTo(0, 0); }, 80); }
  }
  if (!C || (!C.configured && !C._injected)) { notConfigured(); return; }
  C.need().then(function (c) {
    client = c;
    return new Promise(function (res) { setTimeout(res, 0); }).then(function () { return c.auth.getSession(); });
  }).then(function (r) {
    var s = r && r.data && r.data.session;
    if (!s) { gate.hidden = false; gate.textContent = ''; gate.appendChild(document.createTextNode('กรุณาเข้าสู่ระบบก่อน ')); gate.appendChild(h('a', { href: '/login/?next=/account/', text: 'เข้าสู่ระบบ' })); main.hidden = true; return; }
    user = s.user; render();
    C.auth.onChange(function (ev) { if (ev === 'SIGNED_OUT' && !leaving) location.assign('/login/'); });
  }).catch(function () { show('เชื่อมต่อบริการบัญชีไม่ได้ ลองใหม่อีกครั้งภายหลัง'); });
})();
