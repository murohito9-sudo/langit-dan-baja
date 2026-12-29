/* ==========================================================================
   SKYBREAK: AIR COMBAT — enemies/enemies.js
   Enemy roster + finite-state AI (IDLE, PATROL, DETECT, PURSUIT, ATTACK,
   EVADE, RETREAT, DESTROYED) and three-phase boss controller.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U, V3 = THREE.Vector3;

  var E = {
    list: [], scene: null, player: null, mission: null,
    time: 0, kills: 0, boss: null
  };

  E.init = function (scene, player, mission) {
    E.clear();
    E.scene = scene;
    E.player = player;
    E.mission = mission;
    E.time = 0; E.kills = 0; E.boss = null;
  };

  E.clear = function () {
    for (var i = 0; i < E.list.length; i++) {
      var e = E.list[i];
      if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh);
    }
    E.list.length = 0;
    E.boss = null;
  };

  /* ---------------- Enemy entity ---------------- */
  function Enemy(type, pos, opts) {
    opts = opts || {};
    var isBoss = !!SB.DATA.BOSSES[type];
    var def = isBoss ? SB.DATA.BOSSES[type] : SB.DATA.ENEMIES[type];
    this.type = type;
    this.def = def;
    this.isBoss = isBoss;
    this.name = def.name;
    this.radius = def.radius;
    this.maxHp = def.hp * (opts.hpMul || 1);
    this.hp = this.maxHp;
    this.alive = true;
    this.pos = pos.clone();
    this.vel = new V3();
    this.yaw = opts.yaw !== undefined ? opts.yaw : Math.atan2(-pos.x, -pos.z);
    this.pitch = 0;
    this.roll = 0;
    this.speed = def.speed;
    this.state = 'PATROL';
    this.stateT = 0;
    this.fireCd = U.rand(0.6, 1.6);
    this.burstLeft = 0;
    this.burstCd = 0;
    this.wobblePhase = Math.random() * 6.28;
    this.patrolCenter = pos.clone();
    this.patrolRadius = U.rand(180, 380);
    this.patrolAngle = Math.random() * 6.28;
    this.evadeDir = Math.random() < 0.5 ? 1 : -1;
    this.attackT = 0;
    this.score = def.score;
    this.xp = def.xp;
    this.phaseIdx = 0;
    this.invuln = 0;
    this.addTimer = 6;
    this.chargeT = 0;
    this.hitFlash = 0;
    this.spiralAngle = 0;
    this.mesh = SB.Models.enemy(type);
    this.mesh.position.copy(this.pos);
    E.scene.add(this.mesh);
    this.mesh.rotation.set(-this.pitch, this.yaw, 0, 'YXZ');
  }

  Enemy.prototype.sync = function () {
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.set(-this.pitch, this.yaw, this.roll, 'YXZ');
  };

  Enemy.prototype.hit = function (dmg, fromPos) {
    if (!this.alive) return 0;
    if (this.invuln > 0) { SB.Audio.sfx('shieldHit'); return 0; }
    dmg = Math.max(0, Math.min(dmg, 500));
    this.hp -= dmg;
    this.hitFlash = 0.15;
    if (this.hp <= 0) { this.hp = 0; this.die(); return dmg; }
    if (!this.isBoss && this.def.evade > 0 && this.state !== 'EVADE' && this.state !== 'RETREAT') {
      if (Math.random() < this.def.evade * 0.35) this.setState('EVADE');
    }
    return dmg;
  };

  Enemy.prototype.die = function () {
    if (!this.alive) return;
    this.alive = false;
    this.state = 'DESTROYED';
    var scale = this.isBoss ? 4.5 : (this.radius / 10) * 1.1 + 0.5;
    SB.Combat.explode(this.pos, scale, this.def.accent, this.isBoss);
    if (this.isBoss) {
      // multi-burst death
      for (var i = 0; i < 6; i++) {
        var p = this.pos.clone().add(new V3(U.rand(-40, 40), U.rand(-30, 30), U.rand(-40, 40)));
        (function (pp, d) { setTimeout(function () { if (SB.Combat && SB.Combat.scene) SB.Combat.explode(pp, 2.2, 0xff8a4a, false); }, d); })(p, i * 130);
      }
    }
    this.mesh.visible = false;
    E.kills++;
    if (E.mission && E.mission.onEnemyKilled) E.mission.onEnemyKilled(this);
  };

  Enemy.prototype.setState = function (s) {
    if (this.state === s) return;
    this.state = s;
    this.stateT = 0;
  };

  /* ---------------- steering ---------------- */
  var tmpV = new V3(), tmpV2 = new V3();

  function steerTo(e, targetPos, dt, speedMul, turnMul) {
    var dx = targetPos.x - e.pos.x, dy = targetPos.y - e.pos.y, dz = targetPos.z - e.pos.z;
    var len = Math.hypot(dx, dy, dz) || 1;
    var wantYaw = Math.atan2(dx, dz);
    var wantPitch = Math.asin(U.clamp(dy / len, -1, 1));
    var turn = e.def.turn * (turnMul || 1) * dt;
    e.yaw = U.angleLerp(e.yaw, wantYaw, Math.min(1, turn));
    e.pitch = U.clamp(U.lerp(e.pitch, wantPitch, Math.min(1, turn)), -0.95, 0.95);
    e.roll = U.damp(e.roll, U.clamp(U.angleDelta(e.yaw, wantYaw) * 1.1, -1, 1), 5, dt);
    var f = U.forward(e.yaw, e.pitch, tmpV);
    var sp = e.speed * (speedMul || 1);
    e.vel.copy(f).multiplyScalar(sp);
    e.pos.addScaledVector(f, sp * dt);
    avoidGround(e, dt);
  }

  function avoidGround(e, dt) {
    var g = SB.World.groundAt(e.pos.x, e.pos.z) + 120;
    if (e.pos.y < g) { e.pitch = Math.min(0.8, e.pitch + dt * 2.2); e.pos.y += dt * 90; }
    if (e.pos.y > SB.World.MAX_Y + 300) e.pitch = Math.max(-0.6, e.pitch - dt * 1.4);
    var A = SB.World.ARENA + 700;
    if (Math.abs(e.pos.x) > A || Math.abs(e.pos.z) > A) {
      var toCenter = Math.atan2(-e.pos.x, -e.pos.z);
      e.yaw = U.angleLerp(e.yaw, toCenter, Math.min(1, dt * 1.2));
    }
  }

  function aimAt(e, from, target, lead) {
    var t = lead / 420;
    tmpV2.copy(target.pos).addScaledVector(target.fwd || tmpV.set(0, 0, 1), target.speed * t);
    return tmpV2.sub(from).normalize().clone();
  }

  /* ---------------- firing ---------------- */
  function tryFire(e, dt, player) {
    if (e.fireCd > 0) e.fireCd -= dt;
    if (e.burstLeft > 0) {
      e.burstCd -= dt;
      if (e.burstCd <= 0) {
        e.burstCd = 0.13;
        e.burstLeft--;
        var from = e.pos.clone().addScaledVector(U.forward(e.yaw, e.pitch, tmpV), e.radius * 0.9);
        var dir = aimAt(e, from, player, e.pos.distanceTo(player.pos));
        var spread = e.isBoss ? 0.04 : 0.035;
        dir.x += U.rand(-spread, spread); dir.y += U.rand(-spread, spread); dir.z += U.rand(-spread, spread);
        dir.normalize();
        SB.Combat.enemyFire(from, dir, e.def.bulletSpeed, e.def.damage);
        SB.Audio.sfx('enemyShot');
      }
      return;
    }
    if (e.fireCd <= 0 && e.state === 'ATTACK') {
      e.burstLeft = e.def.burst;
      e.burstCd = 0;
      e.fireCd = e.def.fireRate;
    }
  }

  /* ---------------- standard enemy AI ---------------- */
  function updateEnemy(e, dt, player) {
    e.stateT += dt;
    if (e.invuln > 0) e.invuln -= dt;

    var toP = tmpV.copy(player.pos).sub(e.pos);
    var dist = toP.length();
    var fwd = U.forward(e.yaw, e.pitch, tmpV2);

    switch (e.state) {
      case 'IDLE':
        if (dist < e.def.detect) e.setState('DETECT');
        break;

      case 'PATROL': {
        e.patrolAngle += dt * 0.35;
        var px = e.patrolCenter.x + Math.cos(e.patrolAngle) * e.patrolRadius;
        var pz = e.patrolCenter.z + Math.sin(e.patrolAngle) * e.patrolRadius;
        steerTo(e, tmpV.set(px, e.patrolCenter.y + Math.sin(e.patrolAngle * 2) * 60, pz), dt, 0.7);
        if (dist < e.def.detect) e.setState('DETECT');
        break;
      }

      case 'DETECT': {
        // turn to face the player before engaging
        steerTo(e, player.pos, dt, 0.8, 1.4);
        if (e.stateT > 0.7) e.setState('PURSUIT');
        break;
      }

      case 'PURSUIT': {
        // close to preferred range, slightly behind the player
        var behind = tmpV.copy(player.pos).addScaledVector(fwd, -e.def.prefer);
        // catch-up boost so slower drones can still close the gap
        var catchUp = U.clamp(dist / Math.max(e.def.prefer, 1), 1.0, 1.95);
        steerTo(e, behind, dt, catchUp);
        if (dist < e.def.range * 0.95 && fwd.dot(toP.clone().normalize()) > 0.86) {
          e.attackT = 0;
          e.setState('ATTACK');
        }
        if (dist < e.def.prefer * 0.35) e.setState('EVADE');
        if (e.hp < e.maxHp * 0.22 && e.def.evade > 0.5 && Math.random() < dt * 0.6) e.setState('RETREAT');
        break;
      }

      case 'ATTACK': {
        e.attackT += dt;
        // orbit the player at preferred range
        var side = e.evadeDir;
        var orbitPoint = tmpV.copy(player.pos)
          .addScaledVector(fwd, -e.def.prefer * 0.8)
          .add(new V3(Math.cos(e.yaw) * side * 220, 40, -Math.sin(e.yaw) * side * 220));
        steerTo(e, orbitPoint, dt, U.clamp(dist / Math.max(e.def.prefer, 1), 0.95, 1.6));
        // keep guns on target
        var wantYaw = Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z);
        e.yaw = U.angleLerp(e.yaw, wantYaw, Math.min(1, dt * 1.6));
        tryFire(e, dt, player);
        if (e.attackT > 3.6 || dist > e.def.range * 1.35) {
          e.evadeDir = -e.evadeDir;
          e.setState('EVADE');
        }
        break;
      }

      case 'EVADE': {
        // break away sideways then loop back
        var away = tmpV.copy(e.pos).sub(player.pos).normalize();
        var sideVec = new V3(-away.z, 0, away.x).multiplyScalar(e.evadeDir);
        var evadePoint = tmpV.copy(e.pos).addScaledVector(away, 300).addScaledVector(sideVec, 260);
        evadePoint.y += 60;
        steerTo(e, evadePoint, dt, 1.35);
        if (e.stateT > 2.2) e.setState('PURSUIT');
        break;
      }

      case 'RETREAT': {
        var away2 = tmpV.copy(e.pos).sub(player.pos).normalize().multiplyScalar(900).add(e.pos);
        away2.y += 250;
        steerTo(e, away2, dt, 1.25);
        if (e.stateT > 3.4) e.setState('PURSUIT');
        break;
      }
    }

    // per-type movement flavour
    if (e.def.ai === 'weave' && e.state !== 'DETECT') {
      e.yaw += Math.sin(E.time * 2.4 + e.wobblePhase) * 0.9 * dt;
      e.pitch += Math.sin(E.time * 1.7 + e.wobblePhase) * 0.35 * dt;
    } else if (e.def.ai === 'chase' && e.state === 'PURSUIT') {
      e.yaw += Math.sin(E.time * 1.2 + e.wobblePhase) * 0.25 * dt;
    }

    // ramming check
    if (player.alive && dist < e.radius + 14) {
      player.takeDamage(14, 'ram');
      e.hit(40, player.pos);
      SB.Combat.explode(e.pos, 1.0, 0xffb060);
    }

    e.sync();

    // spinning parts
    var sp = e.mesh.userData.spin;
    if (sp) for (var i = 0; i < sp.length; i++) sp[i].rotation.z += dt * 1.6;

    // engine glow pulse
    if (e.hitFlash > 0) e.hitFlash -= dt;
  }

  /* ---------------- boss AI ---------------- */
  function updateBoss(e, dt, player) {
    e.stateT += dt;
    if (e.invuln > 0) e.invuln -= dt;

    var frac = e.hp / e.maxHp;
    var phases = e.def.phases;
    var idx = 0;
    for (var i = 0; i < phases.length; i++) { if (frac > phases[i].hpAbove) { idx = i; break; } }
    if (idx !== e.phaseIdx) {
      e.phaseIdx = idx;
      e.invuln = 1.2;
      e.fireCd = 1.2;
      e.burstLeft = 0;
      SB.Audio.sfx('bossIntro');
      SB.Engine.shake(1.2, 0.8);
      if (E.mission && E.mission.onBossPhase) E.mission.onBossPhase(e, phases[idx].name);
    }
    var ph = phases[e.phaseIdx];

    var toP = tmpV.copy(player.pos).sub(e.pos);
    var dist = toP.length();

    // --- movement patterns ---
    var sp = e.def.speed * ph.speedMul;
    if (ph.move === 'orbit') {
      e.orbitAngle = (e.orbitAngle || 0) + dt * 0.42;
      var rad = 560;
      var px = player.pos.x + Math.cos(e.orbitAngle) * rad;
      var pz = player.pos.z + Math.sin(e.orbitAngle) * rad;
      steerTo(e, tmpV.set(px, player.pos.y + 120, pz), dt, 1.0, 1.3);
    } else if (ph.move === 'strafe') {
      e.strafeDir = e.strafeDir || 1;
      e.strafeT = (e.strafeT || 0) + dt;
      if (e.strafeT > 4) { e.strafeT = 0; e.strafeDir = -e.strafeDir; }
      var right = new V3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)).multiplyScalar(e.strafeDir * 420);
      steerTo(e, tmpV.copy(player.pos).add(right).add(new V3(0, 140, 0)), dt, 1.1, 1.4);
    } else { // charge
      e.chargeT += dt;
      if (e.chargeT < 2.2) {
        steerTo(e, tmpV.copy(player.pos).add(new V3(0, 200, 0)), dt, 0.8, 1.0);
      } else if (e.chargeT < 4.0) {
        steerTo(e, player.pos, dt, 2.3, 1.8);   // dash at the player
        if (dist < e.radius + 40) {
          player.takeDamage(18, 'ram');
          SB.Engine.shake(1.0, 0.4);
        }
      } else if (e.chargeT > 6.0) {
        e.chargeT = 0;
      } else {
        steerTo(e, tmpV.copy(player.pos).add(new V3(U.rand(-600, 600), 300, U.rand(-600, 600))), dt, 1.0, 1.2);
      }
    }

    // keep the boss roughly facing the player
    var wantYaw = Math.atan2(player.pos.x - e.pos.x, player.pos.z - e.pos.z);
    e.yaw = U.angleLerp(e.yaw, wantYaw, Math.min(1, dt * 0.9));
    e.pitch = U.damp(e.pitch, U.clamp((player.pos.y - e.pos.y) / Math.max(dist, 1) * 0.6, -0.4, 0.4), 1.2, dt);
    e.sync();

    // --- attacks ---
    if (e.invuln > 0) return;

    e.attackCd = (e.attackCd || 0) - dt;
    e.spiralAngle += dt * 2.6;

    var origin = e.pos.clone().addScaledVector(U.forward(e.yaw, e.pitch, tmpV), e.radius * 0.9);
    var aim = aimAt(e, origin, player, dist);
    var dmg = e.def.damage;

    if (e.attackCd <= 0) {
      if (ph.attack === 'cannon') {
        e.attackCd = 0.55;
        for (var b = 0; b < 3; b++) {
          var d1 = aim.clone();
          d1.x += U.rand(-0.03, 0.03); d1.y += U.rand(-0.03, 0.03);
          SB.Combat.enemyFire(origin, d1.normalize(), 520, dmg);
        }
        SB.Audio.sfx('enemyShot');
      } else if (ph.attack === 'spread') {
        e.attackCd = 0.9;
        for (var s = -2; s <= 2; s++) {
          var d2 = aim.clone().applyAxisAngle(new V3(0, 1, 0), s * 0.11);
          SB.Combat.enemyFire(origin, d2.normalize(), 460, dmg);
        }
        SB.Audio.sfx('enemyShot');
      } else if (ph.attack === 'ring') {
        e.attackCd = 1.15;
        var n = 18;
        for (var r = 0; r < n; r++) {
          var a = r / n * Math.PI * 2 + E.time;
          var d3 = new V3(Math.cos(a), 0.12, Math.sin(a)).normalize();
          SB.Combat.enemyFire(origin, d3, 380, dmg);
        }
        SB.Audio.sfx('enemyShot');
      } else if (ph.attack === 'spiral') {
        e.attackCd = 0.11;
        for (var k = 0; k < 3; k++) {
          var a2 = e.spiralAngle + k / 3 * Math.PI * 2;
          var d4 = new V3(Math.cos(a2), 0.1, Math.sin(a2)).normalize();
          SB.Combat.enemyFire(origin, d4, 420, dmg);
        }
      } else if (ph.attack === 'storm') {
        e.attackCd = 0.7;
        // ring + aimed shots + occasional missile salvo
        var n2 = 14;
        for (var q = 0; q < n2; q++) {
          var a3 = q / n2 * Math.PI * 2 + E.time * 1.5;
          SB.Combat.enemyFire(origin, new V3(Math.cos(a3), 0.08, Math.sin(a3)).normalize(), 400, dmg);
        }
        for (var w = 0; w < 2; w++) {
          var d5 = aim.clone();
          d5.x += U.rand(-0.02, 0.02); d5.y += U.rand(-0.02, 0.02);
          SB.Combat.enemyFire(origin, d5.normalize(), 560, dmg);
        }
        if (Math.random() < 0.4) SB.Audio.sfx('missile');
        SB.Audio.sfx('enemyShot');
      }
    }

    // --- summon adds ---
    if (ph.add) {
      e.addTimer -= dt;
      if (e.addTimer <= 0) {
        e.addTimer = ph.add.interval;
        var alive = E.list.filter(function (x) { return x.alive && !x.isBoss; }).length;
        if (alive < 5) {
          for (var c = 0; c < ph.add.max && c < 2; c++) {
            var ang = Math.random() * Math.PI * 2;
            var p = e.pos.clone().add(new V3(Math.cos(ang) * 220, U.rand(-60, 120), Math.sin(ang) * 220));
            E.spawn(ph.add.type, p, { yaw: e.yaw });
          }
          if (E.mission && E.mission.onBossSummon) E.mission.onBossSummon(ph.add.type);
        }
      }
    }

    // visual core pulse
    if (e.mesh.userData.core) {
      var cs = 1 + Math.sin(E.time * 6) * 0.08;
      e.mesh.userData.core.scale.setScalar(cs * 5 * (e.type === 'overlord' ? 1.45 : 1));
    }
    var spin = e.mesh.userData.spin;
    if (spin) for (var z = 0; z < spin.length; z++) spin[z].rotation.z += dt * (1.2 + z * 0.6) * (1 + e.phaseIdx * 0.6);
  }

  /* ---------------- manager ---------------- */
  E.spawn = function (type, pos, opts) {
    var e = new Enemy(type, pos, opts);
    E.list.push(e);
    if (e.isBoss) E.boss = e;
    return e;
  };

  E.spawnBoss = function (id, pos) {
    var e = E.spawn(id, pos, {});
    e.state = 'PATROL';
    e.addTimer = 5;
    return e;
  };

  E.update = function (dt, player) {
    E.time += dt;
    var i, e;
    for (i = E.list.length - 1; i >= 0; i--) {
      e = E.list[i];
      if (!e.alive) {
        if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh);
        if (E.boss === e) E.boss = null;
        E.list.splice(i, 1);
        continue;
      }
      if (e.isBoss) updateBoss(e, dt, player);
      else updateEnemy(e, dt, player);
    }
  };

  E.countAlive = function () {
    var n = 0;
    for (var i = 0; i < E.list.length; i++) if (E.list[i].alive && !E.list[i].isBoss) n++;
    return n;
  };

  E.nearestTo = function (pos, maxDist) {
    var best = null, bd = maxDist * maxDist;
    for (var i = 0; i < E.list.length; i++) {
      var e = E.list[i];
      if (!e.alive) continue;
      var d = e.pos.distanceToSquared(pos);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  };

  SB.Enemies = E;
})(window.SB = window.SB || {});
