/* ==========================================================================
   SKYBREAK: AIR COMBAT — core/input.js
   Keyboard + virtual touch controls. Produces one unified control state.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;

  var I = {
    keys: {},
    state: { x: 0, y: 0, boost: false, fire: false, special: false, brake: false },
    enabled: false,
    touch: { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0, radius: 60 },
    btn: { fire: false, boost: false, brake: false, special: false },
    specialEdge: false,
    pauseEdge: false,
    onPauseKey: null
  };

  I.init = function () {
    window.addEventListener('keydown', function (e) {
      if (e.repeat) { if (isGameKey(e.code)) e.preventDefault(); return; }
      I.keys[e.code] = true;
      if (e.code === 'Escape' || e.code === 'KeyP') I.pauseEdge = true;
      if (e.code === 'KeyQ' || e.code === 'KeyE') I.specialEdge = true;
      if (isGameKey(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { I.keys[e.code] = false; });
    window.addEventListener('blur', function () { I.keys = {}; I.btn = { fire: false, boost: false, brake: false, special: false }; I.touch.active = false; });

    I.bindTouch();
  };

  function isGameKey(code) {
    return ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyX', 'ShiftLeft', 'ShiftRight'].indexOf(code) >= 0;
  }

  I.bindTouch = function () {
    var stick = document.getElementById('stick');
    var knob = document.getElementById('stickKnob');
    if (!stick) return;

    function setStick(e) {
      var r = stick.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = e.clientX - cx, dy = e.clientY - cy;
      var rad = r.width * 0.42;
      var len = Math.hypot(dx, dy);
      if (len > rad) { dx = dx / len * rad; dy = dy / len * rad; }
      I.touch.dx = dx / rad; I.touch.dy = dy / rad;
      knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    }
    stick.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      I.touch.active = true; I.touch.id = e.pointerId;
      try { stick.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      setStick(e);
    });
    stick.addEventListener('pointermove', function (e) { if (I.touch.active && e.pointerId === I.touch.id) setStick(e); });
    function endStick(e) {
      if (e.pointerId !== I.touch.id) return;
      I.touch.active = false; I.touch.dx = 0; I.touch.dy = 0;
      knob.style.transform = 'translate(0,0)';
    }
    stick.addEventListener('pointerup', endStick);
    stick.addEventListener('pointercancel', endStick);

    function holdBtn(id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        I.btn[key] = true; el.classList.add('on');
        if (key === 'special') I.specialEdge = true;
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      });
      function up(e) { I.btn[key] = false; el.classList.remove('on'); }
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    }
    holdBtn('tFire', 'fire');
    holdBtn('tBoost', 'boost');
    holdBtn('tBrake', 'brake');
    holdBtn('tSpecial', 'special');

    var pauseBtn = document.getElementById('tPause');
    if (pauseBtn) pauseBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); I.pauseEdge = true; });
  };

  /* Call once per frame before gameplay logic. */
  I.poll = function () {
    var k = I.keys;
    var s = I.state;
    var sens = SB.State.settings().sensitivity;
    var invert = SB.State.settings().invertY;

    if (!I.enabled) { s.x = 0; s.y = 0; s.boost = s.fire = s.special = s.brake = false; return s; }

    var kx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    var ky = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);

    var tx = I.touch.active ? I.touch.dx : 0;
    var ty = I.touch.active ? -I.touch.dy : 0;

    s.x = U.clamp(kx + tx, -1, 1) * sens;
    s.y = U.clamp(ky + ty, -1, 1) * sens;
    if (invert) s.y = -s.y;

    s.boost = !!(k.ShiftLeft || k.ShiftRight || I.btn.boost);
    s.fire = !!(k.Space || I.btn.fire);
    s.brake = !!(k.KeyX || k.ControlLeft || I.btn.brake);
    return s;
  };

  I.consumeSpecial = function () { var v = I.specialEdge || I.btn.special; I.specialEdge = false; I.btn.special = false; return v; };
  I.consumePause = function () { var v = I.pauseEdge; I.pauseEdge = false; return v; };
  I.clearEdges = function () { I.specialEdge = false; I.pauseEdge = false; };

  I.setEnabled = function (v) { I.enabled = !!v; if (!v) { I.keys = {}; I.btn = { fire: false, boost: false, brake: false, special: false }; I.touch.active = false; } };

  SB.Input = I;
})(window.SB = window.SB || {});
