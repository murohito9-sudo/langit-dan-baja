/* ==========================================================================
   SKYBREAK: AIR COMBAT — missions/missions.js
   Mission runner: objective types, waves, defence targets, dialogue,
   scoring, victory / failure.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U, V3 = THREE.Vector3;

  function Mission(def) {
    this.def = def;
    this.env = SB.DATA.ENVIRONMENTS[def.env];
    this.elapsed = 0;
    this.score = 0;
    this.kills = 0;
    this.objs = [];
    this.objIndex = 0;
    this.running = false;
    this.finished = false;
    this.victory = false;
    this.rings = [];
    this.station = null;
    this.stationMesh = null;
    this.dialogue = (def.dialogue || []).slice();
    this.dialogueIdx = 0;
    this.pendingLines = [];      // queued radio lines with delay
    this.boss = null;
    this.result = null;
    this.obj = null;             // current runtime objective
  }

  Mission.prototype.start = function (scene, player) {
    this.scene = scene;
    this.player = player;
    var env = this.env;

    // --- world & sky ---
    SB.World.build(scene, this.def.env);
    SB.Engine.scene.fog.color.setHex(env.fogColor);
    SB.Engine.scene.fog.density = env.fogDensity;
    SB.Engine.sun.color.setHex(env.sunColor);
    SB.Engine.sun.intensity = env.stars > 0.5 ? 0.8 : 1.5;
    SB.Engine.hemi.color.setHex(env.skyBottom);
    SB.Engine.hemi.groundColor.setHex(env.groundColor || 0x33404a);
    SB.Engine.baseHemi = env.stars > 0.5 ? 0.3 : 0.55;
    SB.Engine.hemi.intensity = SB.Engine.baseHemi;

    var skyEnv = Object.assign({}, env);
    skyEnv.clouds = Math.round((env.clouds || 60) * SB.Engine.cloudMult);
    SB.Sky.build(scene, skyEnv);
    SB.Sky.lightningOn = !!(env.weather && env.weather.lightning);

    // --- systems ---
    SB.Particles.init(scene, SB.Engine.quality);
    SB.Combat.init(scene);
    SB.Enemies.init(scene, player, this);

    // --- player ---
    var startY = 900;
    player.reset(0, startY, -1400, 0);
    this.startY = startY;

    this.running = true;
    this.startObjective(0);
  };

  /* ---------------- objectives ---------------- */
  Mission.prototype.startObjective = function (i) {
    this.objIndex = i;
    if (i >= this.def.objectives.length) { this.finish(true); return; }
    var d = this.def.objectives[i];
    var o = {
      def: d, type: d.type, done: false, progress: 0,
      spawnLeft: 0, spawnTimer: 0.4, timer: d.seconds || 0, count: d.count || 0,
      ringIndex: 0, bossSpawned: false, stationHp: 0, stationMax: d.targetHp || 0,
      typeCounter: {}
    };
    this.obj = o;
    this.objs[i] = o;

    // objective start dialogue
    if (d.lines) for (var k = 0; k < d.lines.length; k++) this.queueRadio(d.lines[k].who, d.lines[k].text, k * 2.6);

    if (d.type === 'reach') {
      for (var r = 0; r < d.count; r++) this.spawnRing(r, d.radius || 150);
      this.rings[0].visible = true;
      this.ringVisible = 0;
    } else if (d.type === 'destroy') {
      o.spawnLeft = (d.spawn && d.spawn.count) || d.count;
    } else if (d.type === 'survive' || d.type === 'defend') {
      o.timer = d.seconds;
    }
    if (d.type === 'defend') this.createStation(o);
    if (d.type === 'boss') {
      // boss appears after a short beat
      o.spawnTimer = 1.2;
    }
    if (d.type === 'destroy' || d.type === 'survive' || d.type === 'defend') {
      o.spawnTimer = 0.6;
    }
    SB.Audio.sfx('gate');
  };

  Mission.prototype.spawnRing = function (index, radius) {
    var geo = new THREE.TorusGeometry(radius, 7, 8, 28);
    var mat = new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    var ring = new THREE.Mesh(geo, mat);
    var fwd = U.forward(this.player.yaw, 0);
    var lateral = new V3(Math.cos(this.player.yaw), 0, -Math.sin(this.player.yaw));
    var dist = 900 + index * 520;
    var off = U.rand(-320, 320);
    var y = U.clamp(this.player.pos.y + U.rand(-120, 260), 380, 2100);
    ring.position.copy(this.player.pos).addScaledVector(fwd, dist).addScaledVector(lateral, off);
    ring.position.y = Math.max(y, SB.World.groundAt(ring.position.x, ring.position.z) + 220);
    ring.lookAt(ring.position.clone().add(fwd));
    ring.visible = false;
    ring.userData.radius = radius;
    this.scene.add(ring);
    this.rings[index] = ring;
    return ring;
  };

  Mission.prototype.createStation = function (o) {
    var p = this.player.pos.clone().add(new V3(0, -500, 1800));
    p.y = Math.max(p.y, SB.World.groundAt(p.x, p.z) + 90);
    var geo = new THREE.CylinderGeometry(60, 80, 90, 8);
    var mat = new THREE.MeshStandardMaterial({ color: 0x3b6d8a, emissive: 0x2a6f9a, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.4 });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p);
    this.scene.add(mesh);
    this.stationMesh = mesh;
    var self = this;
    var station = {
      hp: o.stationMax, maxHp: o.stationMax, pos: p, fwd: new V3(0, 0, 1), speed: 0, alive: true,
      takeDamage: function (d) {
        if (!self.running) return 0;
        this.hp = Math.max(0, this.hp - d);
        if (this.hp <= 0) { this.alive = false; self.finish(false, 'PERIMETER LOST'); }
        return d;
      }
    };
    this.station = station;
    o.stationHp = o.stationMax;
  };

  /* ---------------- radio ---------------- */
  Mission.prototype.queueRadio = function (who, text, delay) {
    this.pendingLines.push({ who: who, text: text, t: delay || 0 });
  };
  Mission.prototype.radio = function (who, text) {
    if (SB.UI && SB.UI.radio) SB.UI.radio(who, text);
  };

  /* ---------------- events ---------------- */
  Mission.prototype.onEnemyKilled = function (e) {
    this.kills++;
    this.score += e.score;
    SB.State.profile.stats.kills++;
    if (e.isBoss) {
      SB.State.profile.stats.bossKills++;
      this.boss = null;
      if (SB.UI && SB.UI.setBoss) SB.UI.setBoss(null);
      var death = e.def.death || [];
      for (var i = 0; i < death.length; i++) this.queueRadio(death[i].who, death[i].text, i * 3.0);
    }
    if (SB.UI && SB.UI.feed) SB.UI.feed('+' + e.score, e.isBoss ? 'kill' : 'hit');

    var o = this.obj;
    if (!o || o.done) return;
    if (o.type === 'destroy') {
      if (!o.def.types || o.def.types.indexOf(e.type) >= 0) o.progress++;
    }
  };

  Mission.prototype.onBossPhase = function (e, phaseName) {
    this.queueRadio('OPERATOR', 'The ' + e.name + ' is entering ' + phaseName + '. New attack pattern detected.');
    if (SB.UI && SB.UI.warn) SB.UI.warn(phaseName);
  };
  Mission.prototype.onBossSummon = function (type) {
    if (SB.UI && SB.UI.feed) SB.UI.feed('REINFORCEMENTS', 'hit');
  };

  /* ---------------- spawning ---------------- */
  Mission.prototype.spawnEnemy = function (type, opts) {
    // spawn inside the player's forward arc so contacts happen quickly
    var ang = this.player.yaw + U.rand(-1.0, 1.0);
    var dist = U.rand(700, 1250);
    var p = this.player.pos.clone().add(new V3(Math.sin(ang) * dist, U.rand(-90, 240), Math.cos(ang) * dist));
    p.y = U.clamp(p.y, Math.max(SB.World.groundAt(p.x, p.z) + 220, 200), 2400);
    var o = opts || {};
    if (o.yaw === undefined) o.yaw = Math.atan2(this.player.pos.x - p.x, this.player.pos.z - p.z);
    return SB.Enemies.spawn(type, p, o);
  };

  Mission.prototype.spawnNext = function (o) {
    var sp = o.def.spawn || {};
    var pool = sp.pool || o.def.types || ['scout'];
    var type = pool[Math.floor(Math.random() * pool.length)];
    this.spawnEnemy(type);
  };

  /* ---------------- update ---------------- */
  Mission.prototype.update = function (dt) {
    if (!this.running || this.finished) return;
    this.elapsed += dt;

    // timed scripted dialogue
    while (this.dialogueIdx < this.dialogue.length && this.elapsed >= this.dialogue[this.dialogueIdx].t) {
      var line = this.dialogue[this.dialogueIdx++];
      this.radio(line.who, line.text);
    }
    // queued radio lines
    for (var i = this.pendingLines.length - 1; i >= 0; i--) {
      var pl = this.pendingLines[i];
      pl.t -= dt;
      if (pl.t <= 0) { this.radio(pl.who, pl.text); this.pendingLines.splice(i, 1); }
    }

    var o = this.obj;
    if (!o) return;
    var def = o.def;

    if (o.type === 'reach') {
      var ring = this.rings[o.ringIndex];
      if (ring) {
        ring.rotation.z += dt * 0.6;
        ring.scale.setScalar(1 + Math.sin(this.elapsed * 3) * 0.03);
        if (this.player.pos.distanceTo(ring.position) < (ring.userData.radius || 150)) {
          ring.visible = false;
          SB.Particles.shock.spawn(ring.position.x, ring.position.y, ring.position.z, 260, 0.5, 0xffb84d);
          SB.Audio.sfx('gate');
          o.progress++;
          o.ringIndex++;
          if (o.ringIndex < o.count) {
            if (this.rings[o.ringIndex]) this.rings[o.ringIndex].visible = true;
          }
        }
      }
      if (o.progress >= o.count) this.completeObjective();
    }

    else if (o.type === 'destroy') {
      var sp = def.spawn || { count: def.count, interval: 2, maxAlive: 3 };
      if (o.spawnLeft > 0) {
        o.spawnTimer -= dt;
        if (o.spawnTimer <= 0 && SB.Enemies.countAlive() < (sp.maxAlive || 3)) {
          this.spawnNext(o);
          o.spawnLeft--;
          o.spawnTimer = sp.interval || 2;
        }
      }
      if (o.progress >= o.count) this.completeObjective();
    }

    else if (o.type === 'survive') {
      o.timer -= dt;
      o.progress = U.clamp(1 - o.timer / def.seconds, 0, 1);
      o.spawnTimer -= dt;
      if (o.spawnTimer <= 0 && SB.Enemies.countAlive() < (def.spawn.maxAlive || 4)) {
        this.spawnNext(o);
        o.spawnTimer = def.spawn.interval || 2.5;
      }
      if (o.timer <= 0) this.completeObjective();
    }

    else if (o.type === 'defend') {
      o.timer -= dt;
      o.progress = U.clamp(1 - o.timer / def.seconds, 0, 1);
      o.spawnTimer -= dt;
      if (o.spawnTimer <= 0 && SB.Enemies.countAlive() < (def.spawn.maxAlive || 4)) {
        this.spawnNext(o);
        o.spawnTimer = def.spawn.interval || 2.5;
      }
      if (this.station) {
        o.stationHp = this.station.hp;
        if (this.stationMesh) {
          this.stationMesh.rotation.y += dt * 0.6;
          var f = this.station.hp / this.station.maxHp;
          this.stationMesh.material.emissive.setRGB(0.1 + (1 - f) * 0.8, 0.4 * f, 0.6 * f);
        }
      }
      if (o.timer <= 0) this.completeObjective();
    }

    else if (o.type === 'boss') {
      if (!o.bossSpawned) {
        o.spawnTimer -= dt;
        if (o.spawnTimer <= 0) {
          o.bossSpawned = true;
          var bdef = SB.DATA.BOSSES[def.boss];
          var bp = this.player.pos.clone().add(U.forward(this.player.yaw, 0).multiplyScalar(1200));
          bp.y = U.clamp(this.player.pos.y + 200, 400, 2000);
          var boss = SB.Enemies.spawnBoss(def.boss, bp);
          this.boss = boss;
          o.bossRef = boss;
          SB.Audio.sfx('bossIntro');
          SB.Audio.playMusic('boss');
          var intro = bdef.intro || [];
          for (var b = 0; b < intro.length; b++) this.queueRadio(intro[b].who, intro[b].text, b * 3.2);
          if (SB.UI && SB.UI.setBoss) SB.UI.setBoss(boss);
        }
      } else if (o.bossRef) {
        o.progress = U.clamp(1 - o.bossRef.hp / o.bossRef.maxHp, 0, 1);
        if (!o.bossRef.alive) { o.progress = 1; this.completeObjective(); }
      }
    }

    // failure: player destroyed
    if (!this.player.alive) this.finish(false, 'HULL DESTROYED');
  };

  Mission.prototype.completeObjective = function () {
    var o = this.obj;
    if (!o || o.done) return;
    o.done = true;
    o.progress = 1;
    this.score += 250;
    SB.Audio.sfx('gate');
    if (SB.UI && SB.UI.feed) SB.UI.feed('OBJECTIVE COMPLETE', 'good');
    // clean up objective-specific entities
    if (o.type === 'reach') {
      this.rings.forEach(function (r) { if (r) r.visible = false; });
    }
    if (o.type === 'defend') {
      // station stays but no longer targetable
      this.station = null;
    }
    if (o.type === 'boss' && SB.UI && SB.UI.setBoss) SB.UI.setBoss(null);
    this.startObjective(this.objIndex + 1);
  };

  /* ---------------- secondary objective ---------------- */
  Mission.prototype.secondaryDone = function () {
    var s = this.def.secondary;
    if (!s) return false;
    switch (s.type) {
      case 'nodamage': return this.player.damageTaken < 0.5;
      case 'kills': return this.kills >= s.count;
      case 'time': return this.elapsed <= s.seconds;
      case 'defendhp': return this.lastStationFrac === undefined ? true : this.lastStationFrac >= s.fraction;
      default: return false;
    }
  };

  /* ---------------- finish ---------------- */
  Mission.prototype.finish = function (victory, reason) {
    if (this.finished) return;
    this.finished = true;
    this.running = false;
    this.victory = victory;

    // remember station integrity for the secondary check
    if (this.station) this.lastStationFrac = this.station.hp / this.station.maxHp;
    else if (this.def.secondary && this.def.secondary.type === 'defendhp') {
      var dO = this.objs.filter(function (x) { return x && x.type === 'defend'; })[0];
      if (dO) this.lastStationFrac = dO.stationHp / dO.stationMax;
    }

    if (victory) {
      var hpFrac = this.player.hp / this.player.maxHp;
      this.score += Math.round(300 * U.clamp(hpFrac, 0, 1));
      if (this.player.damageTaken < 0.5) this.score += 300;
      var sec = this.secondaryDone();
      if (sec) this.score += 400;
      var timeBonus = Math.max(0, Math.round((this.def.par * 0.02) - this.elapsed * 0.5));
      this.score += timeBonus;
      this.result = {
        missionId: this.def.id,
        score: Math.round(this.score),
        par: this.def.par,
        time: this.elapsed,
        kills: this.kills,
        secondaryDone: sec,
        noDamage: this.player.damageTaken < 0.5,
        reason: reason || ''
      };
      SB.Audio.playMusic('victory');
      SB.Audio.sfx('missionComplete');
    } else {
      this.result = { missionId: this.def.id, score: Math.round(this.score), time: this.elapsed, kills: this.kills, reason: reason || 'MISSION FAILED' };
      SB.Audio.playMusic('defeat');
      SB.Audio.sfx('bigExplosion');
    }
  };

  Mission.prototype.progress = function () {
    if (!this.obj) return 1;
    var n = this.def.objectives.length;
    var cur = this.objIndex + (this.obj.done ? 1 : (this.obj.progress || 0));
    return U.clamp(cur / n, 0, 1);
  };

  Mission.prototype.objectiveText = function () {
    var o = this.obj;
    if (!o) return '';
    var d = o.def;
    if (o.type === 'reach') return d.label + '  (' + o.progress + '/' + o.count + ')';
    if (o.type === 'destroy') return d.label + '  (' + o.progress + '/' + o.count + ')';
    if (o.type === 'survive') return d.label + '  (' + Math.max(0, Math.ceil(o.timer)) + 's)';
    if (o.type === 'defend') return d.label + '  (' + Math.max(0, Math.ceil(o.timer)) + 's · BASE ' + Math.round((o.stationHp / o.stationMax) * 100) + '%)';
    if (o.type === 'boss') return d.label + (o.bossSpawned ? '' : '  (inbound...)');
    return d.label;
  };

  Mission.prototype.dispose = function () {
    this.rings.forEach(function (r) { if (r && r.parent) { r.parent.remove(r); r.geometry.dispose(); r.material.dispose(); } });
    this.rings = [];
    if (this.stationMesh && this.stationMesh.parent) {
      this.stationMesh.parent.remove(this.stationMesh);
      this.stationMesh.geometry.dispose(); this.stationMesh.material.dispose();
    }
    this.stationMesh = null;
    SB.Enemies.clear();
    SB.Combat.dispose();
    SB.Particles.dispose();
    SB.Sky.dispose();
    SB.World.dispose();
    this.running = false;
  };

  SB.Mission = Mission;
})(window.SB = window.SB || {});
