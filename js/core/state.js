/* ==========================================================================
   SKYBREAK: AIR COMBAT — core/state.js
   Pilot profile, XP/level, credits, unlocks, upgrades, achievements.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;

  var St = { profile: null, bus: U.Events() };

  St.load = function () {
    St.profile = SB.Storage.load();
    return St.profile;
  };
  St.commit = function () { SB.Storage.save(St.profile); St.bus.emit('change'); };

  /* ---------- level curve: total XP needed for a level ---------- */
  St.xpForLevel = function (level) { var n = level - 1; return 300 * n + 60 * n * n; };
  St.levelFromXp = function (xp) {
    var l = 1;
    while (l < 99 && xp >= St.xpForLevel(l + 1)) l++;
    return l;
  };
  St.levelProgress = function () {
    var p = St.profile;
    var cur = St.xpForLevel(p.level), next = St.xpForLevel(p.level + 1);
    return { cur: cur, next: next, frac: next > cur ? U.clamp((p.xp - cur) / (next - cur), 0, 1) : 1 };
  };

  St.addXP = function (n) {
    var p = St.profile;
    var before = p.level;
    p.xp += Math.max(0, Math.round(n));
    p.level = St.levelFromXp(p.xp);
    return p.level - before; // levels gained
  };
  St.addCredits = function (n) { St.profile.credits += Math.max(0, Math.round(n)); };

  /* ---------- aircraft ---------- */
  St.isUnlocked = function (id) { return St.profile.unlockedAircraft.indexOf(id) >= 0; };
  St.unlockAircraft = function (id) {
    if (!SB.DATA.AIRCRAFT_BY_ID[id]) return false;
    if (St.isUnlocked(id)) return false;
    St.profile.unlockedAircraft.push(id);
    return true;
  };
  St.upgradesFor = function (id) {
    if (!St.profile.upgrades[id]) {
      var o = {};
      SB.DATA.UPGRADES.forEach(function (u) { o[u.id] = 0; });
      St.profile.upgrades[id] = o;
    }
    return St.profile.upgrades[id];
  };
  St.upgradeCost = function (aircraftId, upgId) {
    var u = SB.DATA.UPGRADES.filter(function (x) { return x.id === upgId; })[0];
    var lvl = St.upgradesFor(aircraftId)[upgId] || 0;
    if (!u || lvl >= SB.DATA.MAX_UPGRADE) return null;
    return u.cost[lvl];
  };
  St.buyUpgrade = function (aircraftId, upgId) {
    var cost = St.upgradeCost(aircraftId, upgId);
    if (cost === null) return false;
    if (St.profile.credits < cost) return false;
    St.profile.credits -= cost;
    St.upgradesFor(aircraftId)[upgId]++;
    St.commit();
    return true;
  };

  /* Final stats: base + upgrade levels. */
  St.aircraftStats = function (id) {
    var a = SB.DATA.AIRCRAFT_BY_ID[id];
    var base = a.stats, out = { speed: base.speed, acceleration: base.acceleration, handling: base.handling, durability: base.durability, energy: base.energy, armor: base.armor };
    var up = St.upgradesFor(id);
    SB.DATA.UPGRADES.forEach(function (u) {
      var lvl = up[u.id] || 0;
      for (var k in u.stat) out[k] += u.stat[k] * lvl;
    });
    for (var k2 in out) out[k2] = U.clamp(out[k2], 0, 140);
    return out;
  };

  /* Derived flight values used by Player */
  St.derived = function (id) {
    var s = St.aircraftStats(id);
    var up = St.upgradesFor(id);
    var spLvl = up.special || 0;
    var a = SB.DATA.AIRCRAFT_BY_ID[id];
    return {
      maxSpeed: 88 + s.speed * 0.62,
      accel: 0.9 + s.acceleration / 60,
      yawRate: 0.55 + s.handling * 0.0085,
      pitchRate: 0.48 + s.handling * 0.0075,
      maxHp: 60 + s.durability * 0.85,
      armor: s.armor / 100,               // fraction of damage absorbed
      maxEnergy: 60 + s.energy * 0.55,
      energyRegen: 5 + s.energy * 0.055,
      specialCost: a.special.cost,
      specialCooldown: a.special.cooldown * (1 - 0.06 * spLvl),
      specialId: a.special.id
    };
  };

  /* ---------- skins ---------- */
  St.skinUnlocked = function (skinId) {
    var s = SB.DATA.SKINS[skinId];
    return !!s && St.profile.level >= s.unlockLevel;
  };
  St.skinFor = function (aircraftId) { return St.profile.skins[aircraftId] || 'default'; };
  St.setSkin = function (aircraftId, skinId) {
    if (!St.skinUnlocked(skinId)) return false;
    St.profile.skins[aircraftId] = skinId;
    St.commit();
    return true;
  };

  /* ---------- missions ---------- */
  St.missionUnlocked = function (id) {
    var def = SB.DATA.MISSIONS_BY_ID[id];
    if (!def) return false;
    if (def.num === 1) return true;
    var prev = SB.DATA.MISSIONS[def.num - 2];
    return !!(prev && St.profile.missions[prev.id] && St.profile.missions[prev.id].completed);
  };
  St.missionDone = function (id) { return !!(St.profile.missions[id] && St.profile.missions[id].completed); };
  St.nextMissionId = function () {
    for (var i = 0; i < SB.DATA.MISSIONS.length; i++) {
      if (!St.missionDone(SB.DATA.MISSIONS[i].id)) return SB.DATA.MISSIONS[i].id;
    }
    return 'm10';
  };

  St.ratingFor = function (score, par) {
    var r = score / Math.max(1, par);
    if (r >= 0.9) return 'S';
    if (r >= 0.7) return 'A';
    if (r >= 0.5) return 'B';
    return 'C';
  };

  /* Evaluate achievements; returns list of newly unlocked ids. */
  St.checkAchievements = function () {
    var p = St.profile, got = [];
    SB.DATA.ACHIEVEMENTS.forEach(function (a) {
      if (p.achievements[a.id]) return;
      var ok = false;
      try { ok = !!a.check(p); } catch (e) { ok = false; }
      if (ok) { p.achievements[a.id] = Date.now(); got.push(a); }
    });
    return got;
  };

  /*
    Complete a mission. `result` = {score, par, time, kills, secondaryDone, noDamage}
    Returns a reward summary. Rewards are never granted twice: first clear pays full,
    replays pay a reduced share, unlocks happen only once.
  */
  St.completeMission = function (missionId, result) {
    var def = SB.DATA.MISSIONS_BY_ID[missionId];
    var p = St.profile;
    var prev = p.missions[missionId];
    var first = !prev;
    var rating = St.ratingFor(result.score, result.par);

    var xp = def.reward.xp;
    var credits = def.reward.credits;
    if (result.secondaryDone && def.secondary) { xp += def.secondary.xp; credits += def.secondary.credits; }
    if (!first) { xp = Math.round(xp * 0.3); credits = Math.round(credits * 0.4); }

    var rec = prev || { completed: true, bestScore: 0, bestRating: 'C', bestTime: 99999, plays: 0 };
    rec.completed = true;
    rec.plays++;
    rec.bestScore = Math.max(rec.bestScore, Math.round(result.score));
    rec.bestTime = Math.min(rec.bestTime, result.time);
    if (St.ratingFor(rec.bestScore, def.par) === rating) rec.bestRating = rating;
    else if (!first && rating === 'S') rec.bestRating = 'S';
    else if (!first && rec.bestRating !== 'S' && rating > rec.bestRating) rec.bestRating = rating;
    p.missions[missionId] = rec;

    var summary = { first: first, xp: xp, credits: credits, rating: rating, levelUps: 0, unlockedAircraft: [], unlockedMission: null, achievements: [] };

    summary.levelUps = St.addXP(xp);
    St.addCredits(credits);

    p.stats.missionsCompleted++;
    p.stats.totalScore += Math.round(result.score);
    p.stats.kills += result.kills || 0;

    if (first && def.reward.unlockAircraft) {
      if (St.unlockAircraft(def.reward.unlockAircraft)) summary.unlockedAircraft.push(def.reward.unlockAircraft);
    }
    if (first && def.unlockNext && St.missionUnlocked(def.unlockNext)) summary.unlockedMission = def.unlockNext;

    summary.achievements = St.checkAchievements();
    St.commit();
    return summary;
  };

  St.failMission = function () {
    St.profile.stats.deaths++;
    St.commit();
  };

  /* ---------- settings ---------- */
  St.settings = function () { return St.profile.settings; };
  St.setSetting = function (k, v) {
    St.profile.settings[k] = v;
    St.commit();
    if (k === 'master' || k === 'music' || k === 'sfx' || k === 'voice' || k === 'mute') SB.Audio.applySettings(St.profile.settings);
  };

  /* Reset everything back to a fresh profile (with a new pilot name kept). */
  St.resetProgress = function (keepName) {
    var name = keepName ? St.profile.pilotName : 'ROOK';
    var settings = St.profile.settings;
    SB.Storage.reset();
    St.profile = SB.Storage.defaultProfile();
    St.profile.pilotName = name;
    St.profile.settings = settings;
    St.commit();
    St.bus.emit('reset');
  };

  SB.State = St;
})(window.SB = window.SB || {});
