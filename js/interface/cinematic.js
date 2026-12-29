/* ==========================================================================
   SKYBREAK: AIR COMBAT — interface/cinematic.js
   Canvas-2D opening / ending cinematics with subtitles and skip.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;

  var Cin = {
    active: false, shots: null, idx: 0, t: 0, total: 0,
    canvas: null, ctx: null, w: 0, h: 0,
    stars: [], onDone: null, lineIdx: 0, curLine: null, lineT: 0,
    logoEl: null, subEl: null, whoEl: null, textEl: null, rootEl: null
  };

  Cin.init = function () {
    Cin.rootEl = document.getElementById('intro');
    Cin.canvas = document.getElementById('introCanvas');
    Cin.ctx = Cin.canvas.getContext('2d');
    Cin.logoEl = document.getElementById('introLogo');
    Cin.subEl = document.getElementById('introSub');
    Cin.whoEl = document.getElementById('introWho');
    Cin.textEl = document.getElementById('introText');
    var skip = document.getElementById('introSkip');
    if (skip) skip.addEventListener('click', function () { Cin.skip(); });
    Cin.resize();
    window.addEventListener('resize', Cin.resize);
    // starfield
    for (var i = 0; i < 260; i++) Cin.stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.3, s: Math.random() * 0.4 + 0.1 });
  };

  Cin.resize = function () {
    if (!Cin.canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    Cin.w = window.innerWidth; Cin.h = window.innerHeight;
    Cin.canvas.width = Math.floor(Cin.w * dpr);
    Cin.canvas.height = Math.floor(Cin.h * dpr);
    Cin.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  Cin.play = function (shots, onDone) {
    Cin.shots = shots; Cin.idx = 0; Cin.t = 0; Cin.active = true;
    Cin.onDone = onDone; Cin.lineIdx = 0; Cin.curLine = null;
    Cin.total = shots.reduce(function (a, s) { return a + s.duration; }, 0);
    Cin.rootEl.classList.remove('hidden');
    Cin.rootEl.classList.add('active');
    Cin.subEl.classList.remove('show');
    Cin.logoEl.classList.remove('show');
    Cin.resize();
  };

  Cin.skip = function () {
    if (!Cin.active) return;
    Cin.active = false;
    Cin.rootEl.classList.remove('active');
    Cin.rootEl.classList.add('hidden');
    var cb = Cin.onDone; Cin.onDone = null;
    if (cb) cb();
  };

  Cin.update = function (dt) {
    if (!Cin.active) return;
    Cin.t += dt;
    var shot = Cin.shots[Cin.idx];
    if (!shot) { Cin.skip(); return; }

    // subtitles
    var lines = shot.lines || [];
    while (Cin.lineIdx < lines.length && Cin.t >= lines[Cin.lineIdx].t) {
      Cin.curLine = lines[Cin.lineIdx++];
      Cin.lineT = 0;
      Cin.whoEl.textContent = Cin.curLine.who;
      Cin.textEl.textContent = Cin.curLine.text;
      Cin.subEl.classList.add('show');
      SB.Audio.sfx('radio');
    }
    if (Cin.curLine) {
      Cin.lineT += dt;
      if (Cin.lineT > 4.4) { Cin.curLine = null; Cin.subEl.classList.remove('show'); }
    }

    // logo visibility
    if (shot.type === 'logo') Cin.logoEl.classList.add('show'); else Cin.logoEl.classList.remove('show');

    Cin.draw(shot, Cin.t);

    if (Cin.t >= shot.duration) {
      Cin.idx++; Cin.t = 0; Cin.lineIdx = 0; Cin.curLine = null;
      Cin.subEl.classList.remove('show');
      if (Cin.idx >= Cin.shots.length) Cin.skip();
    }
  };

  /* ---------------- drawing ---------------- */
  function stars(ctx, w, h, t, alpha) {
    for (var i = 0; i < Cin.stars.length; i++) {
      var s = Cin.stars[i];
      var tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.fillStyle = 'rgba(255,255,255,' + (alpha * tw) + ')';
      ctx.fillRect(s.x * w, s.y * h, s.r, s.r);
    }
  }

  Cin.draw = function (shot, t) {
    var ctx = Cin.ctx, w = Cin.w, h = Cin.h;
    ctx.clearRect(0, 0, w, h);
    var p = U.clamp(t / shot.duration, 0, 1);

    switch (shot.type) {
      case 'logo': {
        var g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
        g.addColorStop(0, '#0a2233'); g.addColorStop(1, '#01060c');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        stars(ctx, w, h, t, 0.5 * p);
        // sweeping scan line
        var sx = (p * 1.4 % 1) * w;
        var lg = ctx.createLinearGradient(sx - 120, 0, sx + 120, 0);
        lg.addColorStop(0, 'rgba(79,216,255,0)'); lg.addColorStop(0.5, 'rgba(79,216,255,0.25)'); lg.addColorStop(1, 'rgba(79,216,255,0)');
        ctx.fillStyle = lg; ctx.fillRect(sx - 120, 0, 240, h);
        break;
      }
      case 'planet': {
        ctx.fillStyle = '#01040a'; ctx.fillRect(0, 0, w, h);
        stars(ctx, w, h, t, 1);
        var cx = w * 0.5, cy = h * 1.35, R = h * 0.95;
        // atmosphere glow
        var ag = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.14);
        ag.addColorStop(0, 'rgba(90,190,255,0.55)');
        ag.addColorStop(1, 'rgba(90,190,255,0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(cx, cy, R * 1.16, 0, Math.PI * 2); ctx.fill();
        // planet body
        var pg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy - R * 0.2);
        pg.addColorStop(0, '#1b4c72'); pg.addColorStop(0.45, '#12344f'); pg.addColorStop(1, '#04101c');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
        // clouds swirl
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
        for (var i = 0; i < 7; i++) {
          var ox = cx + Math.sin(t * 0.2 + i) * R * 0.6;
          var oy = cy - R * 0.75 + i * R * 0.1;
          ctx.fillStyle = 'rgba(210,235,255,' + (0.05 + 0.03 * i) + ')';
          ctx.beginPath(); ctx.ellipse(ox, oy, R * (0.5 + i * 0.06), R * 0.035, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // rim light
        ctx.strokeStyle = 'rgba(150,225,255,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        break;
      }
      case 'conflict': {
        var cg = ctx.createLinearGradient(0, 0, 0, h);
        cg.addColorStop(0, '#0a1220'); cg.addColorStop(0.55, '#3a2226'); cg.addColorStop(1, '#120a0c');
        ctx.fillStyle = cg; ctx.fillRect(0, 0, w, h);
        // red horizon glow
        var hg = ctx.createRadialGradient(w * 0.5, h * 0.72, 10, w * 0.5, h * 0.72, w * 0.6);
        hg.addColorStop(0, 'rgba(255,90,50,0.35)'); hg.addColorStop(1, 'rgba(255,90,50,0)');
        ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);
        // drifting smoke clouds
        for (var s2 = 0; s2 < 12; s2++) {
          var sx2 = ((s2 * 0.13 + t * 0.02) % 1.2 - 0.1) * w;
          var sy2 = h * (0.35 + (s2 % 4) * 0.09);
          ctx.fillStyle = 'rgba(30,34,42,0.5)';
          ctx.beginPath(); ctx.ellipse(sx2, sy2, w * 0.16, h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
        }
        // explosions
        var ex = ((t * 0.35) % 1) * w;
        var er = 20 + ((t * 0.35) % 1) * 120;
        var eg = ctx.createRadialGradient(ex, h * 0.7, 0, ex, h * 0.7, er);
        eg.addColorStop(0, 'rgba(255,220,150,0.9)'); eg.addColorStop(0.4, 'rgba(255,120,50,0.5)'); eg.addColorStop(1, 'rgba(255,60,20,0)');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, h * 0.7, er, 0, Math.PI * 2); ctx.fill();
        // drone silhouettes
        for (var d = 0; d < 5; d++) {
          var dx = ((d * 0.22 + t * 0.06) % 1.2 - 0.1) * w;
          var dy = h * (0.25 + d * 0.06);
          ctx.fillStyle = 'rgba(8,10,14,0.9)';
          ctx.beginPath(); ctx.moveTo(dx - 22, dy); ctx.lineTo(dx, dy - 6); ctx.lineTo(dx + 22, dy); ctx.lineTo(dx, dy + 5); ctx.closePath(); ctx.fill();
        }
        break;
      }
      case 'airbase': {
        var bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0d1c2e'); bg.addColorStop(0.5, '#2d4a63'); bg.addColorStop(0.62, '#b7763c'); bg.addColorStop(1, '#0a0f14');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        var hz = h * 0.62;
        // mountains
        ctx.fillStyle = '#0d1a26';
        ctx.beginPath(); ctx.moveTo(0, hz);
        for (var mx = 0; mx <= w; mx += 40) ctx.lineTo(mx, hz - 40 - Math.sin(mx * 0.01) * 40 - Math.sin(mx * 0.03) * 18);
        ctx.lineTo(w, hz); ctx.closePath(); ctx.fill();
        // ground
        ctx.fillStyle = '#070c11'; ctx.fillRect(0, hz, w, h - hz);
        // runway perspective
        var rw = w * 0.5, rx = w * 0.5;
        ctx.fillStyle = '#12181f';
        ctx.beginPath(); ctx.moveTo(rx - 12, hz); ctx.lineTo(rx + 12, hz); ctx.lineTo(rx + rw * 0.5, h); ctx.lineTo(rx - rw * 0.5, h); ctx.closePath(); ctx.fill();
        // runway lights
        for (var li = 0; li < 14; li++) {
          var f = ((li / 14 + t * 0.15) % 1);
          var ly = hz + (h - hz) * f * f;
          var lx = rx + (f - 0.5) * 0.8 * w * 0.5;
          ctx.fillStyle = 'rgba(255,190,90,' + (0.35 + 0.65 * f) + ')';
          ctx.beginPath(); ctx.arc(lx, ly, 1.5 + f * 4, 0, Math.PI * 2); ctx.fill();
        }
        // tower silhouette
        ctx.fillStyle = '#060a0f';
        ctx.fillRect(w * 0.78, hz - 120, 26, 120);
        ctx.fillRect(w * 0.78 - 14, hz - 140, 54, 22);
        // hangar silhouettes
        ctx.fillRect(w * 0.12, hz - 46, 120, 46);
        ctx.fillRect(w * 0.26, hz - 36, 96, 36);
        // beacon blink
        if (Math.sin(t * 4) > 0.3) {
          ctx.fillStyle = 'rgba(255,80,80,0.95)';
          ctx.beginPath(); ctx.arc(w * 0.78 + 13, hz - 148, 4, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'jets': {
        var jg = ctx.createLinearGradient(0, 0, 0, h);
        jg.addColorStop(0, '#08182a'); jg.addColorStop(0.6, '#3d6d8f'); jg.addColorStop(1, '#d9b483');
        ctx.fillStyle = jg; ctx.fillRect(0, 0, w, h);
        // clouds
        for (var c2 = 0; c2 < 6; c2++) {
          var cx2 = ((c2 * 0.2 + t * 0.03) % 1.2 - 0.1) * w;
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          ctx.beginPath(); ctx.ellipse(cx2, h * (0.3 + c2 * 0.08), w * 0.18, h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
        }
        // jets
        for (var j = 0; j < 3; j++) {
          var jx = w * (0.1 + j * 0.16) + t * 70 * (1 + j * 0.1);
          var jy = h * (0.42 + j * 0.12) - t * 12;
          ctx.save();
          ctx.translate(jx, jy);
          ctx.rotate(-0.25);
          ctx.fillStyle = '#0b1016';
          ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(10, -6); ctx.lineTo(-14, -6); ctx.lineTo(-30, -18); ctx.lineTo(-38, -18); ctx.lineTo(-30, -4); ctx.lineTo(-34, 0); ctx.lineTo(-30, 4); ctx.lineTo(-38, 18); ctx.lineTo(-30, 18); ctx.lineTo(-14, 6); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill();
          // afterburner
          var fl = 22 + Math.sin(t * 40 + j) * 8;
          var fg = ctx.createLinearGradient(-34, 0, -34 - fl, 0);
          fg.addColorStop(0, 'rgba(255,230,170,0.95)'); fg.addColorStop(1, 'rgba(255,120,40,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.moveTo(-34, -3); ctx.lineTo(-34 - fl, 0); ctx.lineTo(-34, 3); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        break;
      }
      case 'briefing': {
        ctx.fillStyle = '#05090e'; ctx.fillRect(0, 0, w, h);
        // map screen
        var bx = w * 0.12, by = h * 0.16, bw = w * 0.52, bh = h * 0.62;
        ctx.fillStyle = '#0a1e2c'; ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = 'rgba(79,216,255,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
        // grid
        ctx.strokeStyle = 'rgba(79,216,255,0.15)'; ctx.lineWidth = 1;
        for (var gx = bx; gx < bx + bw; gx += 36) { ctx.beginPath(); ctx.moveTo(gx, by); ctx.lineTo(gx, by + bh); ctx.stroke(); }
        for (var gy = by; gy < by + bh; gy += 36) { ctx.beginPath(); ctx.moveTo(bx, gy); ctx.lineTo(bx + bw, gy); ctx.stroke(); }
        // route
        ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.15, by + bh * 0.75);
        ctx.lineTo(bx + bw * 0.42, by + bh * 0.4);
        ctx.lineTo(bx + bw * 0.7, by + bh * 0.55);
        ctx.lineTo(bx + bw * 0.85, by + bh * 0.25);
        ctx.stroke();
        var ping = (t * 0.7) % 1;
        ctx.fillStyle = 'rgba(255,80,80,' + (1 - ping) + ')';
        ctx.beginPath(); ctx.arc(bx + bw * 0.85, by + bh * 0.25, 6 + ping * 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff5a5a';
        ctx.beginPath(); ctx.arc(bx + bw * 0.85, by + bh * 0.25, 5, 0, Math.PI * 2); ctx.fill();
        // commander silhouette
        var px = w * 0.78, py = h * 0.52;
        ctx.fillStyle = '#0b131b';
        ctx.beginPath(); ctx.ellipse(px, py + 110, 90, 130, 0, 0, Math.PI * 2); ctx.fill();   // shoulders
        ctx.beginPath(); ctx.arc(px, py - 10, 48, 0, Math.PI * 2); ctx.fill();                 // head
        ctx.fillStyle = '#14212c';
        ctx.beginPath(); ctx.arc(px, py - 24, 52, Math.PI, Math.PI * 2); ctx.fill();          // cap
        ctx.fillStyle = '#4fd8ff';
        ctx.fillRect(px - 22, py - 20, 44, 3);
        break;
      }
      case 'pilot': {
        ctx.fillStyle = '#03080f'; ctx.fillRect(0, 0, w, h);
        // HUD lines
        ctx.strokeStyle = 'rgba(79,216,255,0.55)'; ctx.lineWidth = 1.5;
        var cx3 = w * 0.5, cy3 = h * 0.45;
        ctx.beginPath(); ctx.arc(cx3, cy3, 70, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx3 - 120, cy3); ctx.lineTo(cx3 - 40, cy3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx3 + 40, cy3); ctx.lineTo(cx3 + 120, cy3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx3, cy3 - 120); ctx.lineTo(cx3, cy3 - 40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx3, cy3 + 40); ctx.lineTo(cx3, cy3 + 120); ctx.stroke();
        // pitch ladder
        for (var l2 = -3; l2 <= 3; l2++) {
          if (!l2) continue;
          var ly2 = cy3 + l2 * 34 + Math.sin(t * 1.5) * 6;
          ctx.beginPath(); ctx.moveTo(cx3 - 60, ly2); ctx.lineTo(cx3 - 20, ly2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx3 + 20, ly2); ctx.lineTo(cx3 + 60, ly2); ctx.stroke();
        }
        // speed readout
        ctx.fillStyle = 'rgba(79,216,255,0.85)';
        ctx.font = '600 14px ui-monospace, monospace';
        ctx.fillText('SPD ' + Math.round(720 + t * 30), w * 0.1, h * 0.5);
        ctx.fillText('ALT 09' + Math.round(400 + t * 12), w * 0.82, h * 0.5);
        ctx.fillText('SKYBREAK ONE', w * 0.1, h * 0.42);
        // cockpit frame
        ctx.fillStyle = '#02050a';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.16, 0); ctx.lineTo(w * 0.06, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.84, 0); ctx.lineTo(w * 0.94, h); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        break;
      }
      case 'launch': {
        var lg2 = ctx.createLinearGradient(0, 0, 0, h);
        lg2.addColorStop(0, '#04101c'); lg2.addColorStop(0.6, '#1c3f5c'); lg2.addColorStop(1, '#0a1016');
        ctx.fillStyle = lg2; ctx.fillRect(0, 0, w, h);
        // runway streaks
        for (var st = 0; st < 24; st++) {
          var f2 = ((st / 24 + t * 0.9) % 1);
          var sy3 = h * 0.62 + (h * 0.38) * f2 * f2;
          ctx.strokeStyle = 'rgba(255,190,90,' + (0.25 + f2 * 0.6) + ')';
          ctx.lineWidth = 1 + f2 * 3;
          ctx.beginPath(); ctx.moveTo(w * 0.5 - f2 * w * 0.55, sy3); ctx.lineTo(w * 0.5 - f2 * w * 0.55 - 40 * f2, sy3); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(w * 0.5 + f2 * w * 0.55, sy3); ctx.lineTo(w * 0.5 + f2 * w * 0.55 + 40 * f2, sy3); ctx.stroke();
        }
        // jet climbing away
        var jy2 = h * 0.55 - p * h * 0.4;
        var jx2 = w * 0.5;
        ctx.save(); ctx.translate(jx2, jy2); ctx.scale(1 - p * 0.45, 1 - p * 0.45);
        ctx.fillStyle = '#0c1218';
        ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(9, -6); ctx.lineTo(38, 8); ctx.lineTo(10, 8); ctx.lineTo(12, 20); ctx.lineTo(4, 20); ctx.lineTo(0, 12); ctx.lineTo(-4, 20); ctx.lineTo(-12, 20); ctx.lineTo(-10, 8); ctx.lineTo(-38, 8); ctx.lineTo(-9, -6); ctx.closePath(); ctx.fill();
        var fg2 = ctx.createLinearGradient(0, 10, 0, 10 + 60 + Math.sin(t * 40) * 12);
        fg2.addColorStop(0, 'rgba(255,235,180,0.95)'); fg2.addColorStop(1, 'rgba(255,110,30,0)');
        ctx.fillStyle = fg2;
        ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(0, 60 + Math.sin(t * 40) * 12); ctx.lineTo(9, 12); ctx.closePath(); ctx.fill();
        ctx.restore();
        break;
      }
    }
    // letterbox bars are CSS (.intro-bars); add a subtle fade-in
    if (p < 0.08) {
      ctx.fillStyle = 'rgba(0,0,0,' + (1 - p / 0.08) + ')';
      ctx.fillRect(0, 0, w, h);
    }
  };

  SB.Cinematic = Cin;
})(window.SB = window.SB || {});
