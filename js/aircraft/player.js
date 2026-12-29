/* ==========================================================================
   SKYBREAK: AIR COMBAT — aircraft/player.js
   Arcade flight model, energy, damage, special abilities, chase camera.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U, V3 = THREE.Vector3;

  function Player() {
    this.group = null;
    this.pos = new V3();
    this.fwd = new V3(0, 0, 1);
    this.yaw = 0; this.pitch = 0; this.roll = 0;
    this.speed = 0;
    this.alive = false;
    this.aircraftId = 'falcon';
    this.stats = null;
    this.hp = 100; this.maxHp = 100; this.armor = 0.4;
    this.energy = 100; this.maxEnergy = 100;
    this.boosting = false; this.braking = false;
    this.fireCd = 0;
    this.specialCd = 0; this.specialCdMax = 10;
    this.specialId = 'nova';
    this.specialTimer = 0;      // active buff duration
    this.invuln = 0;
    this.shieldTimer = 0;
    this.overdriveTimer = 0;
    this.hitFlash = 0;
    this.damageTaken = 0;
    this.trailT = 0;
    this.boostGlow = 0;
    this.speedMul = 1;
    this.fireRateMul = 1;
    this.dmgMul = 1;
    this.camShake = 0;
    this.kills = 0;
    this.lastSpecial = 0;
  }

  Player.prototype.build = function (scene, aircraftId) {
    this.remove();
    this.aircraftId = aircraftId;
    var def = SB.DATA.AIRCRAFT_BY_ID[aircraftId];
    var skin = SB.State.skinFor(aircraftId);
    this.group = SB.Models.jet(def, skin);
    scene.add(this.group);
    this.def = def;
    this.derived = SB.State.derived(aircraftId);
    this.maxHp = this.derived.maxHp;
    this.armor = this.derived.armor;
    this.maxEnergy = this.derived.maxEnergy;
    this.specialId = this.derived.specialId;
    this.specialCdMax = this.derived.specialCooldown;
  };

  Player.prototype.remove = function () {
    if (this.group) {
      if (this.group.parent) this.group.parent.remove(this.group);
      this.group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      this.group = null;
    }
  };

  Player.prototype.reset = function (x, y, z, yaw) {
    this.pos.set(x || 0, y || 800, z || -1200);
    this.yaw = yaw || 0;
    this.pitch = 0; this.roll = 0;
    this.speed = this.derived.maxSpeed * 0.75;
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.alive = true;
    this.boosting = false; this.braking = false;
    this.fireCd = 0; this.specialCd = 0; this.specialTimer = 0;
    this.invuln = 1.2; this.shieldTimer = 0; this.overdriveTimer = 0;
    this.hitFlash = 0; this.damageTaken = 0;
    this.speedMul = 1; this.fireRateMul = 1; this.dmgMul = 1;
    this.kills = 0;
    this.syncMesh();
  };

  Player.prototype.syncMesh = function () {
    if (!this.group) return;
    this.group.position.copy(this.pos);
    this.group.rotation.set(-this.pitch, this.yaw, this.roll, 'YXZ');
  };

  Player.prototype.forwardVec = function () {
    return U.forward(this.yaw, this.pitch, this.fwd);
  };

  Player.prototype.update = function (dt, input) {
    if (!this.alive) return;
    var d = this.derived;
    var yawRate = d.yawRate, pitchRate = d.pitchRate;

    // ---- timers ----
    this.fireCd -= dt;
    this.specialCd = Math.max(0, this.specialCd - dt);
    if (this.invuln > 0) this.invuln -= dt;
    if (this.shieldTimer > 0) { this.shieldTimer -= dt; this.hp = Math.min(this.maxHp, this.hp + 5 * dt); }
    if (this.overdriveTimer > 0) this.overdriveTimer -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;

    this.speedMul = 1;
    this.fireRateMul = this.overdriveTimer > 0 ? 2 : 1;
    this.dmgMul = this.overdriveTimer > 0 ? 2 : 1;
    if (this.specialId === 'phase' && this.specialTimer > 0) this.speedMul = 1.3;
    if (this.specialTimer > 0) this.specialTimer -= dt;

    // ---- controls ----
    var ax = U.clamp(input.x, -1, 1), ay = U.clamp(input.y, -1, 1);
    this.yaw -= ax * yawRate * dt;
    this.pitch = U.clamp(this.pitch + ay * pitchRate * dt, -1.05, 1.05);
    if (Math.abs(ay) < 0.05) this.pitch = U.damp(this.pitch, 0, 0.9, dt);

    var targetRoll = ax * 0.9;
    this.roll = U.damp(this.roll, targetRoll, 7, dt);

    // ---- speed ----
    var wantBoost = input.boost && this.energy > 1;
    this.boosting = wantBoost;
    this.braking = input.brake;
    var target = d.maxSpeed * this.speedMul * (wantBoost ? 1.72 : this.braking ? 0.52 : 1);
    this.speed = U.damp(this.speed, target, d.accel * (wantBoost ? 2.2 : 1.5), dt);

    if (wantBoost) this.energy = Math.max(0, this.energy - 11 * dt);
    else this.energy = Math.min(this.maxEnergy, this.energy + d.energyRegen * dt * (this.braking ? 1.6 : 1));

    // ---- move ----
    var fwd = this.forwardVec();
    this.pos.addScaledVector(fwd, this.speed * dt);

    // ---- arena bounds ----
    var A = SB.World.ARENA, MAX_Y = SB.World.MAX_Y;
    var cx = -this.pos.x, cz = -this.pos.z;
    var distEdge = Math.max(Math.abs(this.pos.x), Math.abs(this.pos.z));
    if (distEdge > A) {
      var toCenter = Math.atan2(cx, cz);
      this.yaw = U.angleLerp(this.yaw, toCenter, Math.min(1, dt * 1.6));
      if (distEdge > A + 600) {
        this.pos.x = U.clamp(this.pos.x, -A - 600, A + 600);
        this.pos.z = U.clamp(this.pos.z, -A - 600, A + 600);
      }
    }
    var ground = SB.World.groundAt(this.pos.x, this.pos.z);
    var floor = Math.max(ground, 0) + 45;
    if (this.pos.y < floor) {
      this.pos.y = floor;
      if (this.pitch < 0.15) this.pitch = 0.15;
      this.takeDamage(14 * dt + 0.4, 'terrain');
    }
    if (this.pos.y > MAX_Y) { this.pos.y = MAX_Y; this.pitch = Math.min(this.pitch, 0); }

    // ---- visuals ----
    this.syncMesh();
    this.updateEffects(dt, fwd);

    // ---- firing ----
    if (input.fire && this.fireCd <= 0) {
      SB.Combat.playerFire(this);
      this.fireCd = 0.105 / this.fireRateMul;
    }
  };

  Player.prototype.updateEffects = function (dt, fwd) {
    var g = this.group;
    if (!g) return;
    var boostAmt = this.boosting ? 1 : 0;
    this.boostGlow = U.damp(this.boostGlow, boostAmt, 8, dt);
    var ud = g.userData;
    if (ud.afterburners) {
      for (var i = 0; i < ud.afterburners.length; i++) {
        var f = ud.afterburners[i];
        var s = 0.7 + this.boostGlow * 1.1 + Math.sin(performance.now() * 0.03 + i) * 0.06;
        f.scale.set(0.85 + this.boostGlow * 0.35, s, 0.85 + this.boostGlow * 0.35);
        f.material.opacity = 0.35 + this.boostGlow * 0.5;
      }
    }
    if (ud.glows) {
      for (var j = 0; j < ud.glows.length; j++) {
        var gl = ud.glows[j];
        var gs = 0.34 + this.boostGlow * 0.3 + Math.sin(performance.now() * 0.02) * 0.02;
        gl.scale.set(gs, gs, 1);
      }
    }
    if (ud.surf && ud.surf.elevon) {
      var rollIn = U.clamp(this.roll / 0.9, -1, 1);
      for (var k = 0; k < ud.surf.elevon.length; k++) {
        var sign = k === 0 ? 1 : -1;
        ud.surf.elevon[k].rotation.x = U.damp(ud.surf.elevon[k].rotation.x, rollIn * 0.45 * sign, 10, dt);
      }
    }

    // contrails from the wingtips
    if (SB.Particles && SB.Particles.fire) {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.05;
        var skin = SB.DATA.SKINS[ud.skin] || SB.DATA.SKINS['default'];
        var tipX = (this.def.model.wing ? Math.abs(this.def.model.wing[2][0]) : 6) * 0.95;
        var right = new V3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        var p = this.pos.clone().addScaledVector(right, tipX);
        SB.Particles.contrail(p, 0.75 + this.boostGlow * 0.25);
        p = this.pos.clone().addScaledVector(right, -tipX);
        SB.Particles.contrail(p, 0.75 + this.boostGlow * 0.25);
      }
    }
  };

  Player.prototype.takeDamage = function (amount, source) {
    if (!this.alive) return 0;
    if (this.invuln > 0) return 0;
    if (this.specialId === 'phase' && this.specialTimer > 0) return 0;
    var dmg = amount * (1 - this.armor);
    if (this.shieldTimer > 0) dmg *= 0.5;
    if (this.specialId === 'shield' && this.specialTimer > 0) dmg *= 0.5;
    dmg = Math.max(0, Math.min(dmg, 999));
    this.hp -= dmg;
    this.damageTaken += dmg;
    this.hitFlash = 0.3;
    if (source !== 'terrain') SB.Engine.shake(0.4, 0.22);
    if (this.hp <= 0) { this.hp = 0; this.alive = false; }
    return dmg;
  };

  /* ---------- special ability ---------- */
  Player.prototype.canSpecial = function () {
    return this.alive && this.specialCd <= 0 && this.energy >= this.derived.specialCost;
  };

  Player.prototype.useSpecial = function (target) {
    if (!this.canSpecial()) return false;
    var d = this.derived;
    this.energy -= d.specialCost;
    this.specialCd = this.specialCdMax;
    this.specialTimer = 0;
    var fwd = this.forwardVec().clone();
    var id = this.specialId;

    if (id === 'nova') {
      SB.Combat.fireMissiles(this.pos, fwd, target, 6, 60);
      SB.Audio.sfx('missile');
    } else if (id === 'phase') {
      this.specialTimer = 5; this.invuln = 5;
      SB.Audio.sfx('special');
    } else if (id === 'rail') {
      SB.Combat.fireRail(this.pos, fwd, 260);
      SB.Audio.sfx('special');
    } else if (id === 'pulse') {
      SB.Combat.pulse(this.pos, 520, 170);
      SB.Audio.sfx('special');
    } else if (id === 'shield') {
      this.specialTimer = 8; this.shieldTimer = 8;
      SB.Audio.sfx('shieldHit');
    } else if (id === 'overdrive') {
      this.specialTimer = 7; this.overdriveTimer = 7;
      SB.Audio.sfx('special');
    }
    SB.State.profile.stats.specialsUsed++;
    this.lastSpecial = performance.now();
    return true;
  };

  SB.Player = Player;
})(window.SB = window.SB || {});
