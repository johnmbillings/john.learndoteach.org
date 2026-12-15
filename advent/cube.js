/* Cube3D - self-contained interactive 3D Rubik's cube (2x2 / 3x3) on a <canvas>.
 * window.Cube3D(container, opts) -> api
 * opts: { size: 2|3, scramble: int, seed: int, onSolved: fn(moveCount), colors: [U,D,F,B,L,R] }
 * api:  { scramble(), reset(), destroy(), undo(), isSolved(), turn(face, dir), moveCount() }
 */
(function () {
  'use strict';

  // Direction index: 0 +x(R) 1 -x(L) 2 +y(U) 3 -y(D) 4 +z(F) 5 -z(B)
  var DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  var DIR_COLOR = [5, 4, 0, 1, 2, 3]; // direction index -> slot in colors [U,D,F,B,L,R]
  var FACE_DIR = { R: 0, L: 1, U: 2, D: 3, F: 4, B: 5 };
  var DEF_COLORS = ['#f5f5f5', '#ffd400', '#1aa84f', '#2360d8', '#ff7a12', '#d92a2a'];
  var BODY = [16, 16, 20];
  var TURN_MS = 180;

  function dirIndex(v) {
    for (var k = 0; k < 3; k++) {
      if (v[k] > 0.5) return 2 * k;
      if (v[k] < -0.5) return 2 * k + 1;
    }
    return -1;
  }
  // Rotate vector v (in place) about axis k by q quarter turns (right-hand rule).
  function rotQ(v, k, q) {
    var i = (k + 1) % 3, j = (k + 2) % 3, a = v[i], b = v[j];
    q = ((q % 4) + 4) % 4;
    if (q === 1) { v[i] = -b; v[j] = a; }
    else if (q === 2) { v[i] = -a; v[j] = -b; }
    else if (q === 3) { v[i] = b; v[j] = -a; }
    return v;
  }
  // Rotate vector about axis k by angle (radians); returns a new vector.
  function rotA(v, k, ang) {
    var i = (k + 1) % 3, j = (k + 2) % 3, c = Math.cos(ang), s = Math.sin(ang);
    var o = [v[0], v[1], v[2]];
    o[i] = v[i] * c - v[j] * s;
    o[j] = v[i] * s + v[j] * c;
    return o;
  }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function parseColors(list) {
    var c = document.createElement('canvas');
    c.width = c.height = 1;
    var x = c.getContext('2d'), out = [];
    for (var i = 0; i < 6; i++) {
      x.fillStyle = '#000';
      x.fillStyle = list[i];
      x.fillRect(0, 0, 1, 1);
      var d = x.getImageData(0, 0, 1, 1).data;
      out.push([d[0], d[1], d[2]]);
    }
    return out;
  }
  function rgb(c, m) {
    return 'rgb(' + Math.round(c[0] * m) + ',' + Math.round(c[1] * m) + ',' + Math.round(c[2] * m) + ')';
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function pointInPoly(x, y, p) {
    var inside = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      var xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function Cube3D(container, opts) {
    opts = opts || {};
    var N = opts.size === 2 ? 2 : 3;
    var HC = (N - 1) / 2;          // outer layer coordinate (cubie units)
    var CS = 2 / N;                // cubie size in world units (cube half-extent = 1)
    var colors = parseColors(opts.colors && opts.colors.length === 6 ? opts.colors : DEF_COLORS);
    var onSolved = typeof opts.onSolved === 'function' ? opts.onSolved : null;
    var seed = (opts.seed === undefined || opts.seed === null) ? null : (opts.seed | 0);
    var scrambleN = opts.scramble | 0;

    var canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;touch-action:none;-webkit-touch-callout:none;' +
      '-webkit-user-select:none;user-select:none;cursor:grab;';
    container.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    var W = 0, dpr = 1;            // CSS size and pixel ratio
    var yaw = -0.62, pitch = 0.48; // view orbit
    var DIST = 5.4;
    var cubies = [], moves = [], queue = [], anim = null;
    var raf = 0, destroyed = false, hits = [];
    var ptr = null;                // active pointer gesture

    // ---------- state ----------
    function buildSolved() {
      cubies = [];
      for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) for (var z = 0; z < N; z++) {
        var p = [x - HC, y - HC, z - HC], st = [-1, -1, -1, -1, -1, -1];
        for (var d = 0; d < 6; d++) {
          var k = d >> 1, s = (d & 1) ? -1 : 1;
          if (p[k] === s * HC) st[d] = DIR_COLOR[d];
        }
        cubies.push({ p: p, st: st });
      }
    }
    function inLayer(c, k, layer) { return Math.abs(c.p[k] - layer) < 1e-6; }
    function applyMove(m) {
      for (var i = 0; i < cubies.length; i++) {
        var c = cubies[i];
        if (!inLayer(c, m.k, m.layer)) continue;
        rotQ(c.p, m.k, m.q);
        var ns = [-1, -1, -1, -1, -1, -1];
        for (var d = 0; d < 6; d++) {
          if (c.st[d] < 0) continue;
          ns[dirIndex(rotQ(DIRS[d].slice(), m.k, m.q))] = c.st[d];
        }
        c.st = ns;
      }
    }
    function isSolved() {
      var face = [-1, -1, -1, -1, -1, -1];
      for (var i = 0; i < cubies.length; i++) {
        var st = cubies[i].st;
        for (var d = 0; d < 6; d++) {
          if (st[d] < 0) continue;
          if (face[d] < 0) face[d] = st[d];
          else if (face[d] !== st[d]) return false;
        }
      }
      return true;
    }
    function faceMove(face, dir) {
      var d = FACE_DIR[face];
      if (d === undefined) return null;
      var k = d >> 1, s = (d & 1) ? -1 : 1;
      return { k: k, layer: s * HC, q: -(dir < 0 ? -1 : 1) * s };
    }
    function doScramble(n, rnd) {
      var prev = -1, prev2 = -1, prevDir = 0;
      for (var i = 0; i < n; i++) {
        var d, dir;
        for (;;) {
          d = Math.floor(rnd() * 6);
          dir = rnd() < 0.5 ? -1 : 1;
          if (d !== prev) break;
          if (dir === prevDir && d !== prev2) break; // allow a double turn, never a triple
        }
        var k = d >> 1, s = (d & 1) ? -1 : 1;
        applyMove({ k: k, layer: s * HC, q: -dir * s });
        prev2 = prev; prev = d; prevDir = dir;
      }
    }

    // ---------- moves / animation ----------
    function startMove(m) {
      var set = [];
      for (var i = 0; i < cubies.length; i++) set.push(inLayer(cubies[i], m.k, m.layer));
      anim = { m: m, set: set, t0: 0 };
      loop();
    }
    function enqueue(m) {
      queue.push(m);
      if (!anim) startMove(queue.shift());
    }
    function userMove(m) {
      moves.push(m);
      enqueue(m);
    }
    function finishMove() {
      var m = anim.m, was = isSolved();
      anim = null;
      applyMove(m);
      if (!was && isSolved() && onSolved) {
        try { onSolved(moves.length); } catch (e) { setTimeout(function () { throw e; }, 0); }
      }
      if (queue.length) startMove(queue.shift());
    }
    function loop() {
      if (raf || destroyed) return;
      raf = requestAnimationFrame(function (now) {
        raf = 0;
        if (anim) {
          if (!anim.t0) anim.t0 = now;
          anim.t = Math.min(1, (now - anim.t0) / TURN_MS);
          draw();
          if (anim.t >= 1) finishMove();
          loop(); // next frame, or one final frame with the committed state
        } else {
          draw();
        }
      });
    }

    // ---------- rendering ----------
    function resize() {
      var w = container.clientWidth || 320;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      if (w === W && canvas.width === Math.round(w * dpr)) return;
      W = w;
      canvas.width = canvas.height = Math.round(w * dpr);
      canvas.style.height = w + 'px';
      loop();
    }
    function toView(v) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy, y = v[1];
      return [x, y * cp - z * sp, y * sp + z * cp];
    }
    function project(v) {
      var f = W * 1.02, s = f / (DIST - v[2]);
      return [W / 2 + v[0] * s, W / 2 - v[1] * s];
    }
    function roundPoly(p, r) {
      ctx.beginPath();
      for (var i = 0; i < 4; i++) {
        var a = p[(i + 3) % 4], b = p[i], c = p[(i + 1) % 4];
        var sx = b[0] + (a[0] - b[0]) * r, sy = b[1] + (a[1] - b[1]) * r;
        var ex = b[0] + (c[0] - b[0]) * r, ey = b[1] + (c[1] - b[1]) * r;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        ctx.quadraticCurveTo(b[0], b[1], ex, ey);
      }
      ctx.closePath();
    }
    function draw() {
      if (destroyed || !W) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, W);
      var L = [-0.35, 0.55, 0.76], ln = Math.sqrt(L[0] * L[0] + L[1] * L[1] + L[2] * L[2]);
      L = [L[0] / ln, L[1] / ln, L[2] / ln];
      var ang = anim ? ease(anim.t) * anim.m.q * Math.PI / 2 : 0;
      var faces = [], half = CS / 2, inset = 0.86;
      hits = [];
      for (var ci = 0; ci < cubies.length; ci++) {
        var c = cubies[ci], moving = anim && anim.set[ci];
        var cen = [c.p[0] * CS, c.p[1] * CS, c.p[2] * CS];
        for (var d = 0; d < 6; d++) {
          var k = d >> 1, n = DIRS[d];
          // skip faces shared with a neighbour that moves together with this cubie
          var nb = c.p[k] + n[k];
          if (Math.abs(nb) <= HC + 1e-6) {
            if (!anim) continue;
            var same = false;
            for (var cj = 0; cj < cubies.length; cj++) {
              var o = cubies[cj];
              if (Math.abs(o.p[k] - nb) < 1e-6 && Math.abs(o.p[(k + 1) % 3] - c.p[(k + 1) % 3]) < 1e-6 &&
                  Math.abs(o.p[(k + 2) % 3] - c.p[(k + 2) % 3]) < 1e-6) { same = !!anim.set[cj] === !!moving; break; }
            }
            if (same) continue;
          }
          var i = (k + 1) % 3, j = (k + 2) % 3;
          var fc = [cen[0] + n[0] * half, cen[1] + n[1] * half, cen[2] + n[2] * half];
          var corners = [], sticker = [], nn = n;
          for (var q = 0; q < 4; q++) {
            var su = (q === 0 || q === 3) ? -1 : 1, sv = q < 2 ? -1 : 1, pt = fc.slice(), ps = fc.slice();
            pt[i] += su * half; pt[j] += sv * half;
            ps[i] += su * half * inset; ps[j] += sv * half * inset;
            corners.push(pt); sticker.push(ps);
          }
          if (moving) {
            nn = rotA(n, anim.m.k, ang);
            fc = rotA(fc, anim.m.k, ang);
            for (q = 0; q < 4; q++) { corners[q] = rotA(corners[q], anim.m.k, ang); sticker[q] = rotA(sticker[q], anim.m.k, ang); }
          }
          var vn = toView(nn), vc = toView(fc);
          // back-face cull against the camera position (0,0,DIST)
          if (vn[0] * (0 - vc[0]) + vn[1] * (0 - vc[1]) + vn[2] * (DIST - vc[2]) <= 0) continue;
          var poly = [], spoly = [];
          for (q = 0; q < 4; q++) { poly.push(project(toView(corners[q]))); spoly.push(project(toView(sticker[q]))); }
          var ndl = Math.max(0, vn[0] * L[0] + vn[1] * L[1] + vn[2] * L[2]);
          faces.push({ z: vc[2], poly: poly, spoly: spoly, col: c.st[d], ndl: ndl, ci: ci, d: d, fc: fc, p: c.p });
        }
      }
      faces.sort(function (a, b) { return a.z - b.z; });
      for (var fi = 0; fi < faces.length; fi++) {
        var f = faces[fi];
        var bodyCol = rgb(BODY, 0.75 + 0.6 * f.ndl);
        ctx.fillStyle = bodyCol; ctx.strokeStyle = bodyCol; ctx.lineWidth = 1; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(f.poly[0][0], f.poly[0][1]);
        for (var q2 = 1; q2 < 4; q2++) ctx.lineTo(f.poly[q2][0], f.poly[q2][1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        if (f.col >= 0) {
          ctx.fillStyle = rgb(colors[f.col], 0.64 + 0.38 * f.ndl);
          roundPoly(f.spoly, 0.22);
          ctx.fill();
          if (!anim) hits.push(f);
        }
      }
    }

    // ---------- interaction ----------
    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    function pick(x, y) {
      var best = null;
      for (var i = 0; i < hits.length; i++) {
        if (hits[i].z > (best ? best.z : -1e9) && pointInPoly(x, y, hits[i].poly)) best = hits[i];
      }
      return best;
    }
    function onDown(e) {
      if (ptr || anim || (e.pointerType === 'mouse' && e.button !== 0)) return;
      var p = pos(e);
      ptr = { id: e.pointerId, x0: p[0], y0: p[1], lx: p[0], ly: p[1], hit: pick(p[0], p[1]), done: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    }
    function onMove(e) {
      if (!ptr || e.pointerId !== ptr.id) return;
      e.preventDefault();
      var p = pos(e);
      if (!ptr.hit) { // orbit
        yaw += (p[0] - ptr.lx) * 0.011;
        pitch = Math.max(-1.25, Math.min(1.25, pitch + (p[1] - ptr.ly) * 0.011));
        ptr.lx = p[0]; ptr.ly = p[1];
        loop();
        return;
      }
      if (ptr.done || anim) return;
      var dx = p[0] - ptr.x0, dy = p[1] - ptr.y0;
      if (dx * dx + dy * dy < 12 * 12) return;
      ptr.done = true;
      var m = swipeMove(ptr.hit, dx, dy);
      if (m) userMove(m);
    }
    function onUp(e) {
      if (!ptr || e.pointerId !== ptr.id) return;
      ptr = null;
    }
    // Translate a swipe over a face into a layer move.
    function swipeMove(h, dx, dy) {
      var k = h.d >> 1, n = DIRS[h.d], base = project(toView(h.fc));
      var best = null;
      for (var t = 1; t <= 2; t++) {
        var a = (k + t) % 3, pt = h.fc.slice();
        pt[a] += 0.3;
        var pr = project(toView(pt)), vx = pr[0] - base[0], vy = pr[1] - base[1];
        var len = Math.sqrt(vx * vx + vy * vy) || 1, dot = (dx * vx + dy * vy) / len;
        if (!best || Math.abs(dot) > Math.abs(best.dot)) best = { a: a, dot: dot };
      }
      var a = best.a, w = 3 - k - a, su = best.dot < 0 ? -1 : 1;
      // velocity of the face centre under +rotation about e_w is e_w x n; take its component along e_a
      var ew = [0, 0, 0]; ew[w] = 1;
      var cross = [ew[1] * n[2] - ew[2] * n[1], ew[2] * n[0] - ew[0] * n[2], ew[0] * n[1] - ew[1] * n[0]];
      var q = su * (cross[a] < 0 ? -1 : 1);
      return { k: w, layer: h.p[w], q: q };
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    var ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(container); }
    else window.addEventListener('resize', resize);

    // ---------- api ----------
    function clearAll() { anim = null; queue = []; moves = []; }
    var api = {
      reset: function () { clearAll(); buildSolved(); loop(); },
      scramble: function () {
        clearAll(); buildSolved();
        doScramble(scrambleN, seed === null ? Math.random : mulberry32(seed));
        loop();
      },
      turn: function (face, dir) {
        var m = faceMove(face, dir);
        if (m) userMove(m);
        return !!m;
      },
      undo: function () {
        if (!moves.length) return false;
        var m = moves.pop();
        enqueue({ k: m.k, layer: m.layer, q: -m.q });
        return true;
      },
      isSolved: isSolved,
      moveCount: function () { return moves.length; },
      destroy: function () {
        destroyed = true;
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };

    buildSolved();
    if (scrambleN > 0) doScramble(scrambleN, seed === null ? Math.random : mulberry32(seed));
    resize();
    loop();
    return api;
  }

  window.Cube3D = Cube3D;
})();
