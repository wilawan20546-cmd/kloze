/* Kloze Living City (login backdrop).
   An original isometric pastel city drawn procedurally on ONE <canvas>: no images, no third-party code, no network.
   Static pieces (ground, buildings, trees) are baked once per resize; everything that lives is drawn each frame:
   cars that obey traffic lights, pedestrians and cyclists that wait at crosswalks, swaying trees, clouds, birds, pool water.
   Public surface: window.KlozeCity = { setMotion(on), motion, stats() }. If anything throws, the page keeps working without it. */
(function () {
  'use strict';
  var W = window, D = document;
  if (W.KlozeCity) return;

  var P = 8, NB = 15, C0 = P * NB / 2;            // road pitch, blocks per side, world centre
  var TWO_PI = Math.PI * 2;

  /* ───────────── helpers ───────────── */
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function h2r(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  var SHT = h2r('#8F86C6'), shCache = {};
  function shade(hx, f) {
    f = f > 1 ? 1 : f < -1 ? -1 : f;
    var k = hx + Math.round(f * 40), v = shCache[k]; if (v) return v;
    var c = h2r(hx), t = f >= 0 ? [255, 255, 255] : SHT, a = Math.abs(f);
    return shCache[k] = 'rgb(' + Math.round(c[0] + (t[0] - c[0]) * a) + ',' + Math.round(c[1] + (t[1] - c[1]) * a) + ',' + Math.round(c[2] + (t[2] - c[2]) * a) + ')';
  }
  function rgba(hx, a) { var c = h2r(hx); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var WALL = ['#CDECE1', '#D5E6FC', '#E6DDF8', '#FFF1C9', '#FFDBD2', '#F9DCE5', '#FFF8EC', '#DDF3EA'];
  var ROOF = ['#F7B8A0', '#F2A9BE', '#B9A6E8', '#8FC1EE', '#F6D27A', '#8ED0B6'];
  var CAR = ['#A9DCC9', '#B4D2F5', '#CFC0F0', '#FFC3A8', '#FFE49B', '#F3BFD1', '#FFFFFF', '#CDECE1'];
  var SKIN = ['#F7D2B6', '#EBB996', '#D49A74', '#A87455'];
  var CLOTH = ['#F3BFD1', '#B4D2F5', '#A9DCC9', '#FFE49B', '#CFC0F0', '#FFC3A8', '#FFFFFF'];

  /* ───────────── view state ───────────── */
  var V = { w: 0, h: 0, dpr: 1, s: 1, hw: 32, hh: 16, cx: 0, cy: 0 };
  function sx(x, y) { return (x - y) * V.hw; }
  function sy(x, y, z) { return (x + y - 2 * C0) * V.hh - z * V.s; }

  function path(c, pts) {                           // pts: [x,y,z, x,y,z …]
    c.beginPath();
    for (var i = 0; i < pts.length; i += 3) { var X = sx(pts[i], pts[i + 1]), Y = sy(pts[i], pts[i + 1], pts[i + 2]); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }
    c.closePath();
  }
  function fillP(c, pts, fill, soften) {
    path(c, pts); c.fillStyle = fill; c.fill();
    if (soften !== false) { c.strokeStyle = fill; c.lineWidth = 1.1; c.lineJoin = 'round'; c.stroke(); }
  }
  function flat(c, x0, y0, x1, y1, z, fill) { fillP(c, [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], fill); }
  function box(c, x, y, z, w, d, h, col, edge) {    // col: {t,x,y} fills (strings)
    var x1 = x + w, y1 = y + d, z1 = z + h;
    fillP(c, [x, y1, z, x1, y1, z, x1, y1, z1, x, y1, z1], col.y);
    fillP(c, [x1, y1, z, x1, y, z, x1, y, z1, x1, y1, z1], col.x);
    fillP(c, [x, y, z1, x1, y, z1, x1, y1, z1, x, y1, z1], col.t);
    if (edge !== false) {
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.lineJoin = 'round'; c.beginPath();
      c.moveTo(sx(x, y1), sy(x, y1, z1)); c.lineTo(sx(x1, y1), sy(x1, y1, z1)); c.lineTo(sx(x1, y), sy(x1, y, z1)); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(sx(x1, y1), sy(x1, y1, z)); c.lineTo(sx(x1, y1), sy(x1, y1, z1)); c.stroke();
    }
  }
  function cols(base) { return { t: shade(base, .26), y: shade(base, .02), x: shade(base, -.15) }; }
  function wins(c, face, x, y, z, w, d, h, rows, nc, o) {   // grid of windows on the +x ('x') or +y ('y') face
    var r = o.r || Math.random, lit = o.lit || 0, m = o.m == null ? .1 : o.m, ww = o.ww || .56, wh = o.wh || .52, g = o.glass || '#BFD9F4', lc = o.litc || '#FFF0B5';
    for (var i = 0; i < rows; i++) for (var j = 0; j < nc; j++) {
      var u0 = m + (1 - 2 * m) * (j + .5 - ww / 2) / nc, u1 = m + (1 - 2 * m) * (j + .5 + ww / 2) / nc;
      var v0 = (i + .5 - wh / 2) / rows * (1 - .06) + .04, v1 = (i + .5 + wh / 2) / rows * (1 - .06) + .04;
      c.fillStyle = r() < lit ? lc : g;
      var pts = face === 'x'
        ? [x + w, y + u0 * d, z + v0 * h, x + w, y + u1 * d, z + v0 * h, x + w, y + u1 * d, z + v1 * h, x + w, y + u0 * d, z + v1 * h]
        : [x + u0 * w, y + d, z + v0 * h, x + u1 * w, y + d, z + v0 * h, x + u1 * w, y + d, z + v1 * h, x + u0 * w, y + d, z + v1 * h];
      path(c, pts); c.fill();
    }
  }
  function ledges(c, face, x, y, z, w, d, h, n, col) {
    c.strokeStyle = col || 'rgba(255,255,255,.5)'; c.lineWidth = 1.3; c.beginPath();
    for (var i = 1; i < n; i++) {
      var zz = z + h * i / n;
      if (face === 'x') { c.moveTo(sx(x + w, y), sy(x + w, y, zz)); c.lineTo(sx(x + w, y + d), sy(x + w, y + d, zz)); }
      else { c.moveTo(sx(x, y + d), sy(x, y + d, zz)); c.lineTo(sx(x + w, y + d), sy(x + w, y + d, zz)); }
    }
    c.stroke();
  }
  function hull(p) {                                // convex hull of [x,y] points
    p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < p.length; i++) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    lo.pop(); up.pop(); return lo.concat(up);
  }
  function shadowOf(c, x, y, w, d, h) {
    var L = Math.min(2.4, h / 70), vx = L * .9, vy = L * .3, pts = [], cs = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], i;
    for (i = 0; i < 4; i++) { pts.push([sx(cs[i][0], cs[i][1]), sy(cs[i][0], cs[i][1], 0)]); pts.push([sx(cs[i][0] + vx, cs[i][1] + vy), sy(cs[i][0] + vx, cs[i][1] + vy, 0)]); }
    var hp = hull(pts); c.beginPath(); for (i = 0; i < hp.length; i++) i ? c.lineTo(hp[i][0], hp[i][1]) : c.moveTo(hp[i][0], hp[i][1]); c.closePath();
    c.fillStyle = 'rgba(118,104,176,.13)'; c.fill();
  }

  /* ───────────── world: roads, signals ───────────── */
  var roadC = function (i) { return i * P; };
  function phase(i, j, t) { return (t + (i * 3 + j * 5) * 1.3) % 12; }
  function green(axis, i, j, t) { var p = phase(i, j, t); return axis === 0 ? p < 5 : (p >= 6 && p < 11); }
  function toGreen(axis, i, j, t) { var p = phase(i, j, t); if (axis === 0) return p < 5 ? 0 : 12 - p; return (p >= 6 && p < 11) ? 0 : (p < 6 ? 6 - p : 18 - p); }

  /* ───────────── scene containers (rebuilt on resize) ───────────── */
  var cv, ctx, ground, gctx;
  var G, STAT, POOLS, PONDS, SIGS, TREES, sprites;
  var cars, walkers, flocks, clouds, nodes, lanes, laneMap;
  var motion = true, paused = false, running = false, raf = 0, last = 0, T = 0, frames = 0, slow = 0, quality = 0, fpsEMA = 60;
  var qBase = 0, rms = 0;

  /* block recipes ────────────────────────────────────────────── */
  function blockType(i, j) {
    var f = { '7,7': 'park', '8,6': 'pool', '6,8': 'park2', '7,6': 'office', '6,7': 'condo', '8,7': 'houses', '7,8': 'shops', '6,6': 'houses', '8,8': 'condo', '9,6': 'shops', '5,8': 'pool' };
    var k = i + ',' + j; if (f[k]) return f[k];
    var r = rng(i * 131 + j * 977 + 7)(), w = [['condo', .2], ['office', .15], ['houses', .26], ['shops', .15], ['park', .1], ['pool', .07], ['mid', .07]], a = 0;
    for (var n = 0; n < w.length; n++) { a += w[n][1]; if (r < a) return w[n][0]; }
    return 'houses';
  }
  function glassCols() { return { t: '#E4F0FD', y: '#C6DDF6', x: '#A9C6EE' }; }

  function addTree(o, x, y, kind, sz, r) { TREES.push({ x: x, y: y, kind: kind, sz: sz, ph: r() * 6.28, d: x + y + .15 }); }
  function treeKind(r) { var a = r(); return a < .38 ? 'round' : a < .56 ? 'blossom' : a < .72 ? 'lav' : a < .9 ? 'cone' : 'bush'; }

  function tower(r, x, y, w, d, fl, base, o) {
    o = o || {}; var fh = 11, h = fl * fh, ob = {
      x: x, y: y, w: w, d: d, h: h + 14, key: x + w + y + d,
      sh: [x, y, w, d, h + 8],
      draw: function (c) {
        var cc = cols(base);
        box(c, x, y, 0, w, d, 3, { t: shade(base, .3), y: shade(base, .12), x: shade(base, -.05) });
        box(c, x + .04, y + .04, 3, w - .08, d - .08, h - 3, cc);
        wins(c, 'y', x + .04, y + .04, 3, w - .08, d - .08, h - 3, fl - 1, Math.max(2, Math.round(w * 2.6)), { r: r, lit: .12, m: .1 });
        wins(c, 'x', x + .04, y + .04, 3, w - .08, d - .08, h - 3, fl - 1, Math.max(2, Math.round(d * 2.6)), { r: r, lit: .12, m: .1 });
        if (o.balc !== false) { ledges(c, 'y', x + .04, y + .04, 3, w - .08, d - .08, h - 3, Math.ceil((fl - 1) / 2), 'rgba(255,255,255,.55)'); ledges(c, 'x', x + .04, y + .04, 3, w - .08, d - .08, h - 3, Math.ceil((fl - 1) / 2), 'rgba(255,255,255,.4)'); }
        var rc = cols(pick(r, WALL));
        box(c, x + w * .18, y + d * .18, h, w * .64, d * .64, 7, { t: shade(base, .32), y: shade(base, .1), x: shade(base, -.1) });
        box(c, x + w * .5, y + d * .5, h + 7, w * .2, d * .2, 5, rc);
        if (o.crown) { c.fillStyle = '#F3BFD1'; path(c, [x + w * .3, y + d * .3, h + 7, x + w * .38, y + d * .3, h + 7, x + w * .38, y + d * .38, h + 7, x + w * .3, y + d * .38, h + 7]); c.fill(); }
      }
    }; STAT.push(ob); return ob;
  }
  function office(r, x, y, w, d, fl, base) {
    var fh = 10, h = fl * fh, ob = {
      x: x, y: y, w: w, d: d, h: h + 20, key: x + w + y + d, sh: [x, y, w, d, h],
      draw: function (c) {
        var g = glassCols();
        box(c, x, y, 0, w, d, 4, cols('#FFF8EC'));
        box(c, x + .06, y + .06, 4, w - .12, d - .12, h - 4, g);
        var n = Math.round(w * 3), m = Math.round(d * 3), i, zz, k;
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath();
        for (i = 1; i < fl; i++) { zz = 4 + (h - 4) * i / fl; c.moveTo(sx(x + .06, y + d - .06), sy(x + .06, y + d - .06, zz)); c.lineTo(sx(x + w - .06, y + d - .06), sy(x + w - .06, y + d - .06, zz)); c.lineTo(sx(x + w - .06, y + .06), sy(x + w - .06, y + .06, zz)); }
        for (k = 1; k < n; k++) { var xx = x + .06 + (w - .12) * k / n; c.moveTo(sx(xx, y + d - .06), sy(xx, y + d - .06, 4)); c.lineTo(sx(xx, y + d - .06), sy(xx, y + d - .06, h)); }
        for (k = 1; k < m; k++) { var yy = y + .06 + (d - .12) * k / m; c.moveTo(sx(x + w - .06, yy), sy(x + w - .06, yy, 4)); c.lineTo(sx(x + w - .06, yy), sy(x + w - .06, yy, h)); }
        c.stroke();
        wins(c, 'y', x + .06, y + .06, 4, w - .12, d - .12, h - 4, fl, n, { r: r, lit: .06, m: .03, ww: .8, wh: .8, glass: 'rgba(255,255,255,.28)', litc: 'rgba(255,240,181,.8)' });
        box(c, x + w * .14, y + d * .14, h, w * .72, d * .72, 8, cols('#E6DDF8'));
        box(c, x + w * .3, y + d * .3, h + 8, w * .4, d * .4, 7, cols('#D5E6FC'));
        c.strokeStyle = '#F3BFD1'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(x + w * .5, y + d * .5), sy(x + w * .5, y + d * .5, h + 15)); c.lineTo(sx(x + w * .5, y + d * .5), sy(x + w * .5, y + d * .5, h + 26)); c.stroke();
      }
    }; ob.h += 8; STAT.push(ob); return ob;
  }
  function house(r, x, y, w, d, base, roof, axis) {
    var h = 20, rh = 11, ob = {
      x: x, y: y, w: w, d: d, h: h + rh + 8, key: x + w + y + d, sh: [x, y, w, d, h + 8],
      draw: function (c) {
        var cc = cols(base), rc = { t: shade(roof, .18), y: shade(roof, 0), x: shade(roof, -.16) };
        box(c, x, y, 0, w, d, h, cc, true);
        wins(c, 'y', x, y, 0, w, d, h, 2, 2, { r: r, lit: .15, m: .14, glass: '#C9E0F7' });
        wins(c, 'x', x, y, 0, w, d, h, 2, 2, { r: r, lit: .15, m: .14, glass: '#B4CFF0' });
        c.fillStyle = shade('#FFC3A8', .1); path(c, [x + w * .42, y + d, 0, x + w * .58, y + d, 0, x + w * .58, y + d, h * .5, x + w * .42, y + d, h * .5]); c.fill();
        var z = h, x1 = x + w, y1 = y + d, ov = .12;
        if (axis === 0) {   // ridge along x
          var ym = y + d / 2;
          fillP(c, [x - ov, y - ov, z, x1 + ov, y - ov, z, x1 + ov, ym, z + rh, x - ov, ym, z + rh], rc.x);
          fillP(c, [x1, y, z, x1, y1, z, x1, ym, z + rh], shade(base, -.1));
          fillP(c, [x - ov, y1 + ov, z, x1 + ov, y1 + ov, z, x1 + ov, ym, z + rh, x - ov, ym, z + rh], rc.y);
        } else {            // ridge along y
          var xm = x + w / 2;
          fillP(c, [x - ov, y - ov, z, x - ov, y1 + ov, z, xm, y1 + ov, z + rh, xm, y - ov, z + rh], rc.y);
          fillP(c, [x, y1, z, x1, y1, z, xm, y1, z + rh], shade(base, .0));
          fillP(c, [x1 + ov, y - ov, z, x1 + ov, y1 + ov, z, xm, y1 + ov, z + rh, xm, y - ov, z + rh], rc.x);
        }
        box(c, x + w * (axis ? .72 : .7), y + d * (axis ? .5 : .18), h, .15, .15, rh + 3, cols('#F6E9D2'), false);
      }
    }; STAT.push(ob); return ob;
  }
  function shop(r, x, y, w, d, base, awn) {
    var h = 26, ob = {
      x: x, y: y, w: w, d: d, h: h + 12, key: x + w + y + d, sh: [x, y, w, d, h],
      draw: function (c) {
        box(c, x, y, 0, w, d, h, cols(base));
        wins(c, 'y', x, y, 11, w, d, h - 11, 1, 2, { r: r, lit: .3, m: .12, glass: '#C9E0F7', wh: .6 });
        wins(c, 'x', x, y, 11, w, d, h - 11, 1, 2, { r: r, lit: .3, m: .16, glass: '#B4CFF0', wh: .6 });
        c.fillStyle = '#E7F4FB'; path(c, [x + w * .1, y + d, 1, x + w * .9, y + d, 1, x + w * .9, y + d, 9, x + w * .1, y + d, 9]); c.fill();
        var n = 6, i;                       // striped awning over the shop window
        for (i = 0; i < n; i++) {
          var a = x + w * (.06 + .88 * i / n), b = x + w * (.06 + .88 * (i + 1) / n);
          fillP(c, [a, y + d, 11, b, y + d, 11, b, y + d + .34, 8, a, y + d + .34, 8], i % 2 ? '#FFFFFF' : awn, false);
        }
        box(c, x + w * .1, y + d * .12, h, w * .3, d * .3, 6, cols('#F6E9D2'), false);
        box(c, x, y, h, w, d, 2, cols('#FFFFFF'), false);
      }
    }; STAT.push(ob); return ob;
  }
  function lounger(r, x, y, col) {
    var ob = { x: x, y: y, w: .5, d: .22, h: 14, key: x + .5 + y + .22, sh: null, draw: function (c) { box(c, x, y, 0, .5, .22, 2.5, cols(col), false); }, tiny: true };
    STAT.push(ob);
  }
  function umbrella(r, x, y, col) {
    var ob = { x: x - .3, y: y - .3, w: .6, d: .6, h: 22, key: x + y + .35, sh: null, draw: function (c) {
      c.strokeStyle = '#E8D9C4'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(sx(x, y), sy(x, y, 0)); c.lineTo(sx(x, y), sy(x, y, 16)); c.stroke();
      var X = sx(x, y), Y = sy(x, y, 16), k = V.s; c.fillStyle = shade(col, -.06); c.beginPath(); c.ellipse(X, Y, 13 * k, 6.5 * k, 0, 0, Math.PI, true); c.fill();
      c.fillStyle = col; c.beginPath(); c.ellipse(X, Y - 1.4 * k, 13 * k, 6 * k, 0, Math.PI, TWO_PI); c.fill();
    }, tiny: true }; STAT.push(ob);
  }
  function bench(x, y) { STAT.push({ x: x, y: y, w: .55, d: .2, h: 8, key: x + .55 + y + .2, draw: function (c) { box(c, x, y, 0, .55, .2, 3, cols('#F6D9C0'), false); box(c, x, y - .02, 3, .55, .06, 3.5, cols('#F6D9C0'), false); }, tiny: true }); }
  function lamp(x, y, r) { STAT.push({ x: x - .1, y: y - .1, w: .2, d: .2, h: 24, key: x + y + .2, draw: function (c) { c.strokeStyle = '#D9D2EA'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx(x, y), sy(x, y, 0)); c.lineTo(sx(x, y), sy(x, y, 18)); c.stroke(); c.fillStyle = '#FFF0B5'; c.beginPath(); c.arc(sx(x, y), sy(x, y, 19.5), 2.2 * V.s, 0, TWO_PI); c.fill(); }, tiny: true }); }

  function buildBlock(i, j) {
    var cx0 = roadC(i) + 1, cy0 = roadC(j) + 1, ex = cx0 + P - 2, ey = cy0 + P - 2;   // lot incl. sidewalk strip
    var lx = cx0 + .5, ly = cy0 + .5, lw = P - 3;                                    // buildable interior (5×5)
    var type = blockType(i, j), r = rng(i * 7919 + j * 104729 + 3), grass = '#CFEDE0', k;
    var lawn = pick(r, ['#CFEDE0', '#D6F1E4', '#C9E9DC']);
    var g = { i: i, j: j, fn: [] };
    function gr(fn) { g.fn.push(fn); }
    gr(function (c) {                                      // sidewalk slab + lot
      box(c, cx0, cy0, 0, P - 2, P - 2, 2.4, { t: '#FFF9EE', y: '#F1E4CF', x: '#E6D8C4' }, false);
    });
    function lot(col) { gr(function (c) { flat(c, lx, ly, lx + lw, ly + lw, 2.4, col); }); }
    function rimCurb() { gr(function (c) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; path(c, [lx, ly, 2.4, lx + lw, ly, 2.4, lx + lw, ly + lw, 2.4, lx, ly + lw, 2.4]); c.stroke(); }); }
    function treesAround(n, kinds) { for (var q = 0; q < n; q++) { var tx = lx + .4 + r() * (lw - .8), ty = ly + .4 + r() * (lw - .8); addTree(null, tx, ty, kinds ? pick(r, kinds) : treeKind(r), 1, r); } }
    function edgeTrees(dens) { for (var t = 0; t < lw; t += dens) { addTree(null, lx + t + .2, ly + .15, treeKind(r), .8, r); addTree(null, lx + .15, ly + t + .2, treeKind(r), .8, r); } }

    if (type === 'condo') {
      lot('#FFF4E4'); gr(function (c) { flat(c, lx + 2.5, ly + 3.2, lx + lw - .3, ly + lw - .3, 2.4, lawn); flat(c, lx + .3, ly + 2.6, lx + 2.2, ly + 2.9, 2.4, '#F6E8D0'); });
      tower(r, lx + .3, ly + .3, 2.1, 2.1, 14 + Math.floor(r() * 5), pick(r, WALL), { crown: true });
      tower(r, lx + 2.9, ly + .5, 1.9, 1.7, 9 + Math.floor(r() * 4), pick(r, WALL));
      tower(r, lx + .5, ly + 3.2, 1.7, 1.6, 6 + Math.floor(r() * 3), pick(r, WALL));
      addTree(null, lx + 3.4, ly + 3.8, 'blossom', 1, r); addTree(null, lx + 4.2, ly + 3, 'round', .9, r); addTree(null, lx + 2.6, ly + 4.4, 'lav', 1, r);
      lamp(lx + 2.55, ly + 2.8); rimCurb();
    } else if (type === 'office') {
      lot('#FBF2E6'); gr(function (c) { flat(c, lx + .2, ly + 3.7, lx + lw - .2, ly + lw - .1, 2.4, lawn); });
      office(r, lx + 1.1, ly + .5, 2.5, 2.4, 14 + Math.floor(r() * 5), '#D5E6FC');
      office(r, lx + .3, ly + 3.15, 4.4, 1.2, 3, '#E6DDF8');
      edgeTrees(1.7); addTree(null, lx + 4.4, ly + 1.2, 'blossom', 1, r); lamp(lx + .7, ly + 3); rimCurb();
    } else if (type === 'houses') {
      lot(lawn);
      gr(function (c) { flat(c, lx + 1.1, ly + .1, lx + 1.5, ly + lw - .1, 2.5, '#F6E8D0'); flat(c, lx + .1, ly + 2.35, lx + lw - .1, ly + 2.65, 2.5, '#F6E8D0'); });
      var hx = [[lx + .2, ly + .35], [lx + 2.9, ly + .35], [lx + .2, ly + 3.0], [lx + 2.9, ly + 3.0]], q;
      for (q = 0; q < 4; q++) house(r, hx[q][0], hx[q][1], 1.9, 1.5, pick(r, WALL), pick(r, ROOF), q % 2);
      treesAround(5, ['round', 'blossom', 'bush', 'lav']); rimCurb();
      gr(function (c) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.2; path(c, [lx + .05, ly + .05, 3.6, lx + lw - .05, ly + .05, 3.6, lx + lw - .05, ly + lw - .05, 3.6, lx + .05, ly + lw - .05, 3.6]); c.stroke(); });
    } else if (type === 'shops') {
      lot('#FFF2E0');
      gr(function (c) { flat(c, lx, ly + 1.95, lx + lw, ly + 3.05, 2.5, '#F3E3CC'); for (var s = 0; s < 6; s++) flat(c, lx + .2 + s * .8, ly + 2.45, lx + .65 + s * .8, ly + 2.55, 2.55, 'rgba(255,255,255,.75)'); });
      var aw = ['#F3BFD1', '#A9DCC9', '#B4D2F5', '#FFE49B', '#CFC0F0'];
      shop(r, lx + .1, ly + .1, 1.55, 1.7, pick(r, WALL), pick(r, aw)); shop(r, lx + 1.75, ly + .1, 1.55, 1.7, pick(r, WALL), pick(r, aw)); shop(r, lx + 3.4, ly + .1, 1.5, 1.7, pick(r, WALL), pick(r, aw));
      shop(r, lx + .1, ly + 3.2, 1.55, 1.7, pick(r, WALL), pick(r, aw)); shop(r, lx + 1.75, ly + 3.2, 1.55, 1.7, pick(r, WALL), pick(r, aw)); shop(r, lx + 3.4, ly + 3.2, 1.5, 1.7, pick(r, WALL), pick(r, aw));
      addTree(null, lx + 1.7, ly + 2.5, 'bush', .8, r); addTree(null, lx + 3.3, ly + 2.5, 'blossom', .8, r);
      umbrella(r, lx + 2.4, ly + 2.2, '#F3BFD1'); umbrella(r, lx + 4.1, ly + 2.8, '#B4D2F5'); rimCurb();
    } else if (type === 'park' || type === 'park2') {
      lot('#C7EBD9');
      gr(function (c) { flat(c, lx + 2.2, ly, lx + 2.8, ly + lw, 2.5, '#F8EBD7'); flat(c, lx, ly + 2.2, lx + lw, ly + 2.8, 2.5, '#F8EBD7'); });
      var pc = { x: lx + 1.2, y: ly + 1.25, w: 1.7, d: 1.2 }; PONDS.push(pc);
      gr(function (c) { var p2 = [pc.x - .1, pc.y - .1, 2.6, pc.x + pc.w + .1, pc.y - .1, 2.6, pc.x + pc.w + .1, pc.y + pc.d + .1, 2.6, pc.x - .1, pc.y + pc.d + .1, 2.6]; fillP(c, p2, '#F8EBD7'); fillP(c, [pc.x, pc.y, 2.7, pc.x + pc.w, pc.y, 2.7, pc.x + pc.w, pc.y + pc.d, 2.7, pc.x, pc.y + pc.d, 2.7], '#B7DCF5'); });
      treesAround(16, ['round', 'blossom', 'lav', 'cone', 'bush']); bench(lx + 3.1, ly + 2.9); bench(lx + 1.7, ly + 2.85); lamp(lx + 2.5, ly + 2.5);
      STAT.push({ x: lx + 3.4, y: ly + .4, w: 1.1, d: 1.1, h: 34, key: lx + 4.5 + ly + 1.5, sh: [lx + 3.4, ly + .4, 1.1, 1.1, 24], draw: function (c) { box(c, lx + 3.4, ly + .4, 0, 1.1, 1.1, 3, cols('#FFF8EC')); box(c, lx + 3.55, ly + .55, 3, .8, .8, 14, cols('#FFDBD2')); box(c, lx + 3.3, ly + .3, 17, 1.3, 1.3, 3, cols('#E6DDF8')); box(c, lx + 3.5, ly + .5, 20, .9, .9, 3, cols('#F9DCE5'), false); } });
      rimCurb();
    } else if (type === 'pool') {
      lot('#FFF4E4');
      var pw = { x: lx + .5, y: ly + 2.6, w: 3.4, d: 1.7 }; POOLS.push(pw);
      gr(function (c) {
        flat(c, lx + .2, ly + 2.3, lx + lw - .2, ly + 4.6, 2.5, '#FBE9D2');
        var x0 = pw.x, y0 = pw.y, x1 = pw.x + pw.w, y1 = pw.y + pw.d, zr = 2.6;
        fillP(c, [x0 - .22, y0 - .22, zr, x1 + .22, y0 - .22, zr, x1 + .22, y1 + .22, zr, x0 - .22, y1 + .22, zr], '#FFFFFF');
        c.save(); path(c, [x0, y0, zr, x1, y0, zr, x1, y1, zr, x0, y1, zr]); c.clip();
        flat(c, x0 - 1, y0 - 1, x1 + 1, y1 + 1, -3, '#AEE0EE');
        var gg = c.createLinearGradient(sx(x0, y1), sy(x0, y1, 0), sx(x1, y0), sy(x1, y0, 0)); gg.addColorStop(0, '#C9EEF2'); gg.addColorStop(1, '#9ED6EE');
        path(c, [x0, y0, -3, x1, y0, -3, x1, y1, -3, x0, y1, -3]); c.fillStyle = gg; c.fill();
        fillP(c, [x0, y0, -3, x0, y1, -3, x0, y1, zr, x0, y0, zr], '#8CCDE3');           // inner back walls
        fillP(c, [x0, y0, -3, x1, y0, -3, x1, y0, zr, x0, y0, zr], '#A5DAEA');
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1;                         // lane ropes
        for (var s = 1; s < 4; s++) { var yy = y0 + pw.d * s / 4; c.beginPath(); c.moveTo(sx(x0, yy), sy(x0, yy, -3)); c.lineTo(sx(x1, yy), sy(x1, yy, -3)); c.stroke(); }
        c.restore();
      });
      tower(r, lx + .4, ly + .3, 2.2, 1.7, 10, pick(r, ['#FFDBD2', '#F9DCE5', '#FFF1C9']));
      tower(r, lx + 3.2, ly + .3, 1.5, 1.5, 6, pick(r, ['#D5E6FC', '#E6DDF8']));
      lounger(r, lx + .6, ly + 4.55, '#FFFFFF'); lounger(r, lx + 1.4, ly + 4.55, '#F3BFD1'); lounger(r, lx + 2.2, ly + 4.55, '#FFFFFF'); lounger(r, lx + 3.0, ly + 4.55, '#B4D2F5');
      umbrella(r, lx + 4.4, ly + 2.5, '#FFE49B'); umbrella(r, lx + 4.4, ly + 4.1, '#F3BFD1');
      addTree(null, lx + 4.5, ly + 3.3, 'blossom', 1, r); addTree(null, lx + .3, ly + 2.2, 'round', .9, r); addTree(null, lx + 2.9, ly + 2.25, 'bush', .7, r); rimCurb();
    } else {   // mid-rise
      lot(lawn);
      tower(r, lx + .3, ly + .4, 2.3, 1.8, 7, pick(r, WALL)); tower(r, lx + 3, ly + .8, 1.7, 2.1, 7, pick(r, WALL)); tower(r, lx + 1.2, ly + 3.2, 2.6, 1.6, 5, pick(r, WALL));
      treesAround(7, ['round', 'blossom', 'bush']); rimCurb();
    }
    return g;
  }

  /* trees: baked sprites, drawn with a horizontal shear for sway ───────────── */
  var TREEC = {
    round: ['#A9DDC4', '#7CC4A6', '#CBEBD8'], blossom: ['#F6BCD0', '#E89AB8', '#FCDDE8'], lav: ['#C9B8F0', '#A993E0', '#E4DAFA'],
    cone: ['#93D2B6', '#6DB99B', '#BCE6D3'], bush: ['#B6E2CC', '#8DCFB0', '#D3F0E2']
  };
  function treeSprite(kind, sz) {
    var key = kind + sz, o = sprites[key]; if (o) return o;
    var k = V.s, dpr = V.dpr, R = (kind === 'bush' ? 8 : kind === 'cone' ? 9 : 14) * sz * k, th = (kind === 'bush' ? 2 : kind === 'cone' ? 6 : 9) * sz * k;
    var wpx = Math.ceil(R * 2 + 8), hpx = Math.ceil(R * 2 + th + (kind === 'cone' ? R * 1.5 : 0) + 8);
    var cvs = D.createElement('canvas'); cvs.width = Math.ceil(wpx * dpr); cvs.height = Math.ceil(hpx * dpr);
    var c = cvs.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, wpx / 2 * dpr, (hpx - 3) * dpr);
    var col = TREEC[kind];
    c.fillStyle = '#E4C9B2'; c.beginPath(); c.moveTo(-1.6 * k, 0); c.lineTo(1.6 * k, 0); c.lineTo(1.1 * k, -th); c.lineTo(-1.1 * k, -th); c.fill();
    function blob(x, y, r2) {
      var g = c.createRadialGradient(x - r2 * .35, y - r2 * .4, r2 * .1, x, y, r2); g.addColorStop(0, col[2]); g.addColorStop(.55, col[0]); g.addColorStop(1, col[1]);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r2, 0, TWO_PI); c.fill();
    }
    if (kind === 'cone') {
      for (var i = 0; i < 3; i++) { var yb = -th - i * R * .62, wd = R * (1.0 - i * .22); var g2 = c.createLinearGradient(-wd, 0, wd, 0); g2.addColorStop(0, col[2]); g2.addColorStop(.5, col[0]); g2.addColorStop(1, col[1]); c.fillStyle = g2; c.beginPath(); c.moveTo(-wd, yb); c.quadraticCurveTo(0, yb + R * .35, wd, yb); c.lineTo(0, yb - R * 1.25); c.closePath(); c.fill(); }
    } else if (kind === 'bush') { blob(-R * .45, -th - R * .5, R * .65); blob(R * .45, -th - R * .5, R * .65); blob(0, -th - R * .85, R * .72); }
    else { blob(-R * .42, -th - R * .62, R * .62); blob(R * .42, -th - R * .62, R * .62); blob(0, -th - R * 1.05, R * .78); blob(0, -th - R * .62, R * .7); }
    o = sprites[key] = { cv: cvs, w: wpx, h: hpx, ax: wpx / 2, ay: hpx - 3 }; return o;
  }

  /* ───────────── layout (bake) ───────────── */
  var rect = { x0: 0, y0: 0, x1: 0, y1: 0 };
  function world2screen(x, y, z) { return [V.cx + sx(x, y), V.cy + sy(x, y, z || 0)]; }
  function onScreen(px0, py0, px1, py1, m) { return px1 > -m && py1 > -m && px0 < V.w + m && py0 < V.h + m; }

  function layout() {
    var w = Math.max(320, W.innerWidth || D.documentElement.clientWidth), h = Math.max(320, W.innerHeight || D.documentElement.clientHeight);
    V.w = w; V.h = h;
    var nat = W.devicePixelRatio || 1; V.dpr = Math.max(1, Math.min(nat, 2, Math.sqrt(3.4e6 / (w * h)))) ;
    if (quality >= 2) V.dpr = Math.max(1, V.dpr * .75);
    V.s = clamp(Math.min(w / 1900 + .1, h / 1000 + .1), .64, .9);
    V.hw = 32 * V.s; V.hh = 16 * V.s; V.cx = w / 2; V.cy = h / 2 + h * .02;
    sprites = {}; STAT = []; TREES = []; POOLS = []; PONDS = []; SIGS = [];
    cv.width = Math.round(w * V.dpr); cv.height = Math.round(h * V.dpr);
    ground = D.createElement('canvas'); ground.width = cv.width; ground.height = cv.height; gctx = ground.getContext('2d');

    var gc = gctx; gc.setTransform(1, 0, 0, 1, 0, 0); gc.clearRect(0, 0, ground.width, ground.height);
    gc.setTransform(V.dpr, 0, 0, V.dpr, V.cx * V.dpr, V.cy * V.dpr);
    // visible world range (inverse projection of viewport corners + margin)
    var xs = [], ys = [], m = 160, cs = [[-m, -m], [w + m, -m], [-m, h + m], [w + m, h + m]];
    cs.forEach(function (p) { var u = (p[0] - V.cx) / V.hw, v = (p[1] - V.cy) / V.hh; xs.push(C0 + (u + v) / 2); ys.push(C0 + (v - u) / 2); });
    var bx0 = Math.max(0, Math.floor(Math.min.apply(0, xs) / P) - 1), bx1 = Math.min(NB - 1, Math.ceil(Math.max.apply(0, xs) / P) + 1);
    var by0 = Math.max(0, Math.floor(Math.min.apply(0, ys) / P) - 1), by1 = Math.min(NB - 1, Math.ceil(Math.max.apply(0, ys) / P) + 1);
    rect = { x0: bx0, x1: bx1, y0: by0, y1: by1 };
    // roads (base)
    gc.fillStyle = '#D9D6EC'; gc.fillRect(-V.cx, -V.cy, w, h);
    var i, j, c = gc;
    function roadX(a, b, yy) { return [a, yy - 1, 0, b, yy - 1, 0, b, yy + 1, 0, a, yy + 1, 0]; }
    c.fillStyle = '#D9D6EC';
    // markings: centre dashes + crosswalks + stop lines
    for (j = by0; j <= by1 + 1; j++) for (i = bx0; i <= bx1; i++) {
      var yy = roadC(j), a = roadC(i) + 1.9, b = roadC(i + 1) - 1.9;
      for (var q = a; q < b - .2; q += .75) flat(c, q, yy - .05, Math.min(q + .4, b), yy + .05, 0, 'rgba(255,255,255,.95)');
    }
    for (i = bx0; i <= bx1 + 1; i++) for (j = by0; j <= by1; j++) {
      var xx = roadC(i), a2 = roadC(j) + 1.9, b2 = roadC(j + 1) - 1.9;
      for (var q2 = a2; q2 < b2 - .2; q2 += .75) flat(c, xx - .05, q2, xx + .05, Math.min(q2 + .4, b2), 0, 'rgba(255,255,255,.95)');
    }
    for (i = bx0; i <= bx1 + 1; i++) for (j = by0; j <= by1 + 1; j++) {
      var cx = roadC(i), cy = roadC(j), s, sgn;
      flat(c, cx - 1, cy - 1, cx + 1, cy + 1, 0, '#DEDBF0');
      for (var d = -1; d <= 1; d += 2) {
        for (s = 0; s < 5; s++) {   // crosswalks on x arms (stripes along x, spaced in y) and y arms
          var o = -.84 + s * .42;
          flat(c, cx + d * 1.05 - (d < 0 ? .5 : 0), cy + o - .13, cx + d * 1.05 + (d > 0 ? .5 : 0) - (d < 0 ? 0 : 0), cy + o + .13, 0, '#FFFFFF');
          flat(c, cx + o - .13, cy + d * 1.05 - (d < 0 ? .5 : 0), cx + o + .13, cy + d * 1.05 + (d > 0 ? .5 : 0), 0, '#FFFFFF');
        }
        flat(c, cx + d * 1.75 - .04, cy + (d > 0 ? -.98 : .02), cx + d * 1.75 + .04, cy + (d > 0 ? -.02 : .98), 0, 'rgba(255,255,255,.95)');   // stop lines
        flat(c, cx + (d > 0 ? .02 : -.98), cy + d * 1.75 - .04, cx + (d > 0 ? .98 : -.02), cy + d * 1.75 + .04, 0, 'rgba(255,255,255,.95)');
      }
    }
    // blocks, back-to-front
    var blocks = [];
    for (j = by0; j <= by1; j++) for (i = bx0; i <= bx1; i++) blocks.push(buildBlock(i, j));
    blocks.sort(function (a, b) { return (a.i + a.j) - (b.i + b.j); });
    // shadows first (on the road + sidewalks), then slabs/lots
    blocks.forEach(function (b) { b.fn.forEach(function (f) { f(c); }); });
    // shadows of buildings/trees on ground (drawn after lots, before sprites)
    STAT.forEach(function (o) { if (o.sh) shadowOf(c, o.sh[0], o.sh[1], o.sh[2], o.sh[3], o.sh[4]); });
    TREES.forEach(function (t) { var X = sx(t.x, t.y), Y = sy(t.x, t.y, 2.4); c.fillStyle = 'rgba(118,104,176,.14)'; c.beginPath(); c.ellipse(X + 5 * V.s, Y + 1.5 * V.s, 12 * t.sz * V.s, 5.2 * t.sz * V.s, 0, 0, TWO_PI); c.fill(); });

    // bake static sprites
    var list = [];
    STAT.forEach(function (o) {
      var X0 = sx(o.x, o.y + o.d), X1 = sx(o.x + o.w, o.y), Y0 = sy(o.x, o.y, o.h), Y1 = sy(o.x + o.w, o.y + o.d, 0);
      var gx0 = V.cx + X0 - 6, gx1 = V.cx + X1 + 6, gy0 = V.cy + Y0 - 6, gy1 = V.cy + Y1 + 6;
      if (!onScreen(gx0, gy0, gx1, gy1, 20)) return;
      var wpx = Math.ceil(X1 - X0 + 12), hpx = Math.ceil(Y1 - Y0 + 12), s = D.createElement('canvas'); s.width = Math.ceil(wpx * V.dpr); s.height = Math.ceil(hpx * V.dpr);
      var sc = s.getContext('2d'); sc.setTransform(V.dpr, 0, 0, V.dpr, (-X0 + 6) * V.dpr, (-Y0 + 6) * V.dpr); o.draw(sc);
      list.push({ d: o.key + (o.tiny ? .02 : 0), cv: s, px: V.cx + X0 - 6, py: V.cy + Y0 - 6, w: wpx, h: hpx });
    });
    TREES.forEach(function (t) {
      var X = V.cx + sx(t.x, t.y), Y = V.cy + sy(t.x, t.y, 2.4);
      if (!onScreen(X - 40, Y - 90, X + 40, Y + 10, 20)) return;
      list.push({ d: t.d, tree: treeSprite(t.kind, t.sz), px: X, py: Y, ph: t.ph, sz: t.sz });
    });
    list.sort(function (a, b) { return a.d - b.d; });
    STATIC = list;
    // signals
    for (i = bx0; i <= bx1 + 1; i++) for (j = by0; j <= by1 + 1; j++) { var px = V.cx + sx(roadC(i) + 1.3, roadC(j) + 1.3); var py = V.cy + sy(roadC(i) + 1.3, roadC(j) + 1.3, 2.4); if (onScreen(px - 10, py - 40, px + 10, py + 5, 10)) SIGS.push({ i: i, j: j, x: roadC(i) + 1.3, y: roadC(j) + 1.3, d: roadC(i) + roadC(j) + 2.6 }); }
    setupLanes(); setupNodes(); spawnAll();
  }
  var STATIC = [];

  /* ───────────── lanes / cars ───────────── */
  function lanePoint(axis, line, dir, pos) {       // axis 0 moves along x on road y=c_line; axis 1 moves along y on road x=c_line
    var off = LANEOFF * dir;
    return axis === 0 ? [pos, roadC(line) + off] : [roadC(line) - off, pos];
  }
  var LANEOFF = .5;
  function setupLanes() {
    lanes = []; laneMap = {};
    for (var axis = 0; axis < 2; axis++) for (var line = 0; line <= NB; line++) for (var dir = -1; dir <= 1; dir += 2) {
      var a = 1e9, b = -1e9;
      for (var p = 0; p <= NB * P; p += .5) {
        var q = lanePoint(axis, line, dir, p), X = V.cx + sx(q[0], q[1]), Y = V.cy + sy(q[0], q[1], 0);
        if (X > -50 && X < V.w + 50 && Y > -40 && Y < V.h + 40) { if (p < a) a = p; if (p > b) b = p; }
      }
      if (b - a > 2) { var L = { axis: axis, line: line, dir: dir, a: a - 1, b: b + 1 }; lanes.push(L); laneMap[axis + '_' + line + '_' + dir] = L; }
    }
  }
  function newCar(r, lane, pos) {
    return { lane: lane, axis: lane.axis, line: lane.line, dir: lane.dir, pos: pos, v: 0, vmax: .95 + r() * .5, len: 1.0, mode: 0, col: pick(r, CAR), dec: -1, ang: 0, x: 0, y: 0, tp: 0 };
  }
  function spawnAll() {
    var r = rng(99), area = V.w * V.h, n = Math.round(clamp(area / 52000, 6, 44) * (quality ? .6 : 1));
    if (lanes.length < 2) { cars = []; return; }
    cars = [];
    var k;
    for (k = 0; k < n; k++) { var cr = newCar(r, lanes[Math.floor(r() * lanes.length)], 0); placeCar(cr, r, true); cars.push(cr); }
  }
  function placeCar(cr, r, anywhere) {
    for (var t = 0; t < 10; t++) {
      var lane = lanes[Math.floor(r() * lanes.length)]; cr.lane = lane; cr.axis = lane.axis; cr.line = lane.line; cr.dir = lane.dir; cr.mode = 0; cr.dec = -1;
      cr.pos = anywhere ? lane.a + r() * (lane.b - lane.a) : (lane.dir > 0 ? lane.a : lane.b);
      cr.v = anywhere ? cr.vmax * .6 : cr.vmax * .8; var ok = true, pt = lanePoint(cr.axis, cr.line, cr.dir, cr.pos);
      // not inside an intersection, not on top of another car
      var near = Math.abs(((cr.pos + P / 2) % P) - P / 2); if (near < 2.4) ok = false;
      if (ok && cars) for (var q = 0; q < cars.length; q++) { var o = cars[q]; if (o === cr || !o.x) continue; if (Math.abs(o.x - pt[0]) + Math.abs(o.y - pt[1]) < 1.8) { ok = false; break; } }
      if (ok) { cr.x = pt[0]; cr.y = pt[1]; cr.ang = cr.axis === 0 ? (cr.dir > 0 ? 0 : Math.PI) : (cr.dir > 0 ? Math.PI / 2 : -Math.PI / 2); return; }
    }
    var lane2 = lanes[Math.floor(r() * lanes.length)]; cr.lane = lane2; cr.axis = lane2.axis; cr.line = lane2.line; cr.dir = lane2.dir; cr.pos = lane2.dir > 0 ? lane2.a : lane2.b; var p3 = lanePoint(cr.axis, cr.line, cr.dir, cr.pos); cr.x = p3[0]; cr.y = p3[1];
  }
  function respawn(cr, r) { placeCar(cr, r, false); }
  var simR = rng(1234);

  function stepCar(cr, dt) {
    var lane = cr.lane, i;
    if (cr.mode === 1) {                       // inside a turn: follow the Bezier
      var tr = cr.turn; cr.tp += cr.v * dt / tr.len; var t = Math.min(1, cr.tp), u = 1 - t;
      cr.v += (.75 - cr.v) * Math.min(1, dt * 3);
      cr.x = u * u * tr.p0[0] + 2 * u * t * tr.p1[0] + t * t * tr.p2[0]; cr.y = u * u * tr.p0[1] + 2 * u * t * tr.p1[1] + t * t * tr.p2[1];
      var tx = 2 * u * (tr.p1[0] - tr.p0[0]) + 2 * t * (tr.p2[0] - tr.p1[0]), ty = 2 * u * (tr.p1[1] - tr.p0[1]) + 2 * t * (tr.p2[1] - tr.p1[1]);
      cr.ang = Math.atan2(ty, tx);
      if (t >= 1) { var nl = tr.lane; cr.lane = nl; cr.axis = nl.axis; cr.line = nl.line; cr.dir = nl.dir; cr.pos = nl.axis === 0 ? cr.x : cr.y; cr.mode = 0; cr.dec = -1; cr.ang = nl.axis === 0 ? (nl.dir > 0 ? 0 : Math.PI) : (nl.dir > 0 ? Math.PI / 2 : -Math.PI / 2); }
      return;
    }
    // next intersection ahead
    var nI = cr.dir > 0 ? Math.ceil((cr.pos + .05) / P) : Math.floor((cr.pos - .05) / P), cN = nI * P, dist = cr.dir * (cN - cr.pos);
    var vEff = cr.vmax, jj = cr.axis === 0 ? cr.line : nI, ii = cr.axis === 0 ? nI : cr.line;
    if (dist > 0 && dist < 6) {
      var gap = dist - 2.3;
      if (!green(cr.axis, ii, jj, T) && gap > -.25) vEff = Math.min(vEff, Math.max(0, gap) * 1.7);
      else if (gap > -.25 && gap < 1.2 && !green(cr.axis, ii, jj, T + .6)) vEff = Math.min(vEff, Math.max(0, gap) * 1.7);
    }
    // leader
    for (i = 0; i < cars.length; i++) {
      var o = cars[i]; if (o === cr || o.mode || o.axis !== cr.axis || o.line !== cr.line || o.dir !== cr.dir) continue;
      var g2 = cr.dir * (o.pos - cr.pos) - cr.len - .3; if (g2 > -cr.len && g2 < 3) vEff = Math.min(vEff, Math.max(0, g2) * 1.8);
    }
    // choose a turn when approaching an intersection
    if (cr.dec !== nI && dist < 3.2 && dist > 1.2) {
      cr.dec = nI; var rr = simR(), want = rr < .22 ? 1 : rr < .44 ? -1 : 0;
      if (want) { var nd = want * cr.dir * (cr.axis === 0 ? 1 : -1); var nl2 = laneMap[(1 - cr.axis) + '_' + nI + '_' + (cr.axis === 0 ? want * cr.dir : -want * cr.dir)]; if (nl2) cr.want = nl2; else cr.want = null; } else cr.want = null;
    }
    if (cr.want && dist <= 1.02) {            // enter the turn
      var nl3 = cr.want, C = cr.axis === 0 ? [cN, roadC(cr.line)] : [roadC(cr.line), cN], d1 = cr.axis === 0 ? [cr.dir, 0] : [0, cr.dir], d2 = nl3.axis === 0 ? [nl3.dir, 0] : [0, nl3.dir];
      var o1 = lanePoint(cr.axis, cr.line, cr.dir, cN), o2 = lanePoint(nl3.axis, nl3.line, nl3.dir, nl3.axis === 0 ? C[0] : C[1]);
      var p0 = [C[0] + (o1[0] - C[0]) - d1[0] * 1, C[1] + (o1[1] - C[1]) - d1[1] * 1], p2 = [C[0] + (o2[0] - C[0]) + d2[0] * 1, C[1] + (o2[1] - C[1]) + d2[1] * 1];
      var p1 = [C[0] + (o1[0] - C[0]) + (o2[0] - C[0]), C[1] + (o1[1] - C[1]) + (o2[1] - C[1])];
      // p0/p2 sit on the lane centre-lines: recompute exactly so the car does not jump
      p0 = [cr.axis === 0 ? C[0] - cr.dir * 1 : o1[0], cr.axis === 0 ? o1[1] : C[1] - cr.dir * 1];
      p2 = [nl3.axis === 0 ? C[0] + nl3.dir * 1 : o2[0], nl3.axis === 0 ? o2[1] : C[1] + nl3.dir * 1];
      p1 = [nl3.axis === 0 ? p0[0] : p2[0], nl3.axis === 0 ? p2[1] : p0[1]];
      if (cr.axis === 0) p1 = [p2[0], p0[1]]; else p1 = [p0[0], p2[1]];
      cr.turn = { p0: p0, p1: p1, p2: p2, lane: nl3, len: Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) };
      cr.tp = 0; cr.mode = 1; cr.want = null; return;
    }
    var acc = vEff > cr.v ? 1.3 : 4.2; cr.v += clamp(vEff - cr.v, -acc * dt, acc * dt); if (cr.v < .01 && vEff < .02) cr.v = 0;
    cr.pos += cr.dir * cr.v * dt;
    var pt = lanePoint(cr.axis, cr.line, cr.dir, cr.pos); cr.x = pt[0]; cr.y = pt[1];
    var ta = cr.axis === 0 ? (cr.dir > 0 ? 0 : Math.PI) : (cr.dir > 0 ? Math.PI / 2 : -Math.PI / 2); var da = ta - cr.ang; while (da > Math.PI) da -= TWO_PI; while (da < -Math.PI) da += TWO_PI; cr.ang += da * Math.min(1, dt * 8);
    if (cr.pos < cr.lane.a - 3 || cr.pos > cr.lane.b + 3) respawn(cr, simR);
  }

  function drawCar(c, cr) {
    var z0 = 1.6, ca = Math.cos(cr.ang), sa = Math.sin(cr.ang), X = cr.x, Y = cr.y, L = cr.len / 2, Wd = .24;
    var px = V.cx + sx(X, Y), py = V.cy + sy(X, Y, 2.4);
    if (px < -40 || px > V.w + 40 || py < -40 || py > V.h + 50) return;
    c.fillStyle = 'rgba(100,90,160,.2)'; c.beginPath(); c.ellipse(px + 2 * V.s, py + 1 * V.s, 25 * V.s * .62, 9 * V.s * .62, 0, 0, TWO_PI); c.fill();
    c.save(); c.translate(V.cx, V.cy);
    body(c, X, Y, 2.4 + z0, L, Wd, 6.5, ca, sa, cr.col, null);
    body(c, X - ca * .08, Y - sa * .08, 2.4 + z0 + 6.5, L * .52, Wd * .88, 5, ca, sa, cr.col, '#D2E7FA');
    // headlights
    c.fillStyle = '#FFF3C2'; var hx = X + ca * L, hy = Y + sa * L; c.beginPath(); c.arc(sx(hx - sa * .12, hy + ca * .12), sy(hx - sa * .12, hy + ca * .12, 4.6), 1.2 * V.s, 0, TWO_PI); c.arc(sx(hx + sa * .12, hy - ca * .12), sy(hx + sa * .12, hy - ca * .12, 4.6), 1.2 * V.s, 0, TWO_PI); c.fill();
    c.restore();
  }
  function body(c, X, Y, z, L, Wd, h, ca, sa, base, glass) {
    var cs = [[X + ca * L - sa * Wd, Y + sa * L + ca * Wd], [X + ca * L + sa * Wd, Y + sa * L - ca * Wd], [X - ca * L + sa * Wd, Y - sa * L - ca * Wd], [X - ca * L - sa * Wd, Y - sa * L + ca * Wd]];
    for (var i = 0; i < 4; i++) {
      var A = cs[i], B = cs[(i + 1) % 4], nx = B[1] - A[1], ny = -(B[0] - A[0]); var ln = Math.hypot(nx, ny); nx /= ln; ny /= ln;
      if (nx + ny <= .02) continue;
      var f = -.07 + .12 * ny - .09 * nx; c.fillStyle = glass ? shade(glass, f * .6) : shade(base, f);
      c.beginPath(); c.moveTo(sx(A[0], A[1]), sy(A[0], A[1], z)); c.lineTo(sx(B[0], B[1]), sy(B[0], B[1], z)); c.lineTo(sx(B[0], B[1]), sy(B[0], B[1], z + h)); c.lineTo(sx(A[0], A[1]), sy(A[0], A[1], z + h)); c.closePath(); c.fill();
      c.strokeStyle = c.fillStyle; c.lineWidth = .8; c.lineJoin = 'round'; c.stroke();
    }
    c.beginPath(); for (i = 0; i < 4; i++) { c.lineTo(sx(cs[i][0], cs[i][1]), sy(cs[i][0], cs[i][1], z + h)); } c.closePath();
    c.fillStyle = glass ? shade(base, .22) : shade(base, .24); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = .8; c.stroke();
  }

  /* ───────────── walkers (people + cyclists) ───────────── */
  function nid(i, j, qx, qy) { return i + ',' + j + ',' + qx + ',' + qy; }
  function setupNodes() {
    nodes = {}; var i, j, qx, qy;
    for (i = rect.x0; i <= rect.x1 + 1; i++) for (j = rect.y0; j <= rect.y1 + 1; j++) for (qx = -1; qx <= 1; qx += 2) for (qy = -1; qy <= 1; qy += 2) {
      var x = roadC(i) + 1.25 * qx, y = roadC(j) + 1.25 * qy, X = V.cx + sx(x, y), Y = V.cy + sy(x, y, 0);
      if (X > -30 && X < V.w + 30 && Y > -20 && Y < V.h + 30) nodes[nid(i, j, qx, qy)] = { i: i, j: j, qx: qx, qy: qy, x: x, y: y, nb: [] };
    }
    Object.keys(nodes).forEach(function (k) {
      var n = nodes[k], t;
      t = nodes[nid(n.i, n.j, -n.qx, n.qy)]; if (t) n.nb.push({ to: t, cross: 1, axis: 1 });     // crossing the y-road
      t = nodes[nid(n.i, n.j, n.qx, -n.qy)]; if (t) n.nb.push({ to: t, cross: 1, axis: 0 });     // crossing the x-road
      if (n.qx > 0) { t = nodes[nid(n.i + 1, n.j, -1, n.qy)]; if (t) n.nb.push({ to: t, cross: 0 }); }
      else { t = nodes[nid(n.i - 1, n.j, 1, n.qy)]; if (t) n.nb.push({ to: t, cross: 0 }); }
      if (n.qy > 0) { t = nodes[nid(n.i, n.j + 1, n.qx, -1)]; if (t) n.nb.push({ to: t, cross: 0 }); }
      else { t = nodes[nid(n.i, n.j - 1, n.qx, 1)]; if (t) n.nb.push({ to: t, cross: 0 }); }
    });
    var keys = Object.keys(nodes), r = rng(555), area = V.w * V.h, np = Math.round(clamp(area / 40000, 6, 52) * (quality ? .6 : 1)), nb = Math.round(clamp(area / 210000, 2, 10) * (quality ? .5 : 1));
    walkers = [];
    if (!keys.length) return;
    for (var k = 0; k < np + nb; k++) {
      var w = { bike: k >= np, sp: 0, from: null, to: null, e: null, t: 0, lat: (r() - .5) * .26, wait: 0, col: pick(r, CLOTH), skin: pick(r, SKIN), hair: pick(r, ['#8A6A5C', '#C9A27A', '#E8C9A0', '#6E5A66', '#F3BFD1']), ph: r() * 10, hat: r() < .3 };
      w.sp = w.bike ? 1.0 + r() * .5 : .38 + r() * .24; startWalker(w, r); walkers.push(w);
    }
  }
  function startWalker(w, r) {
    var keys = Object.keys(nodes); for (var t = 0; t < 12; t++) { var n = nodes[keys[Math.floor(r() * keys.length)]]; if (n.nb.length) { w.from = n; pickEdge(w, r); w.t = r(); return; } }
  }
  function pickEdge(w, r) {
    var n = w.from, opts = n.nb.filter(function (e) { return e.to !== w.prev; });
    if (!opts.length) opts = n.nb; if (!opts.length) { startWalker(w, r); return; }
    var tot = 0, ws = opts.map(function (e) { var q = e.cross ? .3 : 1; tot += q; return q; }), x = r() * tot, k = 0; while (k < opts.length - 1 && x > ws[k]) { x -= ws[k]; k++; }
    w.e = opts[k]; w.to = w.e.to; w.t = 0; w.len = Math.hypot(w.to.x - n.x, w.to.y - n.y); w.started = !w.e.cross;
  }
  function stepWalker(w, dt) {
    if (!w.e) return;
    if (!w.started) {                         // waiting at a kerb
      var n = w.from, g = toGreen(w.e.axis, n.i, n.j, T), car = green(w.e.axis, n.i, n.j, T);
      if (!car && g > 4.8) { w.started = true; } else { w.idle = true; return; }
    }
    w.idle = false; w.t += w.sp * dt / w.len;
    if (w.t >= 1) { w.prev = w.from; w.from = w.to; pickEdge(w, simR); }
  }
  function walkerPos(w) { var n = w.from, m = w.to; if (!m) return [n.x, n.y]; var t = Math.min(1, w.t), x = n.x + (m.x - n.x) * t, y = n.y + (m.y - n.y) * t, dx = m.x - n.x, dy = m.y - n.y, L = w.len || 1; return [x - dy / L * w.lat, y + dx / L * w.lat, dx / L, dy / L]; }

  function drawWalker(c, w) {
    var p = walkerPos(w), px = V.cx + sx(p[0], p[1]), py = V.cy + sy(p[0], p[1], 2.4); if (px < -30 || px > V.w + 30 || py < -30 || py > V.h + 40) return;
    var k = V.s * 1.12, ph = w.ph + T * (w.bike ? 9 : 7) * (w.idle ? 0 : 1), sw = Math.sin(ph), bob = w.idle ? 0 : Math.abs(sw) * .5 * k;
    var dxs = (p[2] - p[3]) * V.hw, dys = (p[2] + p[3]) * V.hh, face = dxs >= 0 ? 1 : -1;
    c.save(); c.translate(px, py);
    c.fillStyle = 'rgba(100,90,160,.2)'; c.beginPath(); c.ellipse(1 * k, .6 * k, (w.bike ? 9 : 4.6) * k, 2.2 * k, 0, 0, TWO_PI); c.fill();
    if (w.bike) {
      var ang = Math.atan2(dys, dxs || .0001), wr = 3.6 * k, ax = Math.cos(ang) * 5 * k, ay = Math.sin(ang) * 5 * k * .9;
      c.strokeStyle = '#C9C2E0'; c.lineWidth = 1 * k;
      [[-1], [1]].forEach(function (s) { c.beginPath(); c.ellipse(s[0] * ax, s[0] * ay - wr, wr, wr * .62, ang, 0, TWO_PI); c.stroke(); });
      c.strokeStyle = shade(w.col, -.1); c.lineWidth = 1.3 * k; c.beginPath(); c.moveTo(-ax, -ay - wr); c.lineTo(0, -wr * 2.1); c.lineTo(ax, ay - wr); c.moveTo(0, -wr * 2.1); c.lineTo(-ax * .2, -wr * 1.2); c.stroke();
      c.strokeStyle = '#A9B6D8'; c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(0, -wr * 1.5); c.lineTo(Math.cos(ph) * 1.5 * k, -wr * 1.5 + Math.sin(ph) * 1.5 * k + 1.2 * k); c.stroke();
      body2(c, 0, -wr * 2.1 - bob * .3, k, w, face, true, 0);
    } else {
      c.strokeStyle = '#9DB0DD'; c.lineWidth = 1.7 * k; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-.9 * k, -5.2 * k - bob); c.lineTo(-.9 * k + sw * 2.4 * k, -.4 * k); c.moveTo(.9 * k, -5.2 * k - bob); c.lineTo(.9 * k - sw * 2.4 * k, -.4 * k); c.stroke();
      body2(c, 0, -5.2 * k - bob, k, w, face, false, sw);
    }
    c.restore();
  }
  function body2(c, x, y, k, w, face, bike, sw) {
    c.fillStyle = w.col; c.beginPath(); roundRect(c, x - 2.6 * k, y - 6.6 * k, 5.2 * k, 6.8 * k, 2.2 * k); c.fill();
    c.strokeStyle = shade(w.col, -.12); c.lineWidth = 1.3 * k; c.lineCap = 'round'; c.beginPath();
    if (bike) { c.moveTo(x, y - 5 * k); c.lineTo(x + face * 3.4 * k, y - 3.2 * k); } else { c.moveTo(x - 2.5 * k, y - 5.4 * k); c.lineTo(x - 2.7 * k - sw * 1.2 * k, y - 2.4 * k); c.moveTo(x + 2.5 * k, y - 5.4 * k); c.lineTo(x + 2.7 * k + sw * 1.2 * k, y - 2.4 * k); }
    c.stroke();
    c.fillStyle = w.skin; c.beginPath(); c.arc(x, y - 9.2 * k, 2.7 * k, 0, TWO_PI); c.fill();
    c.fillStyle = w.hair; c.beginPath(); c.arc(x - face * .3 * k, y - 9.9 * k, 2.8 * k, Math.PI * 1.02, Math.PI * 2.02); c.fill();
    if (w.hat) { c.fillStyle = shade(w.col, -.05); c.beginPath(); c.arc(x, y - 10.3 * k, 2.9 * k, Math.PI, TWO_PI); c.fill(); }
  }
  function roundRect(c, x, y, w, h, r) { c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); }

  /* ───────────── sky: clouds + birds ───────────── */
  function initSky() {
    var r = rng(4242), n = Math.round(clamp(V.w / 420, 3, 5)); clouds = []; flocks = [];
    for (var i = 0; i < n; i++) {
      var k = (.55 + r() * .6) * V.s * 1.3, blobs = [], nb = 5 + Math.floor(r() * 3), k2;
      for (k2 = 0; k2 < nb; k2++) blobs.push([k2 * 24 - nb * 12 + r() * 8, -Math.sin(k2 / (nb - 1) * Math.PI) * 14 - r() * 6, 24 + r() * 14]);
      var wpx = Math.ceil((nb * 24 + 90) * k), hpx = Math.ceil(110 * k), sp = D.createElement('canvas'); sp.width = Math.ceil(wpx * V.dpr); sp.height = Math.ceil(hpx * V.dpr);
      var c = sp.getContext('2d'); c.setTransform(V.dpr, 0, 0, V.dpr, wpx / 2 * V.dpr, hpx * .55 * V.dpr);
      [[1, 'rgba(196,182,240,.34)', 9], [0, 'rgba(255,255,255,.92)', 0]].forEach(function (L) {
        blobs.forEach(function (b) { var R = b[2] * k, X = b[0] * k, Y = (b[1] + L[2]) * k, g = c.createRadialGradient(X, Y, R * .15, X, Y, R); g.addColorStop(0, L[0] ? L[1] : 'rgba(255,255,255,.95)'); g.addColorStop(.62, L[0] ? L[1].replace('.34', '.2') : 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, R, 0, TWO_PI); c.fill(); });
      });
      clouds.push({ x: r() * (V.w + 400) - 200, y: V.h * (.05 + r() * .85), s: k / V.s, sp: 6 + r() * 12, spr: sp, w: wpx, h: hpx });
    }
    for (i = 0; i < 3; i++) flocks.push(newFlock(r, true));
  }
  function newFlock(r, anywhere) { var n = 3 + Math.floor(r() * 3), f = { x: anywhere ? r() * V.w : -80, y: V.h * (.1 + r() * .7), vx: 36 + r() * 30, vy: -3 + r() * 6, b: [], z: .8 + r() * .5 }; for (var i = 0; i < n; i++) f.b.push([-i * 26 * f.z - r() * 10, (r() - .5) * 34, r() * 6]); return f; }
  function drawClouds(c, shadow) {
    clouds.forEach(function (cl) {
      var X = cl.x, Y = cl.y; if (X < -300 || X > V.w + 300) return;
      if (shadow) { c.fillStyle = 'rgba(130,118,186,.09)'; c.beginPath(); c.ellipse(X + 40, Y + 130 * V.s, cl.w * .38, cl.h * .2, 0, 0, TWO_PI); c.fill(); return; }
      c.drawImage(cl.spr, X - cl.w / 2, Y - cl.h * .55, cl.w, cl.h);
    });
  }
  function drawBirds(c) {
    flocks.forEach(function (f) {
      f.b.forEach(function (b) {
        var X = f.x + b[0], Y = f.y + b[1] + Math.sin(T * 2 + b[2]) * 3, fl = Math.sin(T * 9 + b[2] * 2) * 5 * f.z * V.s, k = f.z * V.s;
        c.fillStyle = 'rgba(110,100,170,.12)'; c.beginPath(); c.ellipse(X, Y + 90 * V.s, 7 * k, 2.4 * k, 0, 0, TWO_PI); c.fill();
        c.strokeStyle = '#FFFFFF'; c.lineWidth = 3.2 * k; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X - 8 * k, Y - fl); c.quadraticCurveTo(X - 3 * k, Y - 3 * k, X, Y); c.quadraticCurveTo(X + 3 * k, Y - 3 * k, X + 8 * k, Y - fl); c.stroke();
        c.strokeStyle = '#B9A6E8'; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(X - 8 * k, Y - fl); c.quadraticCurveTo(X - 3 * k, Y - 3 * k, X, Y); c.quadraticCurveTo(X + 3 * k, Y - 3 * k, X + 8 * k, Y - fl); c.stroke();
      });
    });
  }

  /* ───────────── water ───────────── */
  function drawWater(c) {
    var i, s, j;
    for (i = 0; i < POOLS.length; i++) {
      var p = POOLS[i], x0 = p.x, y0 = p.y, x1 = p.x + p.w, y1 = p.y + p.d, zr = 2.6;
      if (!onScreen(V.cx + sx(x0, y1), V.cy + sy(x0, y0, 0), V.cx + sx(x1, y0), V.cy + sy(x1, y1, 0), 20)) continue;
      c.save(); c.translate(V.cx, V.cy); path(c, [x0, y0, zr, x1, y0, zr, x1, y1, zr, x0, y1, zr]); c.clip();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1 * V.s;
      for (s = 0; s < 7; s++) {
        c.beginPath();
        for (j = 0; j <= 14; j++) { var u = x0 + p.w * j / 14, v = y0 + p.d * ((s + .5) / 7) + Math.sin(j * .9 + T * 1.6 + s * 1.7) * .06, X = sx(u, v), Y = sy(u, v, -3) + Math.sin(T * 1.2 + s + j * .5) * .6; j ? c.lineTo(X, Y) : c.moveTo(X, Y); }
        c.stroke();
      }
      var sg = ((T * .22 + i * .37) % 1), swx = x0 + .3 + (p.w - .6) * (sg < .5 ? sg * 2 : (1 - sg) * 2), swy = y0 + p.d * .5 + (i ? .25 : -.2), SX = sx(swx, swy), SY = sy(swx, swy, -2.5);   // swimmer
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1 * V.s; for (j = 0; j < 3; j++) { var rr = ((T * 1.4 + j * .33) % 1); c.globalAlpha = 1 - rr; c.beginPath(); c.ellipse(SX, SY + 1 * V.s, (4 + rr * 9) * V.s, (1.8 + rr * 4) * V.s, 0, 0, TWO_PI); c.stroke(); } c.globalAlpha = 1;
      c.fillStyle = '#F3BFD1'; c.beginPath(); c.arc(SX, SY - 2 * V.s, 2.6 * V.s, 0, TWO_PI); c.fill(); c.fillStyle = '#F7D2B6'; c.beginPath(); c.arc(SX + 1.4 * V.s, SY - 1.4 * V.s, 1.7 * V.s, 0, TWO_PI); c.fill();
      c.restore();
    }
    for (i = 0; i < PONDS.length; i++) {
      var q = PONDS[i];
      c.save(); c.translate(V.cx, V.cy); path(c, [q.x, q.y, 2.7, q.x + q.w, q.y, 2.7, q.x + q.w, q.y + q.d, 2.7, q.x, q.y + q.d, 2.7]); c.clip();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1 * V.s;
      for (s = 0; s < 4; s++) { c.beginPath(); for (j = 0; j <= 10; j++) { var uu = q.x + q.w * j / 10, vv = q.y + q.d * ((s + .5) / 4) + Math.sin(j + T * 1.3 + s * 2) * .05; j ? c.lineTo(sx(uu, vv), sy(uu, vv, 2.7)) : c.moveTo(sx(uu, vv), sy(uu, vv, 2.7)); } c.stroke(); }
      c.restore();
    }
  }
  function drawSignals(c) {
    c.save(); c.translate(V.cx, V.cy);
    SIGS.forEach(function (g) {
      var X = sx(g.x, g.y), Y = sy(g.x, g.y, 2.4), k = V.s;
      c.strokeStyle = '#D6CFEA'; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y - 17 * k); c.stroke();
      var a = green(0, g.i, g.j, T), b = green(1, g.i, g.j, T);
      c.fillStyle = '#FFFFFF'; c.beginPath(); roundRect(c, X - 5 * k, Y - 22 * k, 10 * k, 6 * k, 2.5 * k); c.fill();
      c.fillStyle = a ? '#7FD1AE' : '#F29AA6'; c.beginPath(); c.arc(X - 2.3 * k, Y - 19 * k, 1.9 * k, 0, TWO_PI); c.fill();
      c.fillStyle = b ? '#7FD1AE' : '#F29AA6'; c.beginPath(); c.arc(X + 2.3 * k, Y - 19 * k, 1.9 * k, 0, TWO_PI); c.fill();
    });
    c.restore();
  }

  /* ───────────── frame ───────────── */
  var dyn = [];
  function frame(now) {
    raf = 0; if (!running) return;
    var dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (motion && !paused) { T += dt; step(dt); }
    var r0 = performance.now(); render(); rms = rms * .9 + (performance.now() - r0) * .1; frames++;
    if (motion && !paused) {
      fpsEMA = fpsEMA * .95 + (1 / Math.max(dt, .001)) * .05;
      if (frames > 120 && fpsEMA < 24) { slow++; if (slow > 60 && quality < 2) { quality++; slow = 0; fpsEMA = 60; if (quality === 2) relayout(); else { spawnAllSoft(); } } } else slow = Math.max(0, slow - 1);
      raf = W.requestAnimationFrame(frame);
    }
  }
  function spawnAllSoft() { cars = cars.slice(0, Math.ceil(cars.length * .6)); walkers = walkers.slice(0, Math.ceil(walkers.length * .6)); }
  function step(dt) {
    var i;
    for (i = 0; i < cars.length; i++) stepCar(cars[i], dt);
    for (i = 0; i < walkers.length; i++) stepWalker(walkers[i], dt);
    for (i = 0; i < clouds.length; i++) { var cl = clouds[i]; cl.x += cl.sp * dt; if (cl.x > V.w + 240) { cl.x = -240; cl.y = V.h * (.04 + simR() * .86); } }
    for (i = 0; i < flocks.length; i++) { var f = flocks[i]; f.x += f.vx * dt; f.y += f.vy * dt * .3; if (f.x > V.w + 120) flocks[i] = newFlock(simR, false); }
  }
  function render() {
    var c = ctx; c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.clearRect(0, 0, V.w, V.h);
    c.drawImage(ground, 0, 0, V.w, V.h);
    if (quality < 1) drawClouds(c, true);
    drawWater(c);
    c.save(); c.translate(0, 0);
    // dynamic entities → depth list
    dyn.length = 0; var i;
    for (i = 0; i < cars.length; i++) dyn.push({ d: cars[i].x + cars[i].y + .2, car: cars[i] });
    for (i = 0; i < walkers.length; i++) { var p = walkerPos(walkers[i]); dyn.push({ d: p[0] + p[1] + .1, w: walkers[i] }); }
    for (i = 0; i < SIGS.length; i++) dyn.push({ d: SIGS[i].d + .3, sig: SIGS[i] });
    dyn.sort(function (a, b) { return a.d - b.d; });
    var a = 0, b = 0, S = STATIC, sway = motion && !paused;
    while (a < S.length || b < dyn.length) {
      if (b >= dyn.length || (a < S.length && S[a].d <= dyn[b].d)) {
        var o = S[a++];
        if (o.cv) c.drawImage(o.cv, o.px, o.py, o.w, o.h);
        else {
          var sp = o.tree, k = sway ? Math.sin(T * .9 + o.ph) * .028 + Math.sin(T * 2.1 + o.ph * 1.7) * .012 : 0;
          c.setTransform(V.dpr, 0, k * V.dpr, V.dpr, (o.px - k * 0) * V.dpr, o.py * V.dpr); c.drawImage(sp.cv, -sp.ax, -sp.ay, sp.w, sp.h); c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
        }
      } else {
        var e = dyn[b++];
        if (e.car) drawCar(c, e.car); else if (e.w) drawWalker(c, e.w); else { c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); drawOneSignal(c, e.sig); }
      }
    }
    c.restore();
    drawBirds(c); drawClouds(c, false);
  }
  function drawOneSignal(c, g) {
    var X = V.cx + sx(g.x, g.y), Y = V.cy + sy(g.x, g.y, 2.4), k = V.s;
    c.strokeStyle = '#D6CFEA'; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y - 17 * k); c.stroke();
    var a = green(0, g.i, g.j, T), b = green(1, g.i, g.j, T);
    c.fillStyle = '#FFFFFF'; c.beginPath(); roundRect(c, X - 5 * k, Y - 22 * k, 10 * k, 6 * k, 2.5 * k); c.fill();
    c.fillStyle = a ? '#7FD1AE' : '#F29AA6'; c.beginPath(); c.arc(X - 2.3 * k, Y - 19 * k, 1.9 * k, 0, TWO_PI); c.fill();
    c.fillStyle = b ? '#7FD1AE' : '#F29AA6'; c.beginPath(); c.arc(X + 2.3 * k, Y - 19 * k, 1.9 * k, 0, TWO_PI); c.fill();
  }

  /* ───────────── lifecycle ───────────── */
  function relayout() { layout(); initSky(); render(); }
  var rzT = 0;
  function onResize() { clearTimeout(rzT); rzT = setTimeout(function () { try { relayout(); } catch (e) { fail(e); } }, 160); }
  function start() { if (running) return; running = true; last = performance.now(); if (!raf) raf = W.requestAnimationFrame(frame); }
  function stop() { running = false; if (raf) { W.cancelAnimationFrame(raf); raf = 0; } }
  function setMotion(on) {
    motion = !!on; D.documentElement.classList.toggle('lc-still', !motion);
    if (!ctx) return;
    if (motion) { running = false; start(); } else { stop(); render(); }
  }
  function fail(e) { D.documentElement.classList.add('lc-nofx'); try { stop(); if (cv && cv.parentNode) cv.parentNode.removeChild(cv); } catch (x) {} if (W.console) console.warn('Kloze city disabled:', e && e.message); }

  function init() {
    try {
      cv = D.createElement('canvas'); cv.className = 'lc-canvas'; cv.setAttribute('aria-hidden', 'true'); cv.setAttribute('role', 'presentation');
      var host = D.getElementById('lc-stage') || D.body; host.insertBefore(cv, host.firstChild); ctx = cv.getContext('2d');
      if (!ctx) throw new Error('no 2d context');
      cars = []; walkers = []; clouds = []; flocks = [];
      layout(); initSky();
      var pref = null; try { pref = localStorage.getItem('kloze.motion'); } catch (e) {}
      var reduced = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
      motion = pref === 'off' ? false : pref === 'on' ? true : !reduced;
      T = 8; for (var k = 0; k < 40; k++) step(.1);            // warm-up so cars already sit in traffic
      render(); D.documentElement.classList.add('lc-ready'); D.documentElement.classList.toggle('lc-still', !motion);
      if (motion) start();
      W.addEventListener('resize', onResize, { passive: true });
      D.addEventListener('visibilitychange', function () { if (D.hidden) stop(); else if (motion) { running = false; start(); } });
      if (W.matchMedia) { var mq = W.matchMedia('(prefers-reduced-motion: reduce)'); var h = function () { var p2 = null; try { p2 = localStorage.getItem('kloze.motion'); } catch (e) {} if (!p2) setMotion(!mq.matches); }; if (mq.addEventListener) mq.addEventListener('change', h); }
    } catch (e) { fail(e); }
  }
  W.KlozeCity = {
    setMotion: function (on) { try { setMotion(on); } catch (e) { fail(e); } }, get motion() { return motion; },
    stats: function () { return { frames: frames, cars: cars ? cars.length : 0, walkers: walkers ? walkers.length : 0, bikes: walkers ? walkers.filter(function (w) { return w.bike; }).length : 0, clouds: clouds ? clouds.length : 0, flocks: flocks ? flocks.length : 0, trees: TREES ? TREES.length : 0, objects: STATIC ? STATIC.length : 0, pools: POOLS ? POOLS.length : 0, quality: quality, fps: Math.round(fpsEMA), renderMs: +rms.toFixed(2), T: T, running: running, dpr: V.dpr, scale: V.s }; },
    advance: function (sec) { var n = Math.round(sec / .05); for (var i = 0; i < n; i++) { T += .05; step(.05); } render(); }
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
