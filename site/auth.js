/* Kloze auth seam (V5).
   There is NO account system yet. This file only defines the contract the login / register pages call,
   so a real provider (V6) can be plugged in without touching the pages:

     KlozeAuth.configure({ name, signIn(email,pw), signUp({name,email,password}), signOut(), getSession() })

   Until a provider is configured every call resolves to { error: 'AUTH_NOT_CONFIGURED' } and nothing is stored or sent anywhere.
   Passwords are never written to storage or logged by this file. */
(function (w) {
  'use strict';
  var provider = null;
  var NOT = function () { return Promise.resolve({ error: 'AUTH_NOT_CONFIGURED' }); };
  function call(fn, arg) {
    if (!provider || typeof provider[fn] !== 'function') return NOT();
    try { return Promise.resolve(provider[fn](arg)).then(function (r) { return r || { error: 'AUTH_EMPTY_RESPONSE' }; }, function (e) { return { error: 'AUTH_PROVIDER_ERROR', detail: String(e && e.message || e) }; }); }
    catch (e) { return Promise.resolve({ error: 'AUTH_PROVIDER_ERROR', detail: String(e && e.message || e) }); }
  }
  w.KlozeAuth = {
    enabled: false,
    provider: null,
    configure: function (p) {
      if (!p || typeof p !== 'object') return false;
      provider = p; this.provider = p.name || 'custom'; this.enabled = true;
      try { w.dispatchEvent(new CustomEvent('kloze-auth-change')); } catch (e) {}
      return true;
    },
    status: function () { return { enabled: this.enabled, provider: this.provider }; },
    signIn: function (email, password) { return call('signIn', { email: email, password: password }); },
    signUp: function (data) { return call('signUp', data); },
    signOut: function () { return call('signOut'); },
    getSession: function () { return call('getSession'); }
  };
})(window);
