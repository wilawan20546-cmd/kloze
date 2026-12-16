/* Public proposal viewer. Fetches ONE published proposal through the get_public_proposal() function (the only thing the
   anonymous role may call) and shows it inside a sandboxed iframe: no scripts, no same-origin access, no top navigation. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var state = $('pstate'), cfg = window.KLOZE_CLOUD || {};
  var m = location.pathname.match(/^\/p\/([a-f0-9]{48})\/?$/), slug = m && m[1];
  var URLRX = /^https:\/\/[a-z0-9]{10,40}\.supabase\.(co|in)$/, url = String(cfg.url || '').replace(/\/+$/, '');
  function gone(t) { state.textContent = t || 'ไม่พบข้อเสนอนี้ ลิงก์อาจผิด หมดอายุ หรือถูกยกเลิกการเผยแพร่แล้ว ติดต่อตัวแทนที่ส่งลิงก์ให้คุณ'; document.title = 'ไม่พบข้อเสนอ'; }
  function role(k) { if (/^sb_secret_/.test(k)) return 'service_role'; if (/^sb_publishable_/.test(k)) return 'anon'; try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role || ''; } catch (e) { return ''; } }
  if (!slug) return gone();
  if (!URLRX.test(url) || typeof cfg.anonKey !== 'string' || !cfg.anonKey || role(cfg.anonKey) === 'service_role' || !role(cfg.anonKey)) return gone('ระบบข้อเสนอออนไลน์ยังไม่เปิดใช้งาน');
  fetch(url + '/rest/v1/rpc/get_public_proposal', { method: 'POST', headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ p_slug: slug }), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(function (rows) {
      var row = Array.isArray(rows) ? rows[0] : null;
      if (!row || typeof row.html !== 'string' || !row.html) return gone();
      var html = row.html;
      html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, function (x) { return x + '<base target="_blank"><meta name="referrer" content="no-referrer">'; }) : '<base target="_blank">' + html;
      var f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox');
      f.setAttribute('referrerpolicy', 'no-referrer');
      f.setAttribute('title', row.title || 'ข้อเสนอทรัพย์');
      f.srcdoc = html;
      var main = $('pmain'); main.textContent = ''; main.appendChild(f);
      document.title = (row.title ? String(row.title).slice(0, 120) + ' · ' : '') + 'ข้อเสนอทรัพย์';
      $('pbar').hidden = false;
      $('pshare').addEventListener('click', function () {
        var box = $('pqr'), open = box.hidden; box.hidden = !open; this.setAttribute('aria-expanded', String(open));
        if (open && !$('pqr-img').firstChild && typeof window.qrcode === 'function') {
          try { var q = window.qrcode(0, 'M'); q.addData(location.href); q.make(); $('pqr-img').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) {}
        }
      });
      $('pcopy').addEventListener('click', function () { var t = $('pcopymsg'); (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(function () { t.textContent = 'คัดลอกแล้ว'; }, function () { t.textContent = location.href; }); });
    })
    .catch(function () { gone('เปิดข้อเสนอไม่ได้ในขณะนี้ ลองใหม่อีกครั้ง'); });
})();
