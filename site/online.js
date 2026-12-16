/* Kloze online proposals, used by the app (/app/). Loaded on demand when the user opens a proposal.
   Needs the cloud to be configured by the site owner AND the agent to be signed in; otherwise the app keeps working exactly as before. */
(function (w) {
  'use strict';
  var loading = null;
  function load(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = res; s.onerror = function () { rej(new Error('load ' + src)); }; document.head.appendChild(s); }); }
  function ensure() {
    if (!loading) loading = (w.KlozeCloud ? Promise.resolve() : load('/site/config.js').then(function () { return load('/site/cloud.js'); })).then(function () { return w.KlozeCloud; });
    return loading;
  }
  function stripFonts(html) {   // the shared page must not call third parties when a customer opens it
    return String(html).replace(/<link[^>]+fonts\.(?:googleapis|gstatic)\.com[^>]*>/gi, '');
  }
  function client() { return ensure().then(function (C) { return C.need(); }); }
  var O = {
    state: function () {
      return ensure().then(function (C) {
        if (!C.configured && !C._injected) return { state: 'off' };
        return C.auth.getSession().then(function (r) { return r.session ? { state: 'in', email: r.session.user.email } : { state: 'out' }; });
      }, function () { return { state: 'off' }; });
    },
    status: function (clientId) {
      return client().then(function (c) { return c.from('proposals').select('id,is_published,share_slug,published_at,expires_at').eq('client_id', String(clientId)).maybeSingle(); }).then(function (r) {
        var d = r.data; if (!d || !d.is_published) return { published: false };
        var live = !d.expires_at || new Date(d.expires_at) > new Date();
        return { published: live, expired: !live, url: location.origin + '/p/' + d.share_slug + '/', expires_at: d.expires_at };
      }, function () { return { published: false }; });
    },
    prefs: function () {
      return client().then(function (c) { return c.from('profiles').select('privacy').maybeSingle(); }).then(function (r) { var p = (r.data && r.data.privacy) || {}; return { expiry: Number(p.proposal_expiry_days) || 0, hideContact: !!p.hide_contact_on_public }; }, function () { return { expiry: 0, hideContact: false }; });
    },
    /* meta = the local proposal record; build({hideContact}) -> Promise<html> (the same builder as the downloadable file) */
    publish: function (meta, build) {
      return Promise.all([ensure().then(function (C) { return C.adapter(); }), O.prefs()]).then(function (a) {
        var ad = a[0], pf = a[1];
        return build({ hideContact: pf.hideContact }).then(function (html) {
          html = stripFonts(html);
          if (html.length > 2900000) throw new Error('TOO_BIG');
          return ad.upsert('proposals', [{ client_id: String(meta.id), title: String(meta.title || '').slice(0, 300), status: meta.status === 'sent' ? 'sent' : 'draft', data: JSON.parse(JSON.stringify(meta)), client_updated_at: Math.round(meta.updatedAt || Date.now()) }], 'user_id,client_id', 'id,client_id').then(function (rows) {
            return ad.rpc('publish_proposal', { p_id: rows[0].id, p_html: html, p_expiry_days: pf.expiry });
          });
        });
      }).then(function (r) { var x = Array.isArray(r) ? r[0] : r; return { url: location.origin + '/p/' + x.share_slug + '/', expires_at: x.expires_at }; });
    },
    unpublish: function (clientId) {
      return client().then(function (c) { return c.from('proposals').select('id').eq('client_id', String(clientId)).maybeSingle().then(function (r) { if (!r.data) return true; return c.rpc('unpublish_proposal', { p_id: r.data.id }).then(function (x) { if (x.error) throw x.error; return true; }); }); });
    }
  };
  w.KlozeOnline = O;
})(window);
