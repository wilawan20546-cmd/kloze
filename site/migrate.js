/* Kloze local → cloud migration engine (V6).
   - READ-ONLY on local data: nothing here ever writes to or deletes from IndexedDB / localStorage.
   - buildRows(local) is a pure function (no network, no storage) so it can be tested against the real database schema.
   - run(adapter, local) is idempotent: every record is upserted by (user_id, client_id), so running it again after an
     interruption (or twice by mistake) never creates duplicates. It ends with verify(), which reads the cloud back.
   - Works in the browser and in Node (tests). The adapter is the only thing that talks to a server. */
(function (root) {
  'use strict';
  var STAGES = { new: 1, contact: 1, viewing: 1, nego: 1, won: 1, hold: 1 };
  var LIMIT = { property: 250000, customer: 60000, proposal: 120000, brand: 18000, settings: 190000 };
  var MAX_IMG = 5 * 1024 * 1024;
  var LS = { contact: 'proagent.contact.v1', logo: 'proagent.logo.v1', avatar: 'proagent.avatar.v1', theme: 'proagent.theme.v1', hook: 'proagent.hook.v1', brand: 'kloze.brand.v1', proposals: 'kloze.proposals.v1' };

  function bytes(s) { return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).length : unescape(encodeURIComponent(s)).length; }
  function clone(o) { return JSON.parse(JSON.stringify(o).replace(/\\u0000/g, '')); }
  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function num(v) { if (v == null || v === '') return null; var n = Number(String(v).replace(/[,\s฿]|บาท/g, '')); return isFinite(n) && n >= 0 ? n : null; }
  function intIn(v, lo, hi) { var n = parseInt(v, 10); return isFinite(n) && n >= lo && n <= hi ? n : null; }
  function pct(v) { var n = num(v); return n != null && n <= 100 ? n : null; }
  function str(v, max) { if (v == null) return null; v = String(v).replace(/\u0000/g, ''); return v.length > max ? v.slice(0, max) : v; }
  function ymd(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || '') && !isNaN(Date.parse(v)) ? v : null; }
  function ms(v) { var n = Number(v); return isFinite(n) && n > 0 ? Math.round(n) : null; }
  function has(o, keys) { return keys.some(function (k) { return o[k] != null && String(o[k]).trim() !== ''; }); }
  function parseJSON(s) { try { return JSON.parse(s); } catch (e) { return undefined; } }
  function dataUrl(s) {
    var m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof s === 'string' ? s : '');
    if (!m) return null;
    var pad = (m[2].match(/=+$/) || [''])[0].length;
    return { ct: m[1], b64: m[2], bytes: Math.floor(m[2].length * 3 / 4) - pad };
  }
  function ext(ct) { return ct === 'image/png' ? 'png' : ct === 'image/webp' ? 'webp' : 'jpg'; }
  function canon(x) {
    if (Array.isArray(x)) return '[' + x.map(canon).join(',') + ']';
    if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(x[k]); }).join(',') + '}';
    return JSON.stringify(x === undefined ? null : x);
  }
  function sha256(s) {
    var c = root.crypto && root.crypto.subtle; if (!c) return Promise.reject(new Error('NO_WEBCRYPTO'));
    return c.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function b64bytes(b64) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function safe(s) { return String(s).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 40) || 'x'; }
  function chunk(a, n) { var o = []; for (var i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }

  /* ---------- pure: local records → cloud rows ---------- */
  function buildRows(local) {
    local = local || {};
    var ls = local.ls || {};
    var out = { properties: [], images: [], customers: [], requirements: [], deals: [], commissions: [], proposals: [], brand: null, settings: null, agent: null, assets: [], skipped: [] };
    var seen = {}, propIds = {}, custIds = {};
    function skip(kind, id, reason) { out.skipped.push({ kind: kind, id: id == null ? null : String(id), reason: reason }); }

    (local.listings || []).forEach(function (r) {
      if (!isObj(r) || r.id == null || r.id === '') return skip('property', r && r.id, 'ไม่มี id');
      var cid = String(r.id).slice(0, 120);
      if (seen['p' + cid]) return skip('property', cid, 'id ซ้ำ');
      seen['p' + cid] = 1;
      var d = clone(r), imgs = [];
      if (Array.isArray(d.photos)) d.photos = d.photos.map(function (p, i) {
        var u = dataUrl(p); if (!u) return p;              // non-data entries (e.g. a web URL) stay inside the record
        if (u.bytes > MAX_IMG) { skip('image', cid + '#' + i, 'รูปใหญ่เกิน 5 MB'); return null; }
        imgs.push({ property_client_id: cid, idx: i, ct: u.ct, b64: u.b64, bytes: u.bytes }); return null;
      });
      if (bytes(JSON.stringify(d)) > LIMIT.property) return skip('property', cid, 'ข้อมูลใหญ่เกินกำหนด');
      propIds[cid] = 1;
      out.properties.push({ client_id: cid, deal: r.deal === 'sale' || r.deal === 'rent' ? r.deal : null, ptype: str(r.ptype, 40), name: str(r.name, 300), status: str(r.status, 40), data: d, client_updated_at: ms(r.updatedAt) || ms(r.createdAt) });
      imgs.forEach(function (i) { out.images.push(i); });
    });

    (local.customers || []).forEach(function (r) {
      if (!isObj(r) || r.id == null || r.id === '') return skip('customer', r && r.id, 'ไม่มี id');
      var cid = String(r.id).slice(0, 120);
      if (seen['c' + cid]) return skip('customer', cid, 'id ซ้ำ');
      seen['c' + cid] = 1;
      var d = clone(r);
      if (bytes(JSON.stringify(d)) > LIMIT.customer) return skip('customer', cid, 'ข้อมูลใหญ่เกินกำหนด');
      custIds[cid] = 1;
      out.customers.push({ client_id: cid, name: str(r.name, 200), stage: STAGES[r.stage] ? r.stage : null, follow_date: ymd(r.follow), data: d, client_updated_at: ms(r.updatedAt) || ms(r.createdAt) });
      if (has(r, ['bmin', 'bmax', 'loc', 'bed', 'bath', 'extra'])) out.requirements.push({ customer_client_id: cid, label: 'primary', deal: r.deal === 'sale' || r.deal === 'rent' ? r.deal : null, ptype: str(r.ptype, 40), budget_min: num(r.bmin), budget_max: num(r.bmax), location: str(r.loc, 300), bedrooms: intIn(r.bed, 0, 99), bathrooms: intIn(r.bath, 0, 99), extra: str(r.extra, 2000) });
      if (has(r, ['dealProp', 'dealValue', 'commRate', 'coShare', 'received'])) {
        out.deals.push({ customer_client_id: cid, property_client_id: propIds[String(r.dealProp)] ? String(r.dealProp) : null, stage: r.stage === 'won' ? 'won' : 'open', deal_value: num(r.dealValue), closed_on: null, data: { dealProp: str(r.dealProp, 300), recvDate: ymd(r.recvDate) } });
        if (has(r, ['dealValue', 'commRate', 'coShare', 'received'])) out.commissions.push({ customer_client_id: cid, deal_value: num(r.dealValue), rate_percent: pct(r.commRate), co_share_percent: pct(r.coShare), received: num(r.received), received_on: ymd(r.recvDate) });
      }
    });

    var pr = parseJSON(ls[LS.proposals]);
    if (Array.isArray(pr)) pr.forEach(function (p) {
      if (!isObj(p) || p.id == null) return skip('proposal', p && p.id, 'ไม่มี id');
      var cid = String(p.id).slice(0, 120);
      if (seen['q' + cid]) return skip('proposal', cid, 'id ซ้ำ');
      seen['q' + cid] = 1;
      var d = clone(p);
      if (bytes(JSON.stringify(d)) > LIMIT.proposal) return skip('proposal', cid, 'ข้อมูลใหญ่เกินกำหนด');
      var sent = ms(p.sentAt);
      out.proposals.push({ client_id: cid, title: str(p.title, 300), customer_client_id: p.custId != null && custIds[String(p.custId)] ? String(p.custId) : null, status: p.status === 'sent' ? 'sent' : 'draft', sent_at: sent ? new Date(sent).toISOString() : null, data: d, client_updated_at: ms(p.updatedAt) || ms(p.savedAt) || ms(p.createdAt) });
    });
    else if (ls[LS.proposals] != null) skip('proposal', null, 'รูปแบบข้อมูลข้อเสนอไม่ถูกต้อง');

    var br = parseJSON(ls[LS.brand]);
    if (isObj(br)) { if (bytes(JSON.stringify(br)) <= LIMIT.brand) out.brand = clone(br); else skip('brand', null, 'ใหญ่เกินกำหนด'); }
    var st = {};[LS.theme, LS.hook].forEach(function (k) { if (typeof ls[k] === 'string' && ls[k].length < 20000) st[k] = ls[k]; });
    if (Object.keys(st).length) out.settings = st;
    var ct = parseJSON(ls[LS.contact]);
    if (isObj(ct) && has(ct, ['n', 'p', 'l', 'c'])) out.agent = { display_name: str(ct.n, 120), phone: str(ct.p, 40), line_id: str(ct.l, 120), company: str(ct.c, 160) };
    [['logo', LS.logo], ['avatar', LS.avatar]].forEach(function (a) {
      var raw = ls[a[1]]; if (raw == null) return;
      var v = parseJSON(raw); var u = dataUrl(typeof v === 'string' ? v : raw);
      if (!u) return skip(a[0], null, 'รูปแบบไม่รองรับ');
      if (u.bytes > MAX_IMG) return skip(a[0], null, 'ใหญ่เกิน 5 MB');
      out.assets.push({ kind: a[0], ct: u.ct, b64: u.b64, bytes: u.bytes, raw: raw });
    });
    out.counts = counts(out);
    return out;
  }
  function counts(o) {
    return { properties: o.properties.length, images: o.images.length, customers: o.customers.length, requirements: o.requirements.length, deals: o.deals.length, commissions: o.commissions.length, proposals: o.proposals.length, brand: o.brand ? 1 : 0, settings: o.settings ? 1 : 0, agent: o.agent ? 1 : 0, assets: o.assets.length, skipped: o.skipped.length };
  }
  function digest(rows) {
    var k = function (a) { return a.map(function (x) { return [x.client_id, x.client_updated_at, x.name || x.title || '']; }); };
    return sha256(canon({ p: k(rows.properties), c: k(rows.customers), q: k(rows.proposals), i: rows.images.map(function (x) { return [x.property_client_id, x.idx, x.bytes]; }), b: rows.brand, s: rows.settings, a: rows.agent }));
  }

  /* ---------- cloud rows → backup JSON in the app's existing format (restorable with the existing restore button) ---------- */
  function toBackup(cloud) {
    var listings = (cloud.properties || []).map(function (p) {
      var d = clone(p.data), imgs = (cloud.imagesByProperty && cloud.imagesByProperty[p.client_id]) || [];
      if (!Array.isArray(d.photos) && imgs.length) d.photos = [];
      imgs.forEach(function (i) { d.photos[i.idx] = i.dataUrl; });
      return d;
    });
    var settings = {}, ls = cloud.settings || {};
    Object.keys(ls).forEach(function (k) { settings[k] = ls[k]; });
    if (cloud.brand) settings[LS.brand] = JSON.stringify(cloud.brand);
    if ((cloud.proposals || []).length) settings[LS.proposals] = JSON.stringify(cloud.proposals.map(function (p) { return p.data; }));
    var a = cloud.agent; if (a) settings[LS.contact] = JSON.stringify({ n: a.display_name || '', p: a.phone || '', l: a.line_id || '', c: a.company || '' });
    (cloud.assets || []).forEach(function (x) { settings[x.kind === 'logo' ? LS.logo : LS.avatar] = x.raw; });
    return { app: 'kloze', schema_version: 2, exportedAt: new Date().toISOString(), source: 'cloud', listings: listings, customers: (cloud.customers || []).map(function (c) { return clone(c.data); }), feed: [], settings: settings };
  }

  /* ---------- reading local data (browser only; never writes) ---------- */
  function readLocal(win) {
    win = win || root;
    var idb = win.indexedDB, ls = {};
    Object.keys(LS).forEach(function (k) { try { var v = win.localStorage.getItem(LS[k]); if (v != null) ls[LS[k]] = v; } catch (e) {} });
    function all(db, name) {
      return new Promise(function (res, rej) {
        if (!db.objectStoreNames.contains(name)) return res([]);
        var r = db.transaction(name, 'readonly').objectStore(name).getAll(); r.onsuccess = function () { res(r.result || []); }; r.onerror = function () { rej(r.error); };
      });
    }
    return new Promise(function (res) {
      if (!idb) return res({ listings: [], customers: [], feed: [], ls: ls });
      var req = idb.open('proagent.listings');
      // If the database does not exist yet, opening would CREATE an empty one and could break the app's own upgrade. Cancel instead.
      req.onupgradeneeded = function () { try { req.transaction.abort(); } catch (e) {} };
      req.onerror = function () { res({ listings: [], customers: [], feed: [], ls: ls }); };
      req.onsuccess = function () {
        var db = req.result;
        Promise.all([all(db, 'listings'), all(db, 'customers'), all(db, 'feed')]).then(function (a) { db.close(); res({ listings: a[0], customers: a[1], feed: a[2], ls: ls }); }, function () { db.close(); res({ listings: [], customers: [], feed: [], ls: ls }); });
      };
    });
  }

  /* ---------- the runner ---------- */
  function run(adapter, local, opts) {
    opts = opts || {};
    var rows = buildRows(local), uid = adapter.userId(), tick = opts.onProgress || function () {}, runId = null, B = 50;
    function guard() { if (opts.signal && opts.signal.aborted) { var e = new Error('ABORTED'); e.name = 'AbortError'; throw e; } }
    function step(phase, done, total) { tick({ phase: phase, done: done, total: total }); }
    var maps = { properties: {}, customers: {}, proposals: {} };
    function upsertBatches(table, list, onConflict, phase) {
      var done = 0; step(phase, 0, list.length);
      return chunk(list, B).reduce(function (p, part) {
        return p.then(function () { guard(); return adapter.upsert(table, part, onConflict, (table === 'properties' || table === 'customers' || table === 'proposals') ? 'id,client_id' : 'id').then(function (ret) { (ret || []).forEach(function (r) { if (maps[table] && r.client_id != null) maps[table][r.client_id] = r.id; }); done += part.length; step(phase, done, list.length); }); });
      }, Promise.resolve());
    }
    function strip(a, drop) { return a.map(function (r) { var o = {}; Object.keys(r).forEach(function (k) { if (drop.indexOf(k) < 0) o[k] = r[k]; }); return o; }); }

    return digest(rows).then(function (dg) {
      return adapter.insert('migration_runs', { source_digest: dg, status: 'started', counts: rows.counts }).then(function (r) { runId = r.id; return dg; });
    }).then(function () {
      return upsertBatches('properties', rows.properties, 'user_id,client_id', 'properties');
    }).then(function () {
      return upsertBatches('customers', rows.customers, 'user_id,client_id', 'customers');
    }).then(function () {
      var reqs = rows.requirements.map(function (r) { var o = strip([r], ['customer_client_id'])[0]; o.customer_id = maps.customers[r.customer_client_id]; return o; }).filter(function (r) { return r.customer_id; });
      return upsertBatches('customer_requirements', reqs, 'customer_id,label', 'requirements');
    }).then(function () {
      var ds = rows.deals.map(function (r) { var o = strip([r], ['customer_client_id', 'property_client_id'])[0]; o.customer_id = maps.customers[r.customer_client_id]; o.property_id = r.property_client_id ? maps.properties[r.property_client_id] || null : null; return o; }).filter(function (r) { return r.customer_id; });
      return upsertBatches('deals', ds, 'user_id,customer_id', 'deals').then(function () { return adapter.select('deals', 'id,customer_id'); }).then(function (cur) {
        var byCust = {}; cur.forEach(function (d) { byCust[d.customer_id] = d.id; });
        var cs = rows.commissions.map(function (r) { var o = strip([r], ['customer_client_id'])[0]; o.deal_id = byCust[maps.customers[r.customer_client_id]]; return o; }).filter(function (r) { return r.deal_id; });
        return upsertBatches('commissions', cs, 'deal_id', 'commissions');
      });
    }).then(function () {
      var ps = rows.proposals.map(function (r) { var o = strip([r], ['customer_client_id'])[0]; o.customer_id = r.customer_client_id ? maps.customers[r.customer_client_id] || null : null; return o; });
      return upsertBatches('proposals', ps, 'user_id,client_id', 'proposals');
    }).then(function () {
      // images: content-addressed paths, so re-running never re-uploads or duplicates; stale cloud images of these properties are reconciled
      var want = {}, imgRows = [], n = 0; step('images', 0, rows.images.length);
      return rows.images.reduce(function (p, im) {
        return p.then(function () {
          guard();
          return Promise.all([sha256(im.b64), sha256(im.property_client_id)]).then(function (hh) {
            var path = uid + '/p/' + safe(im.property_client_id) + '-' + hh[1].slice(0, 8) + '/' + im.idx + '-' + hh[0].slice(0, 10) + '.' + ext(im.ct);
            (want[im.property_client_id] = want[im.property_client_id] || {})[path] = 1;
            return adapter.uploadImage(path, b64bytes(im.b64), im.ct).then(function () {
              imgRows.push({ property_id: maps.properties[im.property_client_id], storage_path: path, sort_order: Math.min(im.idx, 200), content_type: im.ct, bytes: im.bytes });
              n++; step('images', n, rows.images.length);
            });
          });
        });
      }, Promise.resolve()).then(function () {
        return chunk(imgRows, B).reduce(function (p, part) { return p.then(function () { guard(); return adapter.upsert('property_images', part, 'user_id,storage_path', 'id,property_id,storage_path'); }); }, Promise.resolve());
      }).then(function () { return adapter.select('property_images', 'id,property_id,storage_path'); }).then(function (cur) {
        var mine = {}; Object.keys(maps.properties).forEach(function (c) { mine[maps.properties[c]] = c; });
        var stale = cur.filter(function (r) { var c = mine[r.property_id]; return c && !(want[c] && want[c][r.storage_path]); });
        if (!stale.length) return;
        return adapter.removeRows('property_images', stale.map(function (r) { return r.id; })).then(function () { return adapter.removeFiles(stale.map(function (r) { return r.storage_path; })); });
      });
    }).then(function () {
      guard(); step('settings', 0, 1);
      var jobs = [];
      if (rows.brand) jobs.push(adapter.upsert('brand_kits', [{ data: rows.brand }], 'user_id', 'user_id'));
      if (rows.settings) jobs.push(adapter.upsert('user_settings', [{ data: rows.settings }], 'user_id', 'user_id'));
      return Promise.all(jobs);
    }).then(function () {
      var a = rows.agent ? Object.assign({}, rows.agent) : null;
      return rows.assets.reduce(function (p, as) {
        return p.then(function () { return sha256(as.b64).then(function (h) { var path = uid + '/brand/' + as.kind + '-' + h.slice(0, 10) + '.' + ext(as.ct); return adapter.uploadImage(path, b64bytes(as.b64), as.ct).then(function () { a = a || {}; a[as.kind === 'logo' ? 'logo_path' : 'avatar_path'] = path; }); }); });
      }, Promise.resolve()).then(function () { return a ? adapter.upsert('agent_profiles', [a], 'user_id', 'user_id') : null; });
    }).then(function () {
      guard(); step('verify', 0, 1);
      return verify(adapter, rows);
    }).then(function (rep) {
      return adapter.update('migration_runs', { status: rep.ok ? 'completed' : 'failed', verification: { ok: rep.ok, checks: rep.checks.map(function (c) { return { name: c.name, expected: c.expected, actual: c.actual, ok: c.ok }; }), skipped: rows.skipped.length }, finished_at: new Date().toISOString() }, { id: runId }).then(function () { step('done', 1, 1); return { ok: rep.ok, report: rep, rows: rows, runId: runId }; });
    }).catch(function (e) {
      var st = e && e.name === 'AbortError' ? 'interrupted' : 'failed';
      var fin = runId ? adapter.update('migration_runs', { status: st, finished_at: new Date().toISOString() }, { id: runId }).catch(function () {}) : Promise.resolve();
      return fin.then(function () { throw e; });
    });
  }

  /* ---------- verification: read the cloud back and compare with what we meant to upload ---------- */
  function verify(adapter, rows) {
    var checks = [];
    function add(name, expected, actual) { checks.push({ name: name, expected: expected, actual: actual, ok: expected === actual }); }
    function cmp(table, cols, list, label) {
      return adapter.select(table, cols).then(function (cur) {
        var by = {}; cur.forEach(function (r) { by[r.client_id] = r; });
        return Promise.all(list.map(function (l) { var r = by[l.client_id]; return Promise.resolve(r && canon(r.data) === canon(l.data) && Number(r.client_updated_at || 0) === Number(l.client_updated_at || 0)); })).then(function (oks) {
          add(label + ': ครบทุกรายการและเนื้อหาตรงกัน', list.length, oks.filter(Boolean).length);
        });
      });
    }
    return cmp('properties', 'client_id,data,client_updated_at', rows.properties, 'ทรัพย์')
      .then(function () { return cmp('customers', 'client_id,data,client_updated_at', rows.customers, 'ลูกค้า'); })
      .then(function () { return cmp('proposals', 'client_id,data,client_updated_at', rows.proposals, 'ข้อเสนอ'); })
      .then(function () { return adapter.select('property_images', 'storage_path,property_id'); })
      .then(function (imgs) {
        var have = {}; imgs.forEach(function (i) { have[i.storage_path] = 1; });
        return adapter.listFiles().then(function (files) {
          var fs = {}; files.forEach(function (f) { fs[f] = 1; });
          var wantN = rows.images.length, got = imgs.filter(function (i) { return fs[i.storage_path]; }).length;
          add('รูปทรัพย์: อยู่ในที่เก็บส่วนตัวครบ', wantN, Math.min(got, wantN));
        });
      })
      .then(function () { return adapter.select('customer_requirements', 'customer_id'); }).then(function (r) { add('ความต้องการลูกค้า', rows.requirements.length, r.length >= rows.requirements.length ? rows.requirements.length : r.length); })
      .then(function () { return adapter.select('commissions', 'deal_id'); }).then(function (r) { add('ค่าคอมมิชชัน', rows.commissions.length, r.length >= rows.commissions.length ? rows.commissions.length : r.length); })
      .then(function () { return adapter.select('properties', 'client_id'); }).then(function (r) { var u = {}; r.forEach(function (x) { u[x.client_id] = (u[x.client_id] || 0) + 1; }); add('ไม่มีรายการซ้ำ (ทรัพย์)', 0, Object.keys(u).filter(function (k) { return u[k] > 1; }).length); })
      .then(function () { return { ok: checks.every(function (c) { return c.ok; }), checks: checks }; });
  }

  root.KlozeMigrate = { buildRows: buildRows, digest: digest, counts: counts, readLocal: readLocal, run: run, verify: verify, toBackup: toBackup, canon: canon, dataUrl: dataUrl, b64bytes: b64bytes, LS: LS };
})(typeof window !== 'undefined' ? window : globalThis);
