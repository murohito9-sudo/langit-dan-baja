/* ==========================================================================
   SKYBREAK: AIR COMBAT — core/storage.js
   Versioned localStorage save with validation, migration and corruption recovery.
   ========================================================================== */
(function (SB) {
  'use strict';

  var KEY = 'skybreak_save';
  var VERSION = 1;

  var S = { KEY: KEY, VERSION: VERSION };

  S.defaultSettings = function () {
    return {
      master: 0.8, music: 0.55, sfx: 0.8, voice: 0.8, mute: false,
      graphics: 'HIGH', subtitles: true, motionBlur: true, screenShake: true,
      sensitivity: 1.0, invertY: false,
      touchSize: 'normal', touchSide: 'left', touchLayout: 'standard',
      showFps: false
    };
  };

  S.defaultProfile = function () {
    return {
      version: VERSION,
      pilotName: 'ROOK',
      xp: 0, level: 1, credits: 0,
      missions: {},
      unlockedAircraft: ['falcon'],
      selectedAircraft: 'falcon',
      skins: { falcon: 'default' },
      upgrades: {},
      achievements: {},
      stats: { missionsCompleted: 0, totalScore: 0, kills: 0, bossKills: 0, specialsUsed: 0, flightTime: 0, deaths: 0 },
      settings: S.defaultSettings(),
      story: { introSeen: false, endingSeen: false },
      createdAt: Date.now(), updatedAt: Date.now()
    };
  };

  function clampNum(v, lo, hi, dflt) {
    var n = typeof v === 'number' && isFinite(v) ? v : dflt;
    return Math.max(lo, Math.min(hi, n));
  }

  /* Coerce an arbitrary loaded object into a valid profile. */
  S.validate = function (raw) {
    var d = S.defaultProfile();
    if (!raw || typeof raw !== 'object') return d;
    var p = d;

    if (typeof raw.pilotName === 'string' && raw.pilotName.trim()) p.pilotName = raw.pilotName.trim().slice(0, 14).toUpperCase();
    p.xp = clampNum(raw.xp, 0, 1e9, 0);
    p.credits = clampNum(raw.credits, 0, 1e9, 0);
    p.level = clampNum(raw.level, 1, 999, 1);

    if (raw.missions && typeof raw.missions === 'object') {
      Object.keys(raw.missions).forEach(function (id) {
        if (!SB.DATA.MISSIONS_BY_ID[id]) return;
        var m = raw.missions[id];
        if (!m || typeof m !== 'object') return;
        p.missions[id] = {
          completed: true,
          bestScore: clampNum(m.bestScore, 0, 1e9, 0),
          bestRating: ['S', 'A', 'B', 'C'].indexOf(m.bestRating) >= 0 ? m.bestRating : 'C',
          bestTime: clampNum(m.bestTime, 0, 99999, 0),
          plays: clampNum(m.plays, 1, 99999, 1)
        };
      });
    }

    if (Array.isArray(raw.unlockedAircraft)) {
      p.unlockedAircraft = ['falcon'];
      raw.unlockedAircraft.forEach(function (id) {
        if (SB.DATA.AIRCRAFT_BY_ID[id] && p.unlockedAircraft.indexOf(id) < 0) p.unlockedAircraft.push(id);
      });
    }
    if (typeof raw.selectedAircraft === 'string' && p.unlockedAircraft.indexOf(raw.selectedAircraft) >= 0) {
      p.selectedAircraft = raw.selectedAircraft;
    }

    if (raw.skins && typeof raw.skins === 'object') {
      Object.keys(raw.skins).forEach(function (id) {
        if (SB.DATA.AIRCRAFT_BY_ID[id] && SB.DATA.SKINS[raw.skins[id]]) p.skins[id] = raw.skins[id];
      });
    }

    if (raw.upgrades && typeof raw.upgrades === 'object') {
      Object.keys(raw.upgrades).forEach(function (id) {
        if (!SB.DATA.AIRCRAFT_BY_ID[id]) return;
        var src = raw.upgrades[id] || {}, dst = {};
        SB.DATA.UPGRADES.forEach(function (u) { dst[u.id] = clampNum(src[u.id], 0, SB.DATA.MAX_UPGRADE, 0); });
        p.upgrades[id] = dst;
      });
    }

    if (raw.achievements && typeof raw.achievements === 'object') {
      Object.keys(raw.achievements).forEach(function (id) { p.achievements[id] = raw.achievements[id] || Date.now(); });
    }

    if (raw.stats && typeof raw.stats === 'object') {
      Object.keys(p.stats).forEach(function (k) { p.stats[k] = clampNum(raw.stats[k], 0, 1e9, 0); });
    }

    if (raw.settings && typeof raw.settings === 'object') {
      var s = raw.settings, ds = p.settings;
      ds.master = clampNum(s.master, 0, 1, ds.master);
      ds.music = clampNum(s.music, 0, 1, ds.music);
      ds.sfx = clampNum(s.sfx, 0, 1, ds.sfx);
      ds.voice = clampNum(s.voice, 0, 1, ds.voice);
      ds.mute = !!s.mute;
      ds.graphics = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'].indexOf(s.graphics) >= 0 ? s.graphics : ds.graphics;
      ds.subtitles = s.subtitles !== false;
      ds.motionBlur = s.motionBlur !== false;
      ds.screenShake = s.screenShake !== false;
      ds.sensitivity = clampNum(s.sensitivity, 0.4, 2.0, 1.0);
      ds.invertY = !!s.invertY;
      ds.touchSize = ['compact', 'normal', 'large'].indexOf(s.touchSize) >= 0 ? s.touchSize : 'normal';
      ds.touchSide = s.touchSide === 'right' ? 'right' : 'left';
      ds.touchLayout = s.touchLayout === 'minimal' ? 'minimal' : 'standard';
      ds.showFps = !!s.showFps;
    }

    if (raw.story && typeof raw.story === 'object') {
      p.story.introSeen = !!raw.story.introSeen;
      p.story.endingSeen = !!raw.story.endingSeen;
    }

    return p;
  };

  S.migrate = function (raw) {
    if (!raw || typeof raw !== 'object') return S.defaultProfile();
    var v = raw.version || 0;
    // Version 0 (pre-release single-file build): rename fields if present.
    if (v < 1) {
      if (raw.credits === undefined && typeof raw.money === 'number') raw.credits = raw.money;
      raw.version = 1;
    }
    return S.validate(raw);
  };

  S.load = function () {
    try {
      var txt = window.localStorage.getItem(KEY);
      if (!txt) return S.defaultProfile();
      var raw = JSON.parse(txt);
      var p = S.migrate(raw);
      return p;
    } catch (e) {
      try {
        var bad = window.localStorage.getItem(KEY);
        if (bad) window.localStorage.setItem(KEY + '_corrupt', bad);
      } catch (e2) { /* ignore */ }
      return S.defaultProfile();
    }
  };

  var saveTimer = null, pendingProfile = null;
  S.saveNow = function (profile) {
    try {
      profile.updatedAt = Date.now();
      profile.version = VERSION;
      window.localStorage.setItem(KEY, JSON.stringify(profile));
      return true;
    } catch (e) { return false; }
  };
  S.save = function (profile) {
    pendingProfile = profile;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      var pending = pendingProfile;
      pendingProfile = null;
      if (pending) S.saveNow(pending);
    }, 250);
  };

  S.flush = function () {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (!pendingProfile) return true;
    var pending = pendingProfile;
    pendingProfile = null;
    return S.saveNow(pending);
  };

  window.addEventListener('pagehide', S.flush);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') S.flush();
  });

  S.reset = function () {
    try { window.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  };

  S.hasSave = function () {
    try { return !!window.localStorage.getItem(KEY); } catch (e) { return false; }
  };

  SB.Storage = S;
})(window.SB = window.SB || {});
