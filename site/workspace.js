/* Kloze workspaces: each signed-in account gets its own local data in this browser.
   Loaded FIRST on /app/ and /account/, before any code opens IndexedDB or reads localStorage.
   - The data that already exists in this browser ("legacy": IndexedDB 'proagent.listings' + the proagent.* / kloze.* keys) is never renamed,
     copied or deleted. It simply belongs to ONE account: the first one that signs in here and confirms it is theirs.
   - Every other account gets an empty workspace of its own (names carry a suffix / prefix). Signed out after the legacy data was claimed = an empty guest workspace.
   - Nothing is deleted anywhere; switching accounts only changes which names the app opens. */
(function () {
  var W = window, LS, SP;
  try { LS = W.localStorage; SP = W.Storage && W.Storage.prototype; } catch (e) { return; }
  if (!LS || !SP || !W.indexedDB || W.KlozeWS) return;
  var rGet = SP.getItem, rSet = SP.setItem, rRem = SP.removeItem;
  var MAPK = 'kloze.wsmap.v1';
  var PER = /^(proagent\.|kloze\.(proposals|brand|sched|schedule|basket|lastBackup|localOwner)\b)/;   // per-workspace keys; UI prefs (motion, sidebar, views) stay shared
  function rawGet(k) { try { return rGet.call(LS, k); } catch (e) { return null; } }
  function rawSet(k, v) { try { rSet.call(LS, k, v); } catch (e) {} }
  function sessionUser() {
    try {
      for (var i = 0; i < LS.length; i++) {
        var k = LS.key(i);
        if (/^sb-.+-auth-token$/.test(k)) { var s = JSON.parse(rawGet(k) || 'null'); var u = s && (s.user || (s.currentSession && s.currentSession.user)); if (u && u.id) return { id: String(u.id), email: u.email || '' }; }
      }
    } catch (e) {}
    return null;
  }
  function legacyHasKeys() {
    for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (PER.test(k) && k !== 'kloze.localOwner.v1') return true; }
    return false;
  }
  var map; try { map = JSON.parse(rawGet(MAPK) || '{}') || {}; } catch (e) { map = {}; }
  var me = sessionUser(), ws = '';              // '' = the legacy (original) names
  if (!me) { ws = map.owner ? 'guest' : ''; }
  else if (map.owner === me.id) ws = '';
  else if (!map.owner) {
    var mine = true;
    if (legacyHasKeys() && !(map.declined && map.declined[me.id])) {
      var q = 'พบข้อมูลที่เก็บในเบราว์เซอร์เครื่องนี้ไว้ก่อนมีบัญชี\n\nเป็นข้อมูลของบัญชี ' + (me.email || 'นี้') + ' ใช่ไหม\n\nตกลง = ใช่ ใช้ข้อมูลนี้กับบัญชีนี้ (ข้อมูลบัญชีอื่นที่ล็อกอินในเครื่องนี้จะไม่เห็น)\nยกเลิก = ไม่ใช่ เริ่มบัญชีนี้แบบว่างเปล่า (ข้อมูลเดิมยังอยู่ ไม่ถูกลบ)';
      try { mine = W.confirm(q); } catch (e) { mine = true; }
    } else if (map.declined && map.declined[me.id]) mine = false;
    if (mine) { map.owner = me.id; map.ownerEmail = me.email || ''; ws = ''; }
    else { map.declined = map.declined || {}; map.declined[me.id] = true; ws = 'u.' + me.id; }
    rawSet(MAPK, JSON.stringify(map));
  } else ws = 'u.' + me.id;
  var P = ws ? 'ws.' + ws + '.' : '';
  function key(k) { return (P && typeof k === 'string' && PER.test(k)) ? P + k : k; }
  SP.getItem = function (k) { return this === LS ? rGet.call(this, key(k)) : rGet.apply(this, arguments); };
  SP.setItem = function (k, v) { return this === LS ? rSet.call(this, key(k), v) : rSet.apply(this, arguments); };
  SP.removeItem = function (k) { return this === LS ? rRem.call(this, key(k)) : rRem.apply(this, arguments); };
  if (ws) {
    var IP = W.IDBFactory && W.IDBFactory.prototype;
    var dbn = function (n) { return (typeof n === 'string' && /^(proagent|kloze)\.(?!wsmap)/.test(n)) ? n + '@' + ws : n; };
    if (IP) {
      var oOpen = IP.open, oDel = IP.deleteDatabase;
      IP.open = function (n, v) { return v === undefined ? oOpen.call(this, dbn(n)) : oOpen.call(this, dbn(n), v); };
      IP.deleteDatabase = function (n) { return oDel.call(this, dbn(n)); };
    }
  }
  W.KlozeWS = { id: ws || 'legacy', user: me, legacyOwner: map.owner || null };
  // another tab signed in / out / switched account: reload so this tab never shows the wrong workspace
  W.addEventListener('storage', function (e) {
    if (!e.key || !/^sb-.+-auth-token$/.test(e.key)) return;
    var now = sessionUser(); if ((now && now.id) !== (me && me.id)) { try { W.location.reload(); } catch (x) {} }
  });
})();
