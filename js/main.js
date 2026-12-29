/* ==========================================================================
   SKYBREAK: AIR COMBAT — main.js
   Boot, game state machine, frame loop, mission lifecycle.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U, $ = function (id) { return document.getElementById(id); };
  var V3 = THREE.Vector3;

  var Main = {
    mode: 'menu',            // menu | hangar | cinematic | mission | paused | result
    mission: null,
    player: null,
    lastTime: 0,
    acc: 0,
    camFov: 66,
    pendingMission: null,
    endingPending: false,
    started: false
  };

  /* ---------------- boot ---------------- */
  /* Device-based graphics preset for a first-time player. */
  function detectPreset() {
    var mem = navigator.deviceMemory || 4;
    var cores = navigator.hardwareConcurrency || 4;
    var mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (mobile) return cores >= 8 && mem >= 6 ? 'MEDIUM' : 'LOW';
    if (cores >= 8 && mem >= 8) return 'HIGH';
    if (cores >= 4) return 'MEDIUM';
    return 'LOW';
  }

  Main.init = function () {
    var hadSave = SB.Storage.hasSave();
    SB.State.load();
    if (!hadSave) {
      SB.State.profile.settings.graphics = detectPreset();
      SB.State.commit();
    }
    SB.Engine.init($('gl'));
    SB.Engine.setQuality(SB.State.settings().graphics);
    SB.Engine.onResize.push(function (w, h) { SB.Hangar.resize(w, h); });
    SB.Input.init();
    SB.Hangar.init();
    SB.Cinematic.init();
    SB.UI.applyTouchSettings();
    Main.bindUI();
    Main.bindAudioUnlock();
    Main.player = new SB.Player();

    Main.goMenu(true);
    Main.lastTime = performance.now();
    requestAnimationFrame(Main.loop);
    Main.started = true;
  };

  Main.bindAudioUnlock = function () {
    function unlock() {
      if (SB.Audio.init()) {
        SB.Audio.applySettings(SB.State.settings());
        if (Main.mode === 'menu' || Main.mode === 'hangar') SB.Audio.playMusic(Main.mode === 'hangar' ? 'hangar' : 'menu');
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    }
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  };

  /* ---------------- UI wiring ---------------- */
  Main.bindUI = function () {
    // main menu
    Array.prototype.forEach.call(document.querySelectorAll('#mainMenu button'), function (b) {
      b.addEventListener('click', function () {
        SB.Audio.sfx('ui');
        var act = b.getAttribute('data-act');
        if (act === 'new') Main.newCampaign();
        else if (act === 'continue') Main.continueGame();
        else if (act === 'missions') { UI().show('missions'); Main.mode = 'menu'; }
        else if (act === 'hangar') Main.openHangar();
        else if (act === 'profile') UI().show('profile');
        else if (act === 'achievements') UI().show('achievements');
        else if (act === 'settings') { SB.UI.backTarget = 'menu'; UI().show('settings'); }
        else if (act === 'exit') UI().show('exit');
      });
    });
    // back buttons
    Array.prototype.forEach.call(document.querySelectorAll('[data-back]'), function (b) {
      b.addEventListener('click', function () {
        SB.Audio.sfx('uiBack');
        var target = SB.UI.backTarget || 'menu';
        SB.UI.backTarget = null;
        if (target === 'pause' && Main.mission) { SB.UI.show('pause'); return; }
        Main.goMenu();
      });
    });
    // hangar view buttons
    Array.prototype.forEach.call(document.querySelectorAll('#hangarViews button'), function (b) {
      b.addEventListener('click', function () {
        SB.Audio.sfx('ui');
        SB.UI.setHangarView(b.getAttribute('data-view'));
      });
    });
    // pause / victory / defeat buttons
    Array.prototype.forEach.call(document.querySelectorAll('.overlay-buttons button'), function (b) {
      b.addEventListener('click', function () {
        SB.Audio.sfx('ui');
        var act = b.getAttribute('data-act');
        if (act === 'resume') Main.resume();
        else if (act === 'restart' || act === 'retry') Main.retry();
        else if (act === 'settings') { SB.UI.backTarget = 'pause'; SB.UI.show('settings'); }
        else if (act === 'hangar') { Main.disposeMission(); Main.openHangar(); }
        else if (act === 'menu') { Main.disposeMission(); Main.goMenu(); }
        else if (act === 'continue') Main.victoryContinue();
      });
    });

    // drag to rotate the hangar jet
    var canvas = $('gl');
    var dragging = false, lastX = 0;
    canvas.addEventListener('pointerdown', function (e) { if (SB.UI.current === 'hangar') { dragging = true; lastX = e.clientX; } });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      SB.Hangar.rotate(e.clientX - lastX);
      lastX = e.clientX;
    });
    window.addEventListener('pointerup', function () { dragging = false; });

    SB.UI.actions = {
      briefing: function (id) { SB.UI.showBriefing(id); },
      launch: function (id) { Main.startMission(id); },
      back: function () { Main.goMenu(); }
    };
  };

  function UI() { return SB.UI; }

  /* ---------------- navigation ---------------- */
  Main.goMenu = function (first) {
    SB.UI.hideAll();
    SB.UI.showHUD(false);
    SB.UI.show('menu');
    Main.mode = 'menu';
    SB.Input.setEnabled(false);
    SB.Hangar.autoOrbit = true;
    var p = SB.State.profile;
    SB.Hangar.show(p.selectedAircraft, SB.State.skinFor(p.selectedAircraft), null, null);
    SB.Hangar.setView('orbit');
    if (!first && SB.Audio.ready) SB.Audio.playMusic('menu');
    else if (SB.Audio.ready) SB.Audio.playMusic('menu');
  };

  Main.openHangar = function () {
    SB.UI.show('hangar');
    Main.mode = 'hangar';
    SB.Hangar.autoOrbit = true;
    if (SB.Audio.ready) SB.Audio.playMusic('hangar');
  };

  Main.newCampaign = function () {
    var p = SB.State.profile;
    var hasProgress = Object.keys(p.missions).length > 0;
    if (hasProgress && !window.confirm('Start a NEW CAMPAIGN? Current campaign progress (missions, XP, credits, upgrades) will be reset. Settings and callsign are kept.')) return;
    SB.State.resetProgress(true);
    Main.playIntro(function () { Main.startMission('m01'); });
  };

  Main.continueGame = function () {
    var p = SB.State.profile;
    if (!p.story.introSeen && Object.keys(p.missions).length === 0) {
      Main.playIntro(function () { Main.startMission('m01'); });
      return;
    }
    var id = SB.State.nextMissionId();
    SB.UI.missionSel = id;
    SB.UI.showBriefing(id);
  };

  Main.playIntro = function (onDone) {
    Main.mode = 'cinematic';
    SB.UI.hideAll();
    SB.UI.showHUD(false);
    SB.Input.setEnabled(false);
    SB.Audio.playMusic('menu');
    SB.Cinematic.play(SB.DATA.INTRO, function () {
      SB.State.profile.story.introSeen = true;
      SB.State.commit();
      Main.mode = 'menu';
      if (onDone) onDone();
    });
  };

  Main.playEnding = function (onDone) {
    Main.mode = 'cinematic';
    SB.UI.hideAll();
    SB.UI.showHUD(false);
    SB.Audio.playMusic('victory');
    SB.Cinematic.play(SB.DATA.ENDING, function () {
      SB.State.profile.story.endingSeen = true;
      SB.State.commit();
      Main.mode = 'menu';
      if (onDone) onDone();
    });
  };

  /* ---------------- mission lifecycle ---------------- */
  Main.startMission = function (id) {
    var def = SB.DATA.MISSIONS_BY_ID[id];
    if (!def) return;
    if (!SB.State.missionUnlocked(id)) { SB.UI.toast('Mission locked'); return; }
    if (!SB.Audio.ready) { SB.Audio.init(); SB.Audio.applySettings(SB.State.settings()); }

    Main.disposeMission();
    SB.UI.hideAll();
    SB.UI.showHUD(true);
    SB.UI.setBoss(null);
    $('subtitle').classList.add('hidden');
    $('warningBanner').classList.add('hidden');
    $('combatFeed').innerHTML = '';

    var scene = SB.Engine.scene;
    // wipe anything left from a previous mission
    Main.player.build(scene, SB.State.profile.selectedAircraft);
    var mission = new SB.Mission(def);
    Main.mission = mission;
    Main.player.reset(0, 900, -1400, 0);
    mission.start(scene, Main.player);

    Main.mode = 'mission';
    Main.camFov = 66;
    SB.Engine.camera.fov = 66;
    SB.Engine.camera.updateProjectionMatrix();
    SB.Engine.camera.position.set(0, 940, -1460);
    SB.Input.setEnabled(true);
    SB.Input.clearEdges();
    SB.UI.applyTouchSettings();

    SB.Audio.playMusic('mission');
    SB.Audio.sfx('missionStart');
    SB.UI.radio('OPERATOR', 'Skybreak One, you are cleared for takeoff. ' + def.code + ' — ' + def.name + '.');
  };

  Main.disposeMission = function () {
    if (Main.mission) {
      Main.mission.dispose();
      Main.mission = null;
    }
    if (Main.player && Main.player.group) Main.player.remove();
    SB.UI.setBoss(null);
    SB.Input.setEnabled(false);
  };

  Main.pause = function () {
    if (Main.mode !== 'mission' || !Main.mission) return;
    Main.mode = 'paused';
    SB.Input.setEnabled(false);
    SB.UI.showPause(Main.mission.def.code + ' — ' + Main.mission.def.name);
    SB.Audio.setEngine(0, 0);
    SB.Audio.stopEngine();
  };

  Main.resume = function () {
    if (Main.mode !== 'paused') return;
    SB.UI.hideAll();
    SB.UI.showHUD(true);
    Main.mode = 'mission';
    SB.Input.setEnabled(true);
    SB.Input.clearEdges();
  };

  Main.retry = function () {
    if (!Main.mission) return;
    var id = Main.mission.def.id;
    Main.startMission(id);
  };

  Main.victoryContinue = function () {
    var m = Main.mission;
    if (!m) return;
    var def = m.def;
    var isFinal = def.id === 'm10' && !SB.State.profile.story.endingSeen;
    var nextId = def.unlockNext;
    Main.disposeMission();
    if (isFinal) {
      Main.playEnding(function () { Main.goMenu(); });
    } else if (nextId && SB.State.missionUnlocked(nextId)) {
      SB.UI.missionSel = nextId;
      SB.UI.showBriefing(nextId);
    } else {
      Main.goMenu();
    }
  };

  /* ---------------- end of mission ---------------- */
  Main.endMission = function () {
    var m = Main.mission;
    if (!m || m.ended) return;
    m.ended = true;
    Main.mode = 'result';
    SB.Input.setEnabled(false);
    SB.UI.showHUD(false);
    SB.Audio.stopEngine();

    if (m.victory) {
      var summary = SB.State.completeMission(m.def.id, m.result);
      SB.UI.showVictory(m, summary);
    } else {
      SB.State.failMission();
      SB.UI.showDefeat(m);
    }
  };

  /* ---------------- camera ---------------- */
  var camTmp = new V3(), lookTmp = new V3();
  Main.updateCamera = function (dt, player) {
    var cam = SB.Engine.camera;
    var fwd = player.forwardVec();
    var dist = 38;
    var height = 12 + player.pitch * 11;
    camTmp.copy(player.pos).addScaledVector(fwd, -dist);
    camTmp.y += height;
    var ground = SB.World.groundAt(camTmp.x, camTmp.z) + 18;
    if (camTmp.y < ground) camTmp.y = ground;

    cam.position.lerp(camTmp, 1 - Math.exp(-dt * 6.5));

    lookTmp.copy(player.pos).addScaledVector(fwd, 62);
    lookTmp.y += 6;
    cam.lookAt(lookTmp);

    // FOV kick on boost (also acts as the motion-blur feel)
    var targetFov = 66 + (player.boosting && SB.State.settings().motionBlur ? 12 : 0) + (player.speed / player.derived.maxSpeed - 1) * 6;
    Main.camFov = U.damp(Main.camFov, targetFov, 3.5, dt);
    if (Math.abs(cam.fov - Main.camFov) > 0.05) {
      cam.fov = Main.camFov;
      cam.updateProjectionMatrix();
    }

    // screen shake
    if (SB.Engine.shakeTime > 0 && SB.State.settings().screenShake) {
      var s = SB.Engine.shakeAmt * (SB.Engine.shakeTime * 3);
      cam.position.x += (Math.random() - 0.5) * s * 4;
      cam.position.y += (Math.random() - 0.5) * s * 4;
      cam.position.z += (Math.random() - 0.5) * s * 4;
    }
  };

  /* ---------------- frame loop ---------------- */
  Main.loop = function (now) {
    requestAnimationFrame(Main.loop);
    var dt = Math.min((now - Main.lastTime) / 1000, 0.05);
    if (dt < 0) dt = 0.016;
    Main.lastTime = now;

    SB.Audio.update();

    if (Main.mode === 'menu' || Main.mode === 'hangar') {
      SB.Hangar.update(dt);
      SB.Hangar.render();
      return;
    }

    if (Main.mode === 'cinematic') {
      SB.Cinematic.update(dt);
      return;
    }

    if (Main.mode === 'paused' || Main.mode === 'result') {
      // freeze the world, keep the last frame on screen
      SB.Engine.updateShake(dt);
      if (SB.Particles && SB.Particles.fire) {
        SB.Particles.update(dt * 0.15, SB.Engine.camera);
      }
      SB.Engine.render();
      return;
    }

    // ---- mission ----
    var mission = Main.mission, player = Main.player;
    if (!mission) return;

    Main.trackPerf(dt);

    var input = SB.Input.poll();
    if (SB.Input.consumePause()) { Main.pause(); return; }

    player.update(dt, input);
    if (SB.Input.consumeSpecial()) {
      var tgt = SB.Combat.target || SB.Enemies.nearestTo(player.pos, 2200);
      if (!player.useSpecial(tgt)) SB.Audio.sfx('alarm');
    }

    var enemyTarget = mission.station && mission.obj && mission.obj.type === 'defend' ? mission.station : player;
    SB.Enemies.update(dt, enemyTarget);
    SB.Combat.findTarget(player, SB.Enemies.list);
    SB.Combat.update(dt, player);
    mission.update(dt);

    SB.Particles.update(dt, SB.Engine.camera);
    SB.Sky.update(dt, now / 1000, SB.Engine.camera.position);
    SB.World.update(dt, now / 1000);
    SB.Engine.updateShake(dt);

    // sun follows the player for shadows
    var env = mission.env;
    SB.Engine.sun.target.position.copy(player.pos);
    SB.Engine.sun.position.copy(player.pos).add(new V3(env.sunDir[0], env.sunDir[1], env.sunDir[2]).normalize().multiplyScalar(600));

    Main.updateCamera(dt, player);

    // engine audio follows speed / boost
    SB.Audio.setEngine(U.clamp(player.speed / player.derived.maxSpeed, 0, 1.6), player.boosting ? 1 : 0);

    SB.UI.hudFrame(dt, mission, player);
    if (SB.State.settings().showFps) {
      Main.acc += dt;
      if (Main.acc > 0.5) {
        var fps = Math.round(1 / Math.max(dt, 0.0001));
        $('hudScan').textContent = 'FPS ' + fps;
        Main.acc = 0;
      }
    }

    SB.Engine.render();

    if (mission.finished && !mission.ended) Main.endMission();
  };

  /* Adaptive graphics: if the frame rate stays low, drop one quality tier. */
  var TIERS = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'];
  Main.perf = { t: 0, frames: 0 };
  Main.trackPerf = function (dt) {
    var pf = Main.perf;
    pf.t += dt; pf.frames++;
    if (pf.t < 4) return;
    var fps = pf.frames / pf.t;
    pf.t = 0; pf.frames = 0;
    var q = SB.Engine.quality;
    var idx = TIERS.indexOf(q);
    if (fps < 26 && idx > 0) {
      var next = TIERS[idx - 1];
      SB.Engine.setQuality(next);
      SB.State.setSetting('graphics', next);
      SB.UI.toast('Graphics lowered to <b>' + next + '</b> for performance');
    }
  };

  /* ---------------- start ---------------- */
  window.addEventListener('error', function (e) {
    var f = document.getElementById('fatal');
    if (!f) return;
    f.classList.remove('hidden');
    document.getElementById('fatalText').textContent = (e.message || 'Unknown error') + ' @ ' + (e.filename || '') + ':' + e.lineno;
  });

  window.addEventListener('DOMContentLoaded', function () {
    try {
      Main.init();
    } catch (err) {
      var f = document.getElementById('fatal');
      if (f) { f.classList.remove('hidden'); document.getElementById('fatalText').textContent = err.message + '\n' + (err.stack || ''); }
      throw err;
    }
  });

  SB.Main = Main;
})(window.SB = window.SB || {});
