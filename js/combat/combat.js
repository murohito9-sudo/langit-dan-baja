/* ==========================================================================
   SKYBREAK: AIR COMBAT — combat/combat.js
   Pooled arcade projectiles, homing missiles, rail shot, pulse, explosions,
   target locking and collision checks.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U, V3 = THREE.Vector3;

  var C = {
    scene: null,
    pBullets: [], eBullets: [], missiles: [], rails: [],
    target: null,
    MAX_P: 120, MAX_E: 90, MAX_M: 14, MAX_R: 4,
    bulletGeo: null, pMat: null, eMat: null,
    tmp: new V3(), tmp2: new V3()
  };

  function makeBulletPool(n, mat, geo) {
    var arr = [];
    for (var i = 0; i < n; i++) {
      var m = new THREE.Mesh(geo, mat);
      m.visible = false;
      m.frustumCulled = false;
      C.scene.add(m);
      arr.push({ mesh: m, active: false, pos: new V3(), vel: new V3(), life: 0, damage: 0, radius: 2 });
    }
    return arr;
  }

  C.init = function (scene) {
    C.dispose();
    C.scene = scene;
    C.bulletGeo = new THREE.CylinderGeometry(0.22, 0.22, 8, 6, 1).rotateX(Math.PI / 2);
    C.pMat = new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    C.eMat = new THREE.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

    C.pBullets = makeBulletPool(C.MAX_P, C.pMat, C.bulletGeo);
    C.eBullets = makeBulletPool(C.MAX_E, C.eMat, C.bulletGeo);

    // missiles
    C.missiles = [];
    var mGeo = new THREE.ConeGeometry(0.6, 3.2, 8).rotateX(Math.PI / 2);
    var mMat = new THREE.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false });
    for (var i = 0; i < C.MAX_M; i++) {
      var m = new THREE.Mesh(mGeo, mMat);
      m.visible = false;
      m.frustumCulled = false;
      C.scene.add(m);
      C.missiles.push({ mesh: m, active: false, pos: new V3(), dir: new V3(0, 0, 1), target: null, life: 0, damage: 0, speed: 300 });
    }

    // rail beams
    C.rails = [];
    var rGeo = new THREE.CylinderGeometry(1.6, 1.6, 1, 8, 1, true).rotateX(Math.PI / 2);
    for (var j = 0; j < C.MAX_R; j++) {
      var rm = new THREE.Mesh(rGeo, new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      rm.visible = false;
      rm.frustumCulled = false;
      C.scene.add(rm);
      C.rails.push({ mesh: rm, life: 0, dur: 0.25 });
    }
    C.target = null;
  };

  C.reset = function () {
    C.pBullets.concat(C.eBullets).forEach(function (b) { b.active = false; b.mesh.visible = false; });
    C.missiles.forEach(function (m) { m.active = false; m.mesh.visible = false; });
    C.rails.forEach(function (r) { r.life = 0; r.mesh.visible = false; });
    C.target = null;
  };

  C.dispose = function () {
    var all = C.pBullets.concat(C.eBullets);
    all.forEach(function (b) { if (b.mesh.parent) b.mesh.parent.remove(b.mesh); });
    C.missiles.forEach(function (m) { if (m.mesh.parent) m.mesh.parent.remove(m.mesh); m.mesh.material.dispose(); });
    C.rails.forEach(function (r) { if (r.mesh.parent) r.mesh.parent.remove(r.mesh); r.mesh.material.dispose(); });
    if (C.bulletGeo) C.bulletGeo.dispose();
    if (C.pMat) C.pMat.dispose();
    if (C.eMat) C.eMat.dispose();
    C.pBullets = []; C.eBullets = []; C.missiles = []; C.rails = [];
    C.scene = null;
  };

  /* ---------- spawn helpers ---------- */
  function spawnBullet(pool, pos, dir, speed, damage, life, radius) {
    for (var i = 0; i < pool.length; i++) {
      var b = pool[i];
      if (b.active) continue;
      b.active = true;
      b.pos.copy(pos);
      b.vel.copy(dir).multiplyScalar(speed);
      b.life = life;
      b.damage = damage;
      b.radius = radius || 2;
      b.mesh.position.copy(pos);
      b.mesh.visible = true;
      C.tmp.copy(pos).add(dir);
      b.mesh.lookAt(C.tmp);
      return b;
    }
    return null;
  }

  /* Player cannon: two alternating wing guns aimed with a small lead assist. */
  var gunSide = 1;
  C.playerFire = function (player) {
    var fwd = player.forwardVec().clone();
    var origin = player.pos.clone();
    var dir = fwd.clone();
    var t = C.target;
    if (t && t.alive) {
      // lead the target: simple first-order prediction
      var d = origin.distanceTo(t.pos);
      var tt = d / 620;
      var aim = C.tmp.copy(t.pos).addScaledVector(t.vel, tt).sub(origin).normalize();
      dir.lerp(aim, 0.55).normalize();
    }
    var right = C.tmp2.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    gunSide = -gunSide;
    origin.addScaledVector(right, gunSide * 6.5).addScaledVector(fwd, 4);
    var dmg = 8 * player.dmgMul;
    spawnBullet(C.pBullets, origin, dir, 720, dmg, 1.6, 2.2);
    SB.Audio.sfx('shot');
  };

  C.enemyFire = function (from, dir, speed, damage) {
    spawnBullet(C.eBullets, from, dir, speed, damage, 2.6, 3.2);
  };

  C.fireMissiles = function (pos, dir, target, count, damage) {
    var spawned = 0;
    for (var i = 0; i < C.missiles.length && spawned < count; i++) {
      var m = C.missiles[i];
      if (m.active) continue;
      m.active = true;
      m.pos.copy(pos);
      m.dir.copy(dir);
      m.dir.x += U.rand(-0.35, 0.35);
      m.dir.y += U.rand(-0.25, 0.25);
      m.dir.z += U.rand(-0.35, 0.35);
      m.dir.normalize();
      m.target = target;
      m.life = 5;
      m.damage = damage;
      m.speed = 260;
      m.mesh.visible = true;
      m.mesh.position.copy(pos);
      spawned++;
    }
    return spawned;
  };

  C.fireRail = function (pos, dir, damage) {
    var r = C.rails[0];
    for (var i = 0; i < C.rails.length; i++) { if (C.rails[i].life <= 0) { r = C.rails[i]; break; } }
    r.life = 0.28; r.dur = 0.28;
    var len = 2600;
    r.mesh.visible = true;
    r.mesh.position.copy(pos).addScaledVector(dir, len / 2);
    r.mesh.scale.set(1, 1, len);
    C.tmp.copy(pos).add(dir);
    r.mesh.lookAt(C.tmp);
    // damage every enemy close to the beam
    var list = SB.Enemies.list;
    for (var j = 0; j < list.length; j++) {
      var e = list[j];
      if (!e.alive) continue;
      var rel = C.tmp.copy(e.pos).sub(pos);
      var along = rel.dot(dir);
      if (along < 0 || along > len) continue;
      var perp = rel.addScaledVector(dir, -along).length();
      if (perp < e.radius + 30) e.hit(damage, pos);
    }
    SB.Engine.shake(0.7, 0.3);
  };

  C.pulse = function (pos, radius, damage) {
    SB.Particles.shock.spawn(pos.x, pos.y, pos.z, radius * 1.4, 0.6, 0x8fd4ff);
    var list = SB.Enemies.list;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e.alive) continue;
      var d = e.pos.distanceTo(pos);
      if (d < radius) e.hit(damage * (1 - d / radius * 0.5), pos);
    }
    SB.Engine.shake(0.8, 0.35);
  };

  C.explode = function (pos, scale, color, big) {
    scale = scale || 1;
    SB.Particles.explosion(pos, scale, color);
    SB.Audio.sfx(big ? 'bigExplosion' : 'explosion');
    SB.Engine.shake(0.6 * scale, 0.3);
  };

  /* ---------- target selection ---------- */
  C.findTarget = function (player, enemies) {
    var best = null, bestScore = Infinity;
    var fwd = player.forwardVec();
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.alive) continue;
      var to = C.tmp.copy(e.pos).sub(player.pos);
      var dist = to.length();
      if (dist > 2200) continue;
      to.divideScalar(dist);
      var dot = to.dot(fwd);
      if (dot < 0.55) continue;              // ~57° cone
      var score = dist * (1.6 - dot);
      if (score < bestScore) { bestScore = score; best = e; }
    }
    C.target = best;
    return best;
  };

  /* ---------- per-frame update ---------- */
  C.update = function (dt, player) {
    var i, b;
    // player bullets
    for (i = 0; i < C.pBullets.length; i++) {
      b = C.pBullets[i];
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }
      b.pos.addScaledVector(b.vel, dt);
      b.mesh.position.copy(b.pos);
      // hit test
      var hit = false;
      var list = SB.Enemies.list;
      for (var j = 0; j < list.length; j++) {
        var e = list[j];
        if (!e.alive) continue;
        if (b.pos.distanceToSquared(e.pos) < (e.radius + b.radius) * (e.radius + b.radius)) {
          e.hit(b.damage, b.pos);
          SB.Particles.hitSpark(b.pos, 0xffd27a);
          SB.Audio.sfx('hit');
          hit = true;
          break;
        }
      }
      if (hit) { b.active = false; b.mesh.visible = false; }
    }

    // enemy bullets
    for (i = 0; i < C.eBullets.length; i++) {
      b = C.eBullets[i];
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }
      b.pos.addScaledVector(b.vel, dt);
      b.mesh.position.copy(b.pos);
      if (player.alive && b.pos.distanceToSquared(player.pos) < 81) {
        var dealt = player.takeDamage(b.damage, 'bullet');
        if (dealt > 0) {
          SB.Particles.hitSpark(b.pos, 0xff8a5a);
          SB.Audio.sfx('hit');
          b.active = false; b.mesh.visible = false;
        }
      }
    }

    // missiles
    for (i = 0; i < C.missiles.length; i++) {
      var m = C.missiles[i];
      if (!m.active) continue;
      m.life -= dt;
      if (m.life <= 0) { m.active = false; m.mesh.visible = false; continue; }
      if (m.target && !m.target.alive) m.target = SB.Enemies.nearestTo(m.pos, 1400);
      if (m.target) {
        var want = C.tmp.copy(m.target.pos).sub(m.pos).normalize();
        var turn = Math.min(1, dt * 3.2);
        m.dir.lerp(want, turn).normalize();
      }
      m.speed = Math.min(520, m.speed + 420 * dt);
      m.pos.addScaledVector(m.dir, m.speed * dt);
      m.mesh.position.copy(m.pos);
      C.tmp.copy(m.pos).add(m.dir);
      m.mesh.lookAt(C.tmp);
      if (Math.random() < 0.6) SB.Particles.trail(m.pos, [1, 0.7, 0.4], 5);
      // hit
      var list2 = SB.Enemies.list;
      for (var k = 0; k < list2.length; k++) {
        var e2 = list2[k];
        if (!e2.alive) continue;
        if (m.pos.distanceToSquared(e2.pos) < (e2.radius + 12) * (e2.radius + 12)) {
          e2.hit(m.damage, m.pos);
          C.explode(m.pos, 0.8, 0xffb060);
          m.active = false; m.mesh.visible = false;
          break;
        }
      }
    }

    // rail fade
    for (i = 0; i < C.rails.length; i++) {
      var r = C.rails[i];
      if (r.life <= 0) continue;
      r.life -= dt;
      r.mesh.material.opacity = Math.max(0, r.life / r.dur) * 0.9;
      if (r.life <= 0) r.mesh.visible = false;
    }
  };

  SB.Combat = C;
})(window.SB = window.SB || {});
