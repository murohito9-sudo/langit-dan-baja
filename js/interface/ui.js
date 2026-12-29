/* ==========================================================================
   SKYBREAK: AIR COMBAT — interface/ui.js
   Screen manager, menus, mission select, hangar panel, profile, achievements,
   settings, briefing, HUD, radar, pause / victory / defeat overlays.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;
  var $ = function (id) { return document.getElementById(id); };

  var UI = {
    current: 'menu',
    actions: {},
    hangar: { selected: 'falcon', view: 'orbit', compare: null },
    missionSel: null,
    boss: null,
    subtitleTimer: null,
    warnTimer: null,
    toastTimer: null,
    radarCtx: null,
    lastHud: 0,
    fps: 0, fpsT: 0, fpsCount: 0
  };

  var SCREENS = ['menu', 'missions', 'hangar', 'profile', 'achievements', 'settings', 'briefing', 'exit', 'pause', 'victory', 'defeat'];

  /* ---------------- screen management ---------------- */
  UI.show = function (name) {
    SCREENS.forEach(function (s) {
      var el = $('screen-' + s);
      if (el) el.classList.toggle('active', s === name);
    });
    var intro = $('intro');
    if (intro) { intro.classList.remove('active'); intro.classList.add('hidden'); }
    UI.current = name;
    if (name === 'menu') UI.refreshMenu();
    if (name === 'missions') UI.buildMissionSelect();
    if (name === 'hangar') UI.buildHangar();
    if (name === 'profile') UI.buildProfile();
    if (name === 'achievements') UI.buildAchievements();
    if (name === 'settings') UI.buildSettings();
  };

  UI.hideAll = function () {
    SCREENS.forEach(function (s) { var el = $('screen-' + s); if (el) el.classList.remove('active'); });
    UI.current = null;
  };

  UI.showHUD = function (v) {
    $('hud').classList.toggle('hidden', !v);
    var touch = $('touch');
    if (touch) {
      var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
      touch.classList.toggle('hidden', !(v && isTouch));
    }
  };

  UI.toast = function (msg) {
    var t = $('toast');
    t.innerHTML = msg;
    t.classList.add('show');
    clearTimeout(UI.toastTimer);
    UI.toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  };

  /* ---------------- main menu ---------------- */
  UI.refreshMenu = function () {
    var p = SB.State.profile;
    var done = Object.keys(p.missions).length;
    $('menuStatus').innerHTML = 'PILOT <b>' + p.pilotName + '</b> · LEVEL <b>' + p.level + '</b> · CREDITS <b>' + U.fmt(p.credits) + '</b> · CAMPAIGN <b>' + done + '/10</b>';
    var cont = document.querySelector('#mainMenu [data-act="continue"]');
    if (cont) cont.disabled = done === 0 && !p.story.introSeen;
  };

  /* ---------------- mission select ---------------- */
  UI.buildMissionSelect = function () {
    var list = $('missionList');
    list.innerHTML = '';
    SB.DATA.MISSIONS.forEach(function (m) {
      var unlocked = SB.State.missionUnlocked(m.id);
      var rec = SB.State.profile.missions[m.id];
      var btn = document.createElement('button');
      btn.className = 'mission-card' + (unlocked ? '' : ' locked') + (UI.missionSel === m.id ? ' selected' : '');
      btn.innerHTML = '<span class="num">' + (m.num < 10 ? '0' : '') + m.num + '</span>' +
        '<span><span class="m-name">' + m.name + '</span><span class="m-sub">' + SB.DATA.ENVIRONMENTS[m.env].name + ' · ' + m.code + '</span></span>' +
        '<span class="m-right">' + (unlocked ? (rec ? rec.bestRating + '<small>' + U.fmt(rec.bestScore) + '</small>' : 'OPEN') : 'LOCKED') + '</span>';
      btn.addEventListener('click', function () {
        UI.missionSel = m.id;
        UI.buildMissionSelect();
      });
      list.appendChild(btn);
    });
    UI.buildMissionDetail();
    $('missionSelectInfo').textContent = 'COMPLETED ' + Object.keys(SB.State.profile.missions).length + '/10';
  };

  UI.buildMissionDetail = function () {
    var d = $('missionDetail');
    var id = UI.missionSel || SB.State.nextMissionId();
    var m = SB.DATA.MISSIONS_BY_ID[id];
    if (!m) return;
    var unlocked = SB.State.missionUnlocked(id);
    var rec = SB.State.profile.missions[id];
    var env = SB.DATA.ENVIRONMENTS[m.env];
    var html = '<span class="md-code">' + m.code + ' · MISSION ' + m.num + '</span>' +
      '<h3>' + m.name + '</h3>' +
      '<div class="md-env">' + env.sector + '</div>' +
      '<p>' + m.brief + '</p>' +
      '<h4>OBJECTIVES</h4><ul>' + m.objectives.map(function (o) { return '<li>' + o.label + '</li>'; }).join('') + '</ul>' +
      '<h4>SECONDARY</h4><p>' + (m.secondary ? m.secondary.label + ' (+' + m.secondary.xp + ' XP, +' + m.secondary.credits + ' CR)' : '—') + '</p>' +
      '<h4>REWARD</h4><p>' + m.reward.xp + ' XP · ' + m.reward.credits + ' CR' + (m.reward.unlockAircraft ? ' · UNLOCKS ' + SB.DATA.AIRCRAFT_BY_ID[m.reward.unlockAircraft].name : '') + '</p>' +
      (rec ? '<h4>BEST</h4><p>' + rec.bestRating + ' · ' + U.fmt(rec.bestScore) + ' pts · ' + U.timeStr(rec.bestTime) + ' · ' + rec.plays + ' flight(s)</p>' : '') +
      '<div class="md-actions">' +
      (unlocked ? '<button class="btn primary" id="mdLaunch">BRIEFING ▶</button>' : '<button class="btn" disabled>LOCKED — COMPLETE PREVIOUS MISSION</button>') +
      '</div>';
    d.innerHTML = html;
    var lb = $('mdLaunch');
    if (lb) lb.addEventListener('click', function () { UI.actions.briefing(id); });
  };

  /* ---------------- briefing ---------------- */
  UI.showBriefing = function (id) {
    var m = SB.DATA.MISSIONS_BY_ID[id];
    if (!m) return;
    var env = SB.DATA.ENVIRONMENTS[m.env];
    $('briefCode').textContent = m.code;
    $('briefName').textContent = m.name;
    $('briefEnv').textContent = env.sector + ' · ' + env.name;
    $('briefText').textContent = m.brief + ' ' + m.intel;
    $('briefObjectives').innerHTML = m.objectives.map(function (o) { return '<li>' + o.label + '</li>'; }).join('');
    $('briefSecondary').textContent = m.secondary ? m.secondary.label + ' — ' + m.secondary.xp + ' XP, ' + m.secondary.credits + ' CR' : 'None';
    var types = {};
    m.objectives.forEach(function (o) { (o.types || []).forEach(function (t) { types[t] = (types[t] || 0) + 1; }); });
    var enemies = Object.keys(types).map(function (t) { return SB.DATA.ENEMIES[t] ? SB.DATA.ENEMIES[t].name : t.toUpperCase(); });
    $('briefEnemies').textContent = enemies.length ? enemies.join(', ') : 'No hostile air cover reported.';
    var ac = SB.DATA.AIRCRAFT_BY_ID[SB.State.profile.selectedAircraft];
    $('briefAircraft').textContent = ac.code + ' ' + ac.name + ' — ' + ac.special.name + ' (' + ac.special.desc + ')';
    $('briefReward').textContent = m.reward.xp + ' XP · ' + m.reward.credits + ' CR' + (m.reward.unlockAircraft ? ' · Unlocks ' + SB.DATA.AIRCRAFT_BY_ID[m.reward.unlockAircraft].name : '');
    $('briefLaunch').onclick = function () { UI.actions.launch(id); };
    $('briefBack').onclick = function () { UI.actions.back(); };
    UI.show('briefing');
  };

  /* ---------------- hangar ---------------- */
  UI.buildHangar = function () {
    var list = $('hangarList');
    list.innerHTML = '';
    var p = SB.State.profile;
    if (!SB.State.isUnlocked(UI.hangar.selected)) UI.hangar.selected = p.selectedAircraft;
    SB.DATA.AIRCRAFT.forEach(function (a) {
      var un = SB.State.isUnlocked(a.id);
      var el = document.createElement('button');
      el.className = 'hangar-item' + (UI.hangar.selected === a.id ? ' selected' : '') + (un ? '' : ' locked');
      el.innerHTML = '<span class="code">' + a.code.replace('SKY-', '') + '</span>' +
        '<span><span class="nm">' + a.name + '</span><span class="cls">' + a.cls + '</span></span>' +
        '<span class="state">' + (un ? (p.selectedAircraft === a.id ? 'ACTIVE' : 'READY') : 'LOCKED') + '</span>';
      el.addEventListener('click', function () {
        UI.hangar.selected = a.id;
        UI.buildHangar();
      });
      list.appendChild(el);
    });
    $('hangarInfo').textContent = 'CREDITS ' + U.fmt(p.credits) + ' · LEVEL ' + p.level;
    UI.buildHangarPanel();
    UI.syncHangarModel();
    UI.setHangarView(UI.hangar.view);
  };

  UI.syncHangarModel = function () {
    var id = UI.hangar.selected;
    if (UI.hangar.compare && UI.hangar.compare !== id) {
      SB.Hangar.show(id, SB.State.skinFor(id), UI.hangar.compare, SB.State.skinFor(UI.hangar.compare));
    } else {
      UI.hangar.compare = null;
      SB.Hangar.show(id, SB.State.skinFor(id), null, null);
    }
  };

  UI.setHangarView = function (view) {
    UI.hangar.view = view;
    var wrap = $('hangarViews');
    Array.prototype.forEach.call(wrap.querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-view') === view || (view === 'compare' && b.getAttribute('data-view') === 'compare'));
    });
    SB.Hangar.setView(view);
  };

  UI.buildHangarPanel = function () {
    var id = UI.hangar.selected;
    var a = SB.DATA.AIRCRAFT_BY_ID[id];
    var unlocked = SB.State.isUnlocked(id);
    var stats = SB.State.aircraftStats(id);
    var p = SB.State.profile;
    var panel = $('hangarPanel');

    function bar(label, val, extra) {
      return '<div class="stat-line' + (extra ? ' up' : '') + '"><label>' + label + '</label>' +
        '<div class="stat-track"><i style="width:' + Math.min(100, val / 1.2) + '%"></i></div><b>' + Math.round(val) + '</b></div>';
    }

    var html = '<div class="hp-title"><b>' + a.code + ' ' + a.name + '</b><span>' + a.cls + '</span></div>' +
      '<p class="hp-desc">' + a.desc + '</p>' +
      bar('SPEED', stats.speed) + bar('ACCEL', stats.acceleration) + bar('HANDLING', stats.handling) +
      bar('DURABILITY', stats.durability) + bar('ENERGY', stats.energy) + bar('ARMOR', stats.armor) +
      '<div class="hp-special"><b>' + a.special.name + '</b><p>' + a.special.desc + ' · Cost ' + a.special.cost + ' energy · ' + a.special.cooldown + 's cooldown</p></div>';

    // skins
    html += '<div class="hp-section"><h4>SKIN</h4><div class="hp-skins">';
    Object.keys(SB.DATA.SKINS).forEach(function (sid) {
      var s = SB.DATA.SKINS[sid];
      var on = SB.State.skinFor(id) === sid;
      var locked = !SB.State.skinUnlocked(sid);
      html += '<button data-skin="' + sid + '" class="' + (on ? 'on ' : '') + (locked ? 'locked' : '') + '" title="' + s.name + (locked ? ' — unlocks at level ' + s.unlockLevel : '') + '" style="background:linear-gradient(135deg,#' + hex(s.body) + ',#' + hex(s.wing) + ')"></button>';
    });
    html += '</div>';

    // upgrades
    html += '<div class="hp-section"><h4>UPGRADES</h4>';
    SB.DATA.UPGRADES.forEach(function (u) {
      var lvl = SB.State.upgradesFor(id)[u.id] || 0;
      var cost = SB.State.upgradeCost(id, u.id);
      var maxed = lvl >= SB.DATA.MAX_UPGRADE;
      html += '<div class="upg-row' + (maxed ? ' max' : '') + '">' +
        '<div class="u-name">' + u.name + ' <small>LV ' + lvl + '/' + SB.DATA.MAX_UPGRADE + ' · ' + u.desc + '</small></div>' +
        (maxed ? '<button disabled>MAX</button>' :
          '<button data-upg="' + u.id + '"' + ((!unlocked || p.credits < cost) ? ' disabled' : '') + '>' + U.fmt(cost) + ' CR</button>') +
        '</div>';
    });
    html += '</div>';

    // compare
    html += '<div class="hp-section"><h4>COMPARE WITH</h4><div class="hp-skins" id="compareBtns">';
    SB.DATA.AIRCRAFT.forEach(function (o) {
      if (o.id === id) return;
      var un = SB.State.isUnlocked(o.id);
      html += '<button data-compare="' + o.id + '" class="' + (UI.hangar.compare === o.id ? 'on ' : '') + (un ? '' : 'locked') + '" style="width:auto;height:30px;border-radius:4px;padding:0 9px;font:700 10px var(--mono);color:var(--txt);background:rgba(79,216,255,.1)">' + o.name + '</button>';
    });
    html += '</div>';
    if (UI.hangar.compare) html += UI.compareTable(id, UI.hangar.compare);
    html += '</div>';

    // actions
    html += '<div class="hp-actions">';
    if (!unlocked) {
      html += '<button class="btn" disabled>LOCKED — ' + unlockText(a) + '</button>';
    } else if (p.selectedAircraft === id) {
      html += '<button class="btn" disabled>SELECTED</button>';
    } else {
      html += '<button class="btn primary" id="hpSelect">SELECT AIRCRAFT</button>';
    }
    html += '</div>';

    panel.innerHTML = html;
    $('hangarName').innerHTML = '<b>' + a.code + ' ' + a.name + '</b><span>' + a.cls + '</span>';

    // events
    Array.prototype.forEach.call(panel.querySelectorAll('[data-skin]'), function (b) {
      b.addEventListener('click', function () {
        var sid = b.getAttribute('data-skin');
        if (!SB.State.skinUnlocked(sid)) { UI.toast('Skin locked — reach level ' + SB.DATA.SKINS[sid].unlockLevel); return; }
        if (!unlocked) { UI.toast('Unlock the aircraft first'); return; }
        SB.State.setSkin(id, sid);
        SB.Audio.sfx('ui');
        UI.syncHangarModel();
        UI.buildHangarPanel();
      });
    });
    Array.prototype.forEach.call(panel.querySelectorAll('[data-upg]'), function (b) {
      b.addEventListener('click', function () {
        var uid = b.getAttribute('data-upg');
        if (SB.State.buyUpgrade(id, uid)) {
          SB.Audio.sfx('unlock');
          UI.toast('Upgrade installed');
          UI.buildHangarPanel();
          $('hangarInfo').textContent = 'CREDITS ' + U.fmt(SB.State.profile.credits) + ' · LEVEL ' + SB.State.profile.level;
        } else {
          UI.toast('Not enough credits');
        }
      });
    });
    Array.prototype.forEach.call(panel.querySelectorAll('[data-compare]'), function (b) {
      b.addEventListener('click', function () {
        var cid = b.getAttribute('data-compare');
        UI.hangar.compare = (UI.hangar.compare === cid) ? null : cid;
        UI.buildHangarPanel();
        UI.syncHangarModel();
        if (UI.hangar.compare) UI.setHangarView('orbit');
      });
    });
    var sel = $('hpSelect');
    if (sel) sel.addEventListener('click', function () {
      SB.State.profile.selectedAircraft = id;
      SB.State.commit();
      SB.Audio.sfx('unlock');
      UI.toast('<b>' + a.name + '</b> selected for the next mission');
      UI.buildHangar();
    });
  };

  function hex(n) { return ('000000' + n.toString(16)).slice(-6); }

  function unlockText(a) {
    if (a.unlock.type === 'default') return 'DEFAULT';
    var m = SB.DATA.MISSIONS_BY_ID[a.unlock.mission];
    return 'COMPLETE ' + (m ? m.code + ' ' + m.name : '');
  }

  UI.compareTable = function (idA, idB) {
    var A = SB.State.aircraftStats(idA), B = SB.State.aircraftStats(idB);
    var rows = [['SPEED', 'speed'], ['ACCEL', 'acceleration'], ['HANDLING', 'handling'], ['DURABILITY', 'durability'], ['ENERGY', 'energy'], ['ARMOR', 'armor']];
    var a = SB.DATA.AIRCRAFT_BY_ID[idA], b = SB.DATA.AIRCRAFT_BY_ID[idB];
    var html = '<table class="compare-table"><tr><th>STAT</th><th>' + a.name + '</th><th>' + b.name + '</th></tr>';
    rows.forEach(function (r) {
      var av = A[r[1]], bv = B[r[1]];
      html += '<tr><td>' + r[0] + '</td><td class="' + (av > bv ? 'win' : av < bv ? 'lose' : '') + '">' + av + '</td><td class="' + (bv > av ? 'win' : bv < av ? 'lose' : '') + '">' + bv + '</td></tr>';
    });
    html += '<tr><td>SPECIAL</td><td>' + a.special.name + '</td><td>' + b.special.name + '</td></tr></table>';
    return html;
  };

  /* ---------------- profile ---------------- */
  UI.buildProfile = function () {
    var p = SB.State.profile;
    var lp = SB.State.levelProgress();
    var done = Object.keys(p.missions).length;
    var achCount = Object.keys(p.achievements).length;
    var html = '';

    html += '<div class="pf-card"><h3>PILOT</h3><div class="pf-hero">' +
      '<div class="pf-avatar">' + p.pilotName.slice(0, 2) + '</div>' +
      '<div><b>' + p.pilotName + '</b><span>SKYBREAK SQUADRON · KESTREL AIRBASE</span></div></div>' +
      '<div class="pf-level"><div style="display:flex;justify-content:space-between;font:600 11px var(--mono);color:var(--txt-dim)"><span>LEVEL ' + p.level + '</span><span>' + U.fmt(p.xp) + ' / ' + U.fmt(lp.next) + ' XP</span></div>' +
      '<div class="lv-track"><i style="width:' + Math.round(lp.frac * 100) + '%"></i></div></div>' +
      '<div class="pf-actions"><input type="text" id="pfName" maxlength="14" value="' + p.pilotName + '" style="background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:3px;padding:7px 9px;color:#fff;font:600 12px var(--mono);width:140px">' +
      '<button class="btn" id="pfRename">SET CALLSIGN</button></div>' +
      '<div class="pf-actions"><button class="btn amber" id="pfReset">RESET PROGRESS</button></div></div>';

    html += '<div class="pf-card"><h3>RECORD</h3><div class="pf-grid">' +
      stat(p.xp, 'TOTAL XP') + stat(U.fmt(p.credits), 'CREDITS') +
      stat(p.stats.missionsCompleted, 'MISSIONS FLOWN') + stat(done + '/10', 'MISSIONS COMPLETED') +
      stat(U.fmt(p.stats.totalScore), 'TOTAL SCORE') + stat(p.stats.kills, 'AIRCRAFT DESTROYED') +
      stat(p.stats.bossKills, 'BOSS KILLS') + stat(achCount + '/' + SB.DATA.ACHIEVEMENTS.length, 'ACHIEVEMENTS') +
      '</div></div>';

    html += '<div class="pf-card"><h3>AIRCRAFT COLLECTION</h3><ul class="pf-list">';
    SB.DATA.AIRCRAFT.forEach(function (a) {
      var un = SB.State.isUnlocked(a.id);
      html += '<li class="' + (un ? '' : 'locked') + '"><b>' + a.code + ' ' + a.name + '</b> — ' + (un ? a.special.name : 'Locked · ' + unlockText(a)) + '</li>';
    });
    html += '</ul></div>';

    html += '<div class="pf-card"><h3>UNLOCKED SKILLS</h3><ul class="pf-list">';
    SB.DATA.AIRCRAFT.forEach(function (a) {
      if (!SB.State.isUnlocked(a.id)) return;
      html += '<li><b>' + a.special.name + '</b> — ' + a.special.desc + '</li>';
    });
    html += '</ul></div>';

    html += '<div class="pf-card"><h3>SKINS</h3><ul class="pf-list">';
    Object.keys(SB.DATA.SKINS).forEach(function (sid) {
      var s = SB.DATA.SKINS[sid];
      html += '<li class="' + (SB.State.skinUnlocked(sid) ? '' : 'locked') + '"><b>' + s.name + '</b> — ' + (SB.State.skinUnlocked(sid) ? 'unlocked' : 'level ' + s.unlockLevel) + '</li>';
    });
    html += '</ul></div>';

    $('profileBody').innerHTML = html;
    $('profileInfo').textContent = 'LEVEL ' + p.level + ' · ' + U.fmt(p.credits) + ' CR';

    $('pfRename').addEventListener('click', function () {
      var v = ($('pfName').value || '').trim().toUpperCase().slice(0, 14);
      if (!v) return;
      SB.State.profile.pilotName = v;
      SB.State.commit();
      SB.Audio.sfx('ui');
      UI.toast('Callsign set to <b>' + v + '</b>');
      UI.buildProfile();
    });
    $('pfReset').addEventListener('click', function () {
      if (window.confirm('Reset ALL campaign progress, credits, upgrades and achievements? This cannot be undone.')) {
        SB.State.resetProgress(true);
        SB.Audio.sfx('uiBack');
        UI.toast('Progress reset');
        UI.buildProfile();
      }
    });
  };

  function stat(v, label) { return '<div class="pf-stat"><b>' + v + '</b><span>' + label + '</span></div>'; }

  /* ---------------- achievements ---------------- */
  UI.buildAchievements = function () {
    var p = SB.State.profile;
    var grid = $('achievementGrid');
    var got = 0;
    grid.innerHTML = '';
    SB.DATA.ACHIEVEMENTS.forEach(function (a) {
      var un = !!p.achievements[a.id];
      if (un) got++;
      var d = document.createElement('div');
      d.className = 'ach' + (un ? ' unlocked' : '');
      d.innerHTML = '<div class="ach-ico">' + a.icon + '</div><div><b>' + a.name + '</b><p>' + a.desc + '</p></div>';
      grid.appendChild(d);
    });
    $('achInfo').textContent = got + ' / ' + SB.DATA.ACHIEVEMENTS.length + ' UNLOCKED';
  };

  /* ---------------- settings ---------------- */
  UI.buildSettings = function () {
    var s = SB.State.settings();
    var html = '';

    html += '<div class="set-card"><h3>AUDIO</h3>' +
      slider('master', 'Master Volume', s.master, 0, 1, 0.05) +
      slider('music', 'Music Volume', s.music, 0, 1, 0.05) +
      slider('sfx', 'SFX Volume', s.sfx, 0, 1, 0.05) +
      slider('voice', 'Voice / Radio Volume', s.voice, 0, 1, 0.05) +
      toggle('mute', 'Mute all audio', s.mute) +
      '</div>';

    html += '<div class="set-card"><h3>GRAPHICS</h3>' +
      '<div class="set-row"><label>Preset grafis bersama<small>LOW · MEDIUM · HIGH · ULTRA · EXTREME · CINEMATIC</small></label>' +
      '<div class="seg" data-seg="graphics">' + ['LOW', 'MEDIUM', 'HIGH', 'ULTRA', 'EXTREME', 'CINEMATIC'].map(function (q) { return '<button data-v="' + q + '" class="' + (s.graphics === q ? 'on' : '') + '">' + q + '</button>'; }).join('') + '</div></div>' +
      toggle('motionBlur', 'Speed lines / motion blur', s.motionBlur) +
      toggle('screenShake', 'Screen shake', s.screenShake) +
      toggle('showFps', 'Show FPS counter', s.showFps) +
      '</div>';

    html += '<div class="set-card"><h3>CONTROLS</h3>' +
      slider('sensitivity', 'Control sensitivity', s.sensitivity, 0.4, 2, 0.05) +
      toggle('invertY', 'Invert vertical control', s.invertY) +
      '<div class="set-row"><label>Keyboard<small>W A S D / arrows · Shift boost · Space fire · Q special · X brake · Esc pause</small></label><span class="val">—</span></div>' +
      '</div>';

    html += '<div class="set-card"><h3>TOUCH CONTROLS</h3>' +
      '<div class="set-row"><label>Button size</label><div class="seg" data-seg="touchSize">' + ['compact', 'normal', 'large'].map(function (v) { return '<button data-v="' + v + '" class="' + (s.touchSize === v ? 'on' : '') + '">' + v.toUpperCase() + '</button>'; }).join('') + '</div></div>' +
      '<div class="set-row"><label>Stick position</label><div class="seg" data-seg="touchSide">' + ['left', 'right'].map(function (v) { return '<button data-v="' + v + '" class="' + (s.touchSide === v ? 'on' : '') + '">' + v.toUpperCase() + '</button>'; }).join('') + '</div></div>' +
      '<div class="set-row"><label>Layout</label><div class="seg" data-seg="touchLayout">' + ['standard', 'minimal'].map(function (v) { return '<button data-v="' + v + '" class="' + (s.touchLayout === v ? 'on' : '') + '">' + v.toUpperCase() + '</button>'; }).join('') + '</div></div>' +
      '</div>';

    html += '<div class="set-card"><h3>GAMEPLAY</h3>' +
      toggle('subtitles', 'Subtitles / radio text', s.subtitles) +
      '<div class="set-row"><label>Campaign progress<small>Resetting wipes XP, credits, unlocks and achievements.</small></label><button class="btn amber" id="setReset">RESET</button></div>' +
      '</div>';

    $('settingsBody').innerHTML = html;
    $('settingsInfo').textContent = 'SAVED AUTOMATICALLY';

    // bind
    Array.prototype.forEach.call($('settingsBody').querySelectorAll('input[type=range]'), function (inp) {
      inp.addEventListener('input', function () {
        var k = inp.getAttribute('data-key');
        var v = parseFloat(inp.value);
        SB.State.setSetting(k, v);
        var out = inp.parentNode.querySelector('.val');
        if (out) out.textContent = (k === 'sensitivity' ? v.toFixed(2) : Math.round(v * 100) + '%');
      });
    });
    Array.prototype.forEach.call($('settingsBody').querySelectorAll('.switch'), function (sw) {
      sw.addEventListener('click', function () {
        var k = sw.getAttribute('data-key');
        var v = !SB.State.settings()[k];
        SB.State.setSetting(k, v);
        sw.classList.toggle('on', v);
        if (k === 'subtitles' && !v) $('subtitle').classList.add('hidden');
        SB.Audio.sfx('ui');
      });
    });
    Array.prototype.forEach.call($('settingsBody').querySelectorAll('.seg'), function (seg) {
      var key = seg.getAttribute('data-seg');
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () {
          var v = b.getAttribute('data-v');
          SB.State.setSetting(key, v);
          Array.prototype.forEach.call(seg.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
          if (key === 'graphics') SB.Engine.setQuality(v);
          if (key.indexOf('touch') === 0) UI.applyTouchSettings();
          SB.Audio.sfx('ui');
        });
      });
    });
    var rst = $('setReset');
    if (rst) rst.addEventListener('click', function () {
      if (window.confirm('Reset ALL progress? This cannot be undone.')) {
        SB.State.resetProgress(true);
        UI.buildSettings();
        UI.toast('Progress reset');
      }
    });
  };

  function slider(key, label, value, min, max, step) {
    var isPct = key !== 'sensitivity';
    return '<div class="set-row"><label>' + label + '</label>' +
      '<span style="display:flex;align-items:center;gap:8px">' +
      '<input type="range" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '">' +
      '<span class="val">' + (isPct ? Math.round(value * 100) + '%' : value.toFixed(2)) + '</span></span></div>';
  }
  function toggle(key, label, on) {
    return '<div class="set-row"><label>' + label + '</label><button class="switch' + (on ? ' on' : '') + '" data-key="' + key + '"></button></div>';
  }

  UI.applyTouchSettings = function () {
    var s = SB.State.settings();
    var t = $('touch');
    if (!t) return;
    t.classList.toggle('compact', s.touchSize === 'compact');
    t.classList.toggle('large', s.touchSize === 'large');
    t.classList.toggle('right', s.touchSide === 'right');
    var btns = t.querySelector('.touch-buttons');
    if (btns) btns.style.display = s.touchLayout === 'minimal' ? 'grid' : 'grid';
    ['tSpecial', 'tBrake'].forEach(function (id) {
      var el = $(id);
      if (el) el.style.display = s.touchLayout === 'minimal' ? 'none' : '';
    });
  };

  /* ---------------- HUD ---------------- */
  UI.radio = function (who, text) {
    if (!SB.State.settings().subtitles) return;
    var box = $('subtitle');
    $('subtitleWho').textContent = (SB.DATA.LORE.characters[who] ? SB.DATA.LORE.characters[who].name + ' · ' + who : who);
    $('subtitleText').textContent = text;
    box.classList.remove('hidden');
    SB.Audio.sfx('radio');
    clearTimeout(UI.subtitleTimer);
    UI.subtitleTimer = setTimeout(function () { box.classList.add('hidden'); }, Math.max(3000, text.length * 55));
  };

  UI.feed = function (text, cls) {
    var box = $('combatFeed');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'feed-item ' + (cls || '');
    el.textContent = text;
    box.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1150);
    while (box.children.length > 5) box.removeChild(box.firstChild);
  };

  UI.warn = function (text) {
    var w = $('warningBanner');
    w.textContent = text;
    w.classList.remove('hidden');
    SB.Audio.sfx('warning');
    clearTimeout(UI.warnTimer);
    UI.warnTimer = setTimeout(function () { w.classList.add('hidden'); }, 2200);
  };

  UI.setBoss = function (boss) {
    UI.boss = boss;
    $('bossBar').classList.toggle('hidden', !boss);
    if (boss) $('bossName').textContent = boss.name;
  };

  var projV = new THREE.Vector3();

  UI.hudFrame = function (dt, mission, player) {
    if (!mission || !player) return;
    var now = performance.now();
    var p = player;

    // bars (every frame)
    var hpFrac = U.clamp(p.hp / p.maxHp, 0, 1);
    var barHp = $('barHp');
    barHp.style.width = (hpFrac * 100) + '%';
    barHp.className = hpFrac < 0.25 ? 'crit' : hpFrac < 0.5 ? 'warn' : '';
    $('barArmor').style.width = Math.round(p.armor * 100) + '%';
    $('barEnergy').style.width = Math.round(U.clamp(p.energy / p.maxEnergy, 0, 1) * 100) + '%';

    // special
    var spec = SB.DATA.AIRCRAFT_BY_ID[p.aircraftId].special;
    $('specialName').textContent = spec.name;
    var ready = p.canSpecial();
    var fill = $('specialFill');
    if (p.specialCd > 0) {
      fill.style.width = Math.round((1 - p.specialCd / p.specialCdMax) * 100) + '%';
      fill.className = '';
      $('specialState').textContent = 'COOLDOWN ' + p.specialCd.toFixed(1) + 's';
    } else if (p.energy < p.derived.specialCost) {
      fill.style.width = Math.round(p.energy / p.derived.specialCost * 100) + '%';
      fill.className = '';
      $('specialState').textContent = 'LOW ENERGY';
    } else {
      fill.style.width = '100%'; fill.className = 'ready';
      $('specialState').textContent = 'READY — PRESS Q';
    }

    // target box
    var t = SB.Combat.target;
    var box = $('targetBox');
    if (t && t.alive) {
      projV.copy(t.pos).project(SB.Engine.camera);
      var sx = (projV.x * 0.5 + 0.5) * window.innerWidth;
      var sy = (-projV.y * 0.5 + 0.5) * window.innerHeight;
      var behind = projV.z > 1;
      box.classList.toggle('hidden', behind);
      if (!behind) {
        box.style.left = sx + 'px';
        box.style.top = sy + 'px';
        var sc = U.clamp(2200 / t.pos.distanceTo(p.pos), 0.5, 1.6);
        box.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(2) + ')';
        $('targetName').textContent = t.name;
        $('targetDist').textContent = Math.round(t.pos.distanceTo(p.pos)) + ' m';
        $('targetHp').style.width = Math.round((t.hp / t.maxHp) * 100) + '%';
      }
    } else {
      box.classList.add('hidden');
    }

    // objective marker
    var mk = $('objMarker');
    var mkPos = null, mkText = '';
    var o = mission.obj;
    if (o) {
      if (o.type === 'reach' && mission.rings[o.ringIndex]) {
        mkPos = mission.rings[o.ringIndex].position;
        mkText = 'GATE ' + (o.ringIndex + 1) + '/' + o.count;
      } else if (o.type === 'defend' && mission.station) {
        mkPos = mission.station.pos; mkText = 'DEFEND';
      } else if (o.type === 'boss' && mission.boss && mission.boss.alive) {
        mkPos = mission.boss.pos; mkText = mission.boss.name;
      }
    }
    if (mkPos) {
      projV.copy(mkPos).project(SB.Engine.camera);
      var behind2 = projV.z > 1;
      var mx = (projV.x * 0.5 + 0.5) * window.innerWidth;
      var my = (-projV.y * 0.5 + 0.5) * window.innerHeight;
      mk.classList.toggle('hidden', behind2);
      if (!behind2) {
        mk.style.left = U.clamp(mx, 30, window.innerWidth - 30) + 'px';
        mk.style.top = U.clamp(my, 60, window.innerHeight - 60) + 'px';
        $('objMarkerText').textContent = mkText + ' · ' + Math.round(mkPos.distanceTo(p.pos)) + ' m';
      }
    } else {
      mk.classList.add('hidden');
    }

    // boss bar
    if (UI.boss) {
      $('bossFill').style.width = Math.round((UI.boss.hp / UI.boss.maxHp) * 100) + '%';
      var phases = UI.boss.def.phases;
      $('bossPhase').textContent = phases[Math.min(UI.boss.phaseIdx, phases.length - 1)].name;
    }

    // text values ~10 Hz
    if (now - UI.lastHud > 100) {
      UI.lastHud = now;
      $('hudAircraft').textContent = SB.DATA.AIRCRAFT_BY_ID[p.aircraftId].code + ' ' + SB.DATA.AIRCRAFT_BY_ID[p.aircraftId].name;
      var st = $('hudStatus');
      st.textContent = hpFrac < 0.25 ? 'CRITICAL' : hpFrac < 0.5 ? 'DAMAGED' : (p.shieldTimer > 0 ? 'SHIELDED' : p.overdriveTimer > 0 ? 'OVERDRIVE' : 'NOMINAL');
      st.className = hpFrac < 0.25 ? 'crit' : hpFrac < 0.5 ? 'warn' : '';
      $('valHp').textContent = Math.ceil(p.hp);
      $('valArmor').textContent = Math.round(p.armor * 100) + '%';
      $('valEnergy').textContent = Math.ceil(p.energy);

      $('hudMissionCode').textContent = mission.def.code;
      $('hudMissionName').textContent = mission.def.name;
      $('hudProgress').style.width = Math.round(mission.progress() * 100) + '%';
      $('hudObjective').textContent = mission.objectiveText();
      $('hudEnemies').textContent = SB.Enemies.countAlive() + (mission.boss ? '+1' : '');
      $('hudScore').textContent = U.fmt(mission.score);
      $('hudTime').textContent = U.timeStr(mission.elapsed);
      $('hudSpeed').textContent = Math.round(p.speed * 4.2);
      $('hudScan').textContent = p.boosting ? 'AFTERBURNER ACTIVE' : p.braking ? 'AIRBRAKE' : 'SYS · OK';
      if (UI.boss) $('bossName').textContent = UI.boss.name;

      UI.drawRadar(mission, p);
    }
  };

  UI.drawRadar = function (mission, player) {
    var cv = $('radar');
    if (!cv) return;
    if (!UI.radarCtx) UI.radarCtx = cv.getContext('2d');
    var ctx = UI.radarCtx;
    var w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, R = w / 2 - 4;
    var range = 2600;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();

    // sweep
    var sweep = (performance.now() / 1000) % 2 / 2 * Math.PI * 2;
    var g = ctx.createConicGradient ? ctx.createConicGradient(sweep, cx, cy) : null;
    if (g) {
      g.addColorStop(0, 'rgba(79,216,255,0.22)');
      g.addColorStop(0.15, 'rgba(79,216,255,0)');
      g.addColorStop(1, 'rgba(79,216,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    }

    // rings
    ctx.strokeStyle = 'rgba(79,216,255,0.22)';
    ctx.lineWidth = 1;
    for (var r = 1; r <= 3; r++) { ctx.beginPath(); ctx.arc(cx, cy, R * r / 3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();

    var cyaw = Math.cos(player.yaw), syaw = Math.sin(player.yaw);
    function blip(pos, color, size) {
      var dx = pos.x - player.pos.x, dz = pos.z - player.pos.z;
      // rotate so the player's heading points up
      var rx = dx * cyaw - dz * syaw;
      var rz = dx * syaw + dz * cyaw;
      var px = cx + (rx / range) * R;
      var py = cy + (rz / range) * R;
      if (Math.hypot(px - cx, py - cy) > R) return;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill();
    }

    for (var i = 0; i < SB.Enemies.list.length; i++) {
      var e = SB.Enemies.list[i];
      if (!e.alive) continue;
      blip(e.pos, e.isBoss ? '#ffb84d' : '#ff5a5a', e.isBoss ? 4.5 : 2.4);
    }
    if (mission.obj && mission.obj.type === 'reach' && mission.rings[mission.obj.ringIndex]) {
      blip(mission.rings[mission.obj.ringIndex].position, '#ffb84d', 3);
    }
    if (mission.station) blip(mission.station.pos, '#4fd8ff', 3.4);

    // player
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6); ctx.lineTo(cx + 4.5, cy + 5); ctx.lineTo(cx, cy + 2.5); ctx.lineTo(cx - 4.5, cy + 5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  /* ---------------- overlays ---------------- */
  UI.showPause = function (info) {
    $('pauseInfo').textContent = info || '';
    UI.show('pause');
  };

  UI.showVictory = function (mission, summary) {
    var r = mission.result;
    $('victoryRating').textContent = summary.rating;
    $('victoryMission').textContent = mission.def.code + ' — ' + mission.def.name;
    $('victoryGrid').innerHTML =
      '<div class="rg"><b>' + U.fmt(r.score) + '</b><span>SCORE</span></div>' +
      '<div class="rg"><b>' + U.timeStr(r.time) + '</b><span>TIME</span></div>' +
      '<div class="rg"><b>' + r.kills + '</b><span>KILLS</span></div>' +
      '<div class="rg"><b>' + summary.xp + '</b><span>XP EARNED</span></div>' +
      '<div class="rg"><b>' + summary.credits + '</b><span>CREDITS</span></div>' +
      '<div class="rg"><b>' + (r.secondaryDone ? 'YES' : 'NO') + '</b><span>SECONDARY</span></div>';
    var rew = '';
    if (r.secondaryDone && mission.def.secondary) rew += '<div><span>Secondary objective — ' + mission.def.secondary.label + '</span><b>+' + mission.def.secondary.xp + ' XP</b></div>';
    if (summary.unlockedAircraft.length) rew += '<div><span>New aircraft unlocked</span><b>' + summary.unlockedAircraft.map(function (id) { return SB.DATA.AIRCRAFT_BY_ID[id].name; }).join(', ') + '</b></div>';
    if (summary.unlockedMission) rew += '<div><span>Next mission unlocked</span><b>' + SB.DATA.MISSIONS_BY_ID[summary.unlockedMission].name + '</b></div>';
    if (summary.levelUps > 0) rew += '<div><span>Pilot level up</span><b>LEVEL ' + SB.State.profile.level + '</b></div>';
    summary.achievements.forEach(function (a) { rew += '<div><span>Achievement — ' + a.desc + '</span><b>' + a.name + '</b></div>'; });
    $('victoryRewards').innerHTML = rew;
    UI.show('victory');
  };

  UI.showDefeat = function (mission) {
    var r = mission.result;
    $('defeatReason').textContent = r.reason + ' — ' + mission.def.code + ' ' + mission.def.name + '.';
    $('defeatGrid').innerHTML =
      '<div class="rg"><b>' + U.fmt(r.score) + '</b><span>SCORE</span></div>' +
      '<div class="rg"><b>' + U.timeStr(r.time) + '</b><span>TIME</span></div>' +
      '<div class="rg"><b>' + r.kills + '</b><span>KILLS</span></div>';
    UI.show('defeat');
  };

  SB.UI = UI;
})(window.SB = window.SB || {});
