/* ==========================================================================
   SKYBREAK: AIR COMBAT — core/util.js
   Shared math helpers. Ported and extended from the original LANGIT DAN BAJA build.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = {};

  U.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  U.lerp = function (a, b, t) { return a + (b - a) * t; };
  U.damp = function (a, b, lambda, dt) { return a + (b - a) * (1 - Math.exp(-lambda * dt)); };
  U.rand = function (a, b) { return a + Math.random() * (b - a); };
  U.randInt = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  U.fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  U.sign = function (v) { return v < 0 ? -1 : 1; };

  /* Shortest signed angle from a to b. */
  U.angleDelta = function (a, b) {
    var d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  U.angleLerp = function (a, b, t) { return a + U.angleDelta(a, b) * t; };

  /* Value noise + fractal Brownian motion (same hashing approach as the original game). */
  function hash(x, y) {
    var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  U.noise = function (x, y) {
    var i = Math.floor(x), j = Math.floor(y);
    var u = x - i, v = y - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  U.fbm = function (x, y, oct) {
    oct = oct || 4;
    var s = 0, a = 0.5, f = 1, n = 0;
    for (var i = 0; i < oct; i++) { s += U.noise(x * f, y * f) * a; n += a; a *= 0.5; f *= 2; }
    return s / n;
  };

  U.forward = function (yaw, pitch, out) {
    out = out || new THREE.Vector3();
    var cp = Math.cos(pitch);
    return out.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
  };

  U.dist2D = function (ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); };

  U.timeStr = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  };

  /* Simple event bus. */
  U.Events = function () {
    var map = {};
    return {
      on: function (k, fn) { (map[k] = map[k] || []).push(fn); },
      off: function (k, fn) { if (map[k]) map[k] = map[k].filter(function (f) { return f !== fn; }); },
      emit: function (k, a, b) { var l = map[k]; if (l) for (var i = 0; i < l.length; i++) l[i](a, b); }
    };
  };

  SB.U = U;
})(window.SB = window.SB || {});
