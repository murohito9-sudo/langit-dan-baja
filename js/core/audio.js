/* ==========================================================================
   SKYBREAK: AIR COMBAT — core/audio.js
   Fully synthesised audio (Web Audio API). No external audio files.
   ========================================================================== */
(function (SB) {
  'use strict';
  var A = {
    ctx: null, ready: false,
    master: null, musicBus: null, sfxBus: null, voiceBus: null,
    noiseBuf: null,
    settings: { master: 0.8, music: 0.55, sfx: 0.8, voice: 0.8, mute: false },
    track: null, trackName: null, stepIndex: 0, nextStepTime: 0, stepDur: 0.15,
    engineNodes: null, boostNodes: null, windNodes: null, engineOn: false
  };

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return true; }
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    try { A.ctx = new C(); } catch (e) { return false; }
    var ctx = A.ctx;
    A.master = ctx.createGain();
    A.musicBus = ctx.createGain();
    A.sfxBus = ctx.createGain();
    A.voiceBus = ctx.createGain();
    A.musicBus.connect(A.master);
    A.sfxBus.connect(A.master);
    A.voiceBus.connect(A.master);
    A.master.connect(ctx.destination);

    // 2 second white-noise buffer shared by all noise-based sounds
    var len = Math.floor(ctx.sampleRate * 2);
    A.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = A.noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    A.buildEngine();
    A.ready = true;
    A.applySettings(A.settings);
    return true;
  };

  A.applySettings = function (s) {
    A.settings = Object.assign(A.settings, s || {});
    if (!A.ready) return;
    var t = A.ctx.currentTime;
    A.master.gain.setTargetAtTime(A.settings.mute ? 0 : A.settings.master, t, 0.05);
    A.musicBus.gain.setTargetAtTime(A.settings.music, t, 0.05);
    A.sfxBus.gain.setTargetAtTime(A.settings.sfx, t, 0.05);
    A.voiceBus.gain.setTargetAtTime(A.settings.voice, t, 0.05);
  };

  /* ---------------- engine / boost / wind loops ---------------- */
  A.buildEngine = function () {
    var ctx = A.ctx;
    var eg = ctx.createGain(); eg.gain.value = 0;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 1.2;
    var o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 70;
    var o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 104; o2.detune.value = 8;
    var g2 = ctx.createGain(); g2.gain.value = 0.35;
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(eg); eg.connect(A.sfxBus);
    o1.start(); o2.start();
    A.engineNodes = { osc1: o1, osc2: o2, lp: lp, gain: eg };

    // afterburner: filtered noise
    var bg = ctx.createGain(); bg.gain.value = 0;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = 0.7;
    var bn = ctx.createBufferSource(); bn.buffer = A.noiseBuf; bn.loop = true;
    bn.connect(bp); bp.connect(bg); bg.connect(A.sfxBus); bn.start();
    A.boostNodes = { gain: bg, filter: bp };

    // wind rush
    var wg = ctx.createGain(); wg.gain.value = 0;
    var wlp = ctx.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 900;
    var wn = ctx.createBufferSource(); wn.buffer = A.noiseBuf; wn.loop = true;
    wn.connect(wlp); wlp.connect(wg); wg.connect(A.sfxBus); wn.start();
    A.windNodes = { gain: wg, filter: wlp };
  };

  /* speed01: 0..1 throttle, boost01: 0..1 afterburner */
  A.setEngine = function (speed01, boost01) {
    if (!A.ready) return;
    var t = A.ctx.currentTime;
    var e = A.engineNodes;
    e.osc1.frequency.setTargetAtTime(58 + speed01 * 90, t, 0.12);
    e.osc2.frequency.setTargetAtTime(88 + speed01 * 130, t, 0.12);
    e.lp.frequency.setTargetAtTime(320 + speed01 * 700 + boost01 * 500, t, 0.12);
    e.gain.gain.setTargetAtTime(0.055 + speed01 * 0.05 + boost01 * 0.05, t, 0.15);
    A.boostNodes.gain.gain.setTargetAtTime(boost01 * 0.22, t, 0.12);
    A.boostNodes.filter.frequency.setTargetAtTime(420 + boost01 * 900, t, 0.15);
    A.windNodes.gain.gain.setTargetAtTime(0.015 + speed01 * 0.06, t, 0.2);
    A.windNodes.filter.frequency.setTargetAtTime(500 + speed01 * 1400, t, 0.2);
  };

  A.stopEngine = function () {
    if (!A.ready) return;
    var t = A.ctx.currentTime;
    A.engineNodes.gain.gain.setTargetAtTime(0, t, 0.1);
    A.boostNodes.gain.gain.setTargetAtTime(0, t, 0.1);
    A.windNodes.gain.gain.setTargetAtTime(0, t, 0.1);
  };

  /* ---------------- one-shot sound effects ---------------- */
  function tone(freq, dur, type, vol, bus, sweepTo, delay) {
    if (!A.ready) return;
    var ctx = A.ctx, t0 = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (sweepTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus || A.sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, type, freq, bus, sweepTo, delay) {
    if (!A.ready) return;
    var ctx = A.ctx, t0 = ctx.currentTime + (delay || 0);
    var s = ctx.createBufferSource(); s.buffer = A.noiseBuf;
    s.loop = true;
    var f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 1200, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, sweepTo), t0 + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(bus || A.sfxBus);
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.03);
  }

  A.sfx = function (name) {
    if (!A.ready) return;
    switch (name) {
      case 'ui': tone(660, 0.06, 'square', 0.05); break;
      case 'uiHover': tone(880, 0.03, 'sine', 0.025); break;
      case 'uiBack': tone(420, 0.08, 'square', 0.05); break;
      case 'shot': noise(0.07, 0.12, 'highpass', 1800, null, 900); tone(240, 0.06, 'square', 0.05, null, 90); break;
      case 'enemyShot': tone(180, 0.09, 'sawtooth', 0.035, null, 90); break;
      case 'hit': noise(0.06, 0.1, 'bandpass', 2200); break;
      case 'shieldHit': tone(520, 0.09, 'sine', 0.05, null, 300); break;
      case 'explosion': noise(0.7, 0.34, 'lowpass', 1600, null, 90); tone(90, 0.5, 'sine', 0.2, null, 32); break;
      case 'bigExplosion': noise(1.4, 0.5, 'lowpass', 1400, null, 50); tone(64, 1.2, 'sine', 0.32, null, 22); break;
      case 'warning': tone(880, 0.14, 'square', 0.06); tone(880, 0.14, 'square', 0.06, null, null, 0.22); break;
      case 'missionStart': tone(330, 0.5, 'triangle', 0.08); tone(440, 0.5, 'triangle', 0.08, null, null, 0.14); tone(660, 0.8, 'triangle', 0.09, null, null, 0.28); break;
      case 'missionComplete': tone(523, 0.3, 'triangle', 0.1); tone(659, 0.3, 'triangle', 0.1, null, null, 0.18); tone(784, 0.5, 'triangle', 0.11, null, null, 0.36); tone(1046, 0.9, 'triangle', 0.12, null, null, 0.54); break;
      case 'bossIntro': tone(55, 1.8, 'sawtooth', 0.16, null, 40); noise(1.6, 0.2, 'lowpass', 400, null, 60); tone(82, 1.8, 'square', 0.08, null, 55, 0.1); break;
      case 'radio': tone(1200, 0.05, 'sine', 0.045, A.voiceBus); tone(1500, 0.05, 'sine', 0.04, A.voiceBus, null, 0.07); break;
      case 'special': tone(220, 0.5, 'sawtooth', 0.12, null, 900); noise(0.5, 0.18, 'bandpass', 1400, null, 300); break;
      case 'missile': noise(0.4, 0.12, 'bandpass', 900, null, 2400); break;
      case 'unlock': tone(660, 0.16, 'triangle', 0.09); tone(880, 0.3, 'triangle', 0.09, null, null, 0.12); break;
      case 'levelUp': tone(523, 0.2, 'triangle', 0.1); tone(784, 0.2, 'triangle', 0.1, null, null, 0.12); tone(1046, 0.5, 'triangle', 0.11, null, null, 0.24); break;
      case 'thunder': noise(1.6, 0.3, 'lowpass', 500, null, 60); tone(48, 1.4, 'sine', 0.16, null, 28); break;
      case 'alarm': tone(1000, 0.09, 'square', 0.05); break;
      case 'gate': tone(880, 0.1, 'sine', 0.07); tone(1320, 0.2, 'sine', 0.07, null, null, 0.08); break;
    }
  };

  /* ---------------- procedural music ---------------- */
  var NOTE = { A: 57, C: 60, D: 62, E: 64, F: 65, G: 67, B: 71 };

  var TRACKS = {
    menu: {
      bpm: 78, root: 45, pad: [[0, 7, 12, 15], [-4, 3, 7, 12], [-7, 0, 7, 12], [-2, 5, 12, 17]],
      arp: [0, 7, 12, 7, 15, 12, 7, 12], bass: [1, 0, 0, 0], drum: null, padVol: 0.055, arpVol: 0.03, bassVol: 0.05
    },
    hangar: {
      bpm: 68, root: 41, pad: [[0, 7, 12, 19], [3, 10, 15, 19], [-2, 5, 12, 17], [0, 7, 14, 19]],
      arp: [12, 7, 0, 7], bass: [1, 0, 0, 0], drum: null, padVol: 0.05, arpVol: 0.022, bassVol: 0.04
    },
    mission: {
      bpm: 112, root: 45, pad: [[0, 7, 12, 15], [-2, 5, 10, 14], [-4, 3, 7, 12], [-5, 2, 7, 12]],
      arp: [0, 7, 12, 15, 12, 7, 12, 15], bass: [1, 0, 1, 0], drum: 'mission', padVol: 0.035, arpVol: 0.03, bassVol: 0.075
    },
    boss: {
      bpm: 136, root: 41, pad: [[0, 6, 12, 15], [-1, 5, 11, 14], [-3, 3, 9, 12], [-5, 2, 8, 11]],
      arp: [0, 6, 12, 18, 12, 6, 18, 12], bass: [1, 1, 1, 1], drum: 'boss', padVol: 0.045, arpVol: 0.035, bassVol: 0.085
    },
    victory: {
      bpm: 104, root: 48, pad: [[0, 4, 7, 12], [-3, 4, 9, 12], [-5, 2, 7, 11], [0, 4, 7, 12]],
      arp: [0, 4, 7, 12, 7, 4, 7, 12], bass: [1, 0, 0, 0], drum: null, padVol: 0.05, arpVol: 0.04, bassVol: 0.05
    },
    defeat: {
      bpm: 62, root: 40, pad: [[0, 3, 7, 10], [-4, 3, 7, 12], [-5, 2, 7, 11], [-7, 0, 7, 12]],
      arp: [0, 3, 7, 3], bass: [1, 0, 0, 0], drum: null, padVol: 0.055, arpVol: 0.02, bassVol: 0.05
    }
  };

  A.playMusic = function (name) {
    if (!A.ready || !TRACKS[name]) { A.trackName = name; return; }
    if (A.trackName === name && A.track) return;
    A.trackName = name;
    A.track = TRACKS[name];
    A.stepIndex = 0;
    A.stepDur = 60 / A.track.bpm / 4;
    A.nextStepTime = A.ctx.currentTime + 0.08;
  };
  A.stopMusic = function () { A.track = null; A.trackName = null; };

  function scheduleStep(tr, step, t) {
    var ctx = A.ctx;
    var bar = Math.floor(step / 16) % tr.pad.length;
    var s16 = step % 16;

    if (s16 === 0) {
      var chord = tr.pad[bar];
      for (var i = 0; i < chord.length; i++) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = i === 0 ? 'triangle' : 'sine';
        o.frequency.value = midi(tr.root + 12 + chord[i]);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(tr.padVol, t + 0.5);
        g.gain.setValueAtTime(tr.padVol, t + A.stepDur * 14);
        g.gain.linearRampToValueAtTime(0.0001, t + A.stepDur * 16 + 1.2);
        o.connect(g); g.connect(A.musicBus);
        o.start(t); o.stop(t + A.stepDur * 16 + 1.4);
      }
    }

    // arpeggio
    var arp = tr.arp;
    var aStep = arp[(step) % arp.length];
    if (aStep !== undefined && (tr.drum !== null || s16 % 2 === 0)) {
      var ao = ctx.createOscillator(), ag = ctx.createGain();
      ao.type = 'triangle';
      ao.frequency.value = midi(tr.root + 24 + aStep + tr.pad[bar][0]);
      ag.gain.setValueAtTime(0.0001, t);
      ag.gain.exponentialRampToValueAtTime(tr.arpVol, t + 0.012);
      ag.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      ao.connect(ag); ag.connect(A.musicBus);
      ao.start(t); ao.stop(t + 0.25);
    }

    // bass pulse
    if (tr.bass[s16 % tr.bass.length]) {
      var bo = ctx.createOscillator(), bg = ctx.createGain(), bf = ctx.createBiquadFilter();
      bo.type = 'sawtooth';
      bo.frequency.value = midi(tr.root - 12 + tr.pad[bar][0]);
      bf.type = 'lowpass'; bf.frequency.value = 320;
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.exponentialRampToValueAtTime(tr.bassVol, t + 0.01);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      bo.connect(bf); bf.connect(bg); bg.connect(A.musicBus);
      bo.start(t); bo.stop(t + 0.26);
    }

    // percussion
    if (tr.drum) {
      if (s16 === 0 || s16 === 8 || (tr.drum === 'boss' && (s16 === 6 || s16 === 14))) {
        var ko = ctx.createOscillator(), kg = ctx.createGain();
        ko.type = 'sine'; ko.frequency.setValueAtTime(120, t); ko.frequency.exponentialRampToValueAtTime(42, t + 0.16);
        kg.gain.setValueAtTime(0.16, t); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        ko.connect(kg); kg.connect(A.musicBus); ko.start(t); ko.stop(t + 0.22);
      }
      if (s16 % 2 === 0) {
        var hs = ctx.createBufferSource(); hs.buffer = A.noiseBuf;
        var hf = ctx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 6000;
        var hg = ctx.createGain(); hg.gain.setValueAtTime(0.03, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        hs.connect(hf); hf.connect(hg); hg.connect(A.musicBus); hs.start(t, Math.random()); hs.stop(t + 0.06);
      }
      if (s16 === 4 || s16 === 12) {
        var sn = ctx.createBufferSource(); sn.buffer = A.noiseBuf;
        var sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1800;
        var sg = ctx.createGain(); sg.gain.setValueAtTime(0.075, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        sn.connect(sf); sf.connect(sg); sg.connect(A.musicBus); sn.start(t, Math.random()); sn.stop(t + 0.15);
      }
    }
  }

  A.update = function () {
    if (!A.ready || !A.track) return;
    var ctx = A.ctx;
    var guard = 0;
    while (A.nextStepTime < ctx.currentTime + 0.3 && guard++ < 8) {
      scheduleStep(A.track, A.stepIndex, A.nextStepTime);
      A.stepIndex++;
      A.nextStepTime += A.stepDur;
    }
    if (A.nextStepTime < ctx.currentTime) A.nextStepTime = ctx.currentTime + 0.05;
  };

  SB.Audio = A;
})(window.SB = window.SB || {});
