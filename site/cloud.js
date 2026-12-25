/* Kloze cloud client (V6): the only file that talks to Supabase.
   - Configuration comes from site/config.js (window.KLOZE_CLOUD = { url, anonKey }). Nothing is hardcoded here.
   - Only the PUBLIC anon / publishable key belongs in config.js. A service_role / secret key is refused on sight.
   - Until KLOZE_CLOUD is filled in, KlozeCloud.configured === false and the pages keep showing "ระบบบัญชียังไม่เปิดใช้งาน".
   - supabase-js is self-hosted at /site/vendor/supabase.js (the pages' CSP only allows our own scripts). */
(function (w) {
  'use strict';
  var cfg = w.KLOZE_CLOUD || {}, URLRX = /^https:\/\/[a-z0-9]{10,40}\.supabase\.(co|in)$/;
  var sb = null, booting = null, BUCKET = 'kloze-private';

  function cleanUrl() { return String(cfg.url || '').replace(/\/+$/, ''); }
  function keyRole(k) {   // legacy JWT keys carry a role claim; new-style keys are recognisable by prefix
    k = String(k || '');
    if (/^sb_secret_/.test(k)) return 'service_role';
    if (/^sb_publishable_/.test(k)) return 'anon';
    try { var p = JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return p.role || ''; } catch (e) { return ''; }
  }
  var unsafeKey = keyRole(cfg.anonKey) === 'service_role';
  var configured = !unsafeKey && URLRX.test(cleanUrl()) && typeof cfg.anonKey === 'string' && cfg.anonKey.length > 30 && keyRole(cfg.anonKey) !== '';

  function thaiError(e) {
    var m = String(e && (e.code || e.message) || e || ''), t = String(e && e.message || '');
    if (/invalid.login|invalid_credentials/i.test(m + t)) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
    if (/not.confirmed|email_not_confirmed/i.test(m + t)) return 'ยังไม่ได้ยืนยันอีเมล ตรวจกล่องจดหมาย (รวมถึงสแปม) แล้วกดลิงก์ยืนยัน';
    if (/rate.limit|over_email_send|over_request|429/i.test(m + t)) return 'ทำรายการถี่เกินไป รอสักครู่แล้วลองใหม่';
    if (/weak_password|password.*(short|least|weak)/i.test(m + t)) return 'รหัสผ่านง่ายเกินไป ใช้อย่างน้อย 8 ตัวอักษรและไม่เดาง่าย';
    if (/same_password|different from the old/i.test(m + t)) return 'รหัสผ่านใหม่ต้องไม่ซ้ำรหัสเดิม';
    if (/session.*(missing|not found)|not.authenticated|jwt/i.test(m + t)) return 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง';
    if (/failed to fetch|network|load failed/i.test(m + t)) return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่';
    var cd = String(e && (e.status || e.code) || '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 40);
    return 'ดำเนินการไม่สำเร็จ ลองใหม่อีกครั้ง' + (cd ? ' (รหัส ' + cd + ')' : '');
  }
  function fail(e) { return { error: (e && e.code) || 'CLOUD_ERROR', message: thaiError(e) }; }
  function unwrap(r) { if (r.error) throw r.error; return r.data; }

  function loadVendor() {
    if (w.supabase && w.supabase.createClient) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = '/site/vendor/supabase.js'; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { rej(new Error('vendor load failed')); };
      document.head.appendChild(s);
    });
  }
  function boot() {
    if (sb) return Promise.resolve(sb);
    if (!configured) return Promise.resolve(null);
    if (!booting) booting = loadVendor().then(function () {
      sb = w.supabase.createClient(cleanUrl(), cfg.anonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      return sb;
    });
    return booting;
  }
  function need() { return boot().then(function (c) { if (!c) throw { code: 'AUTH_NOT_CONFIGURED', message: 'not configured' }; return c; }); }

  var auth = {
    signUp: function (d) {
      return need().then(function (c) {
        return c.auth.signUp({ email: d.email, password: d.password, options: { data: { display_name: String(d.name || '').slice(0, 120) }, emailRedirectTo: location.origin + '/account/' } });
      }).then(function (r) {
        if (r.error) return fail(r.error);
        // with email confirmation on, no session is returned: tell the user to check their inbox (also true for already-registered emails, by design)
        if (r.data && r.data.session) return { redirect: '/app/' };
        return { notice: 'ส่งลิงก์ยืนยันไปที่อีเมลของคุณแล้ว กดลิงก์ในอีเมลเพื่อเปิดใช้บัญชี (ถ้าไม่พบ ดูในโฟลเดอร์สแปม)' };
      }, fail);
    },
    signIn: function (d) {
      return need().then(function (c) { return c.auth.signInWithPassword({ email: d.email, password: d.password }); })
        .then(function (r) { return r.error ? fail(r.error) : { redirect: '/app/' }; }, fail);
    },
    signOut: function (scope) { return need().then(function (c) { return c.auth.signOut({ scope: scope || 'local' }); }).then(function (r) { return r.error ? fail(r.error) : {}; }, fail); },
    getSession: function () { return need().then(function (c) { return c.auth.getSession(); }).then(function (r) { return r.error ? fail(r.error) : { session: r.data.session }; }, fail); },
    resetPassword: function (email) { return need().then(function (c) { return c.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/reset/' }); }).then(function (r) { return r.error ? fail(r.error) : {}; }, fail); },
    updatePassword: function (pw) { return need().then(function (c) { return c.auth.updateUser({ password: pw }); }).then(function (r) { return r.error ? fail(r.error) : {}; }, fail); },
    updateEmail: function (email) { return need().then(function (c) { return c.auth.updateUser({ email: email }, { emailRedirectTo: location.origin + '/account/' }); }).then(function (r) { return r.error ? fail(r.error) : {}; }, fail); },
    resendConfirmation: function (email) { return need().then(function (c) { return c.auth.resend({ type: 'signup', email: email, options: { emailRedirectTo: location.origin + '/account/' } }); }).then(function (r) { return r.error ? fail(r.error) : {}; }, fail); },
    onChange: function (fn) { return need().then(function (c) { return c.auth.onAuthStateChange(function (ev, s) { fn(ev, s); }); }, function () {}); },
    reauth: function (email, pw) { return need().then(function (c) { return c.auth.signInWithPassword({ email: email, password: pw }); }).then(function (r) { return r.error ? fail(r.error) : {}; }, fail); }
  };

  /* data adapter used by KlozeMigrate and the account page (same contract the tests exercise) */
  function adapter(client, uid) {
    function page(table, cols) {
      var out = [], from = 0, size = 1000;
      function next() { return client.from(table).select(cols).range(from, from + size - 1).then(function (r) { var d = unwrap(r); out = out.concat(d); if (d.length === size) { from += size; return next(); } return out; }); }
      return next();
    }
    function files(prefix) {
      var out = [];
      function walk(p) {
        function pg(off) {
          return client.storage.from(BUCKET).list(p, { limit: 100, offset: off, sortBy: { column: 'name', order: 'asc' } }).then(function (r) {
            var d = unwrap(r), dirs = [];
            d.forEach(function (o) { if (o.id === null || o.metadata == null) dirs.push(o.name); else out.push(p ? p + '/' + o.name : o.name); });
            return dirs.reduce(function (pr, n) { return pr.then(function () { return walk(p ? p + '/' + n : n); }); }, Promise.resolve()).then(function () { return d.length === 100 ? pg(off + 100) : null; });
          });
        }
        return pg(0);
      }
      return walk(prefix).then(function () { return out; });
    }
    return {
      userId: function () { return uid; },
      upsert: function (t, rows, onConflict, sel) { return client.from(t).upsert(rows, { onConflict: onConflict }).select(sel || 'id').then(unwrap); },
      insert: function (t, row) { return client.from(t).insert(row).select('id').single().then(unwrap); },
      update: function (t, patch, match) { return client.from(t).update(patch).match(match).then(function (r) { if (r.error) throw r.error; return {}; }); },
      select: function (t, cols) { return page(t, cols); },
      removeRows: function (t, ids) { return client.from(t).delete().in('id', ids).then(function (r) { if (r.error) throw r.error; return {}; }); },
      uploadImage: function (path, bytes, ct) { return client.storage.from(BUCKET).upload(path, bytes, { contentType: ct, upsert: true, cacheControl: '3600' }).then(unwrap); },
      removeFiles: function (paths) { return client.storage.from(BUCKET).remove(paths).then(unwrap); },
      listFiles: function () { return files(uid); },
      download: function (path) { return client.storage.from(BUCKET).download(path).then(unwrap); },
      rpc: function (fn, args) { return client.rpc(fn, args).then(unwrap); }
    };
  }
  function userAdapter() {
    return need().then(function (c) { return c.auth.getUser().then(function (r) { if (r.error || !r.data.user) throw { code: 'NO_SESSION', message: 'jwt' }; return adapter(c, r.data.user.id); }); });
  }

  /* wire the existing login / register pages (they talk to KlozeAuth only) */
  if (configured && w.KlozeAuth && /^\/(login|register)\//.test(location.pathname)) {
    boot().then(function () { w.KlozeAuth.configure({ name: 'supabase', signIn: auth.signIn, signUp: auth.signUp, signOut: function () { return auth.signOut('local'); }, getSession: auth.getSession }); }, function () {});
  }

  w.KlozeCloud = {
    configured: configured, unsafeKey: unsafeKey, auth: auth, boot: boot, need: need, adapter: userAdapter, thaiError: thaiError,
    BUCKET: BUCKET,
    /* dependency injection for tests: supply any object with the supabase-js client surface */
    _use: function (client) { sb = client; booting = Promise.resolve(client); this._injected = true; return this; }
  };
})(window);
