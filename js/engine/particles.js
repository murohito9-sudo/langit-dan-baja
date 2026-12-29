/* ==========================================================================
   SKYBREAK: AIR COMBAT — engine/particles.js
   Pooled GPU point-sprite particles (fire/sparks + smoke) and shockwave sprites.
   Ported from the original game's shader particle system, rebuilt as a fixed pool.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;

  function ParticlePool(scene, capacity, additive) {
    this.cap = capacity;
    this.cursor = 0;
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.vel = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.grav = new Float32Array(capacity);
    this.drag = new Float32Array(capacity);
    this.baseSize = new Float32Array(capacity);

    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uScale: { value: window.innerHeight * 0.6 } },
      vertexShader: [
        'attribute vec3 aColor; attribute float aSize; attribute float aAlpha;',
        'varying vec3 vColor; varying float vAlpha; uniform float uScale;',
        'void main(){',
        '  vColor = aColor; vAlpha = aAlpha;',
        '  vec4 mv = modelViewMatrix * vec4(position,1.0);',
        '  gl_PointSize = aSize * uScale / max(-mv.z, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vColor; varying float vAlpha;',
        'void main(){',
        '  vec2 c = gl_PointCoord - 0.5;',
        '  float r = length(c) * 2.0;',
        '  if (r > 1.0) discard;',
        '  float a = (1.0 - r * r) * vAlpha;',
        '  gl_FragColor = vec4(vColor, a);',
        '}'
      ].join('\n')
    });

    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    scene.add(this.points);
    this.geo = g;
  }

  ParticlePool.prototype.emit = function (x, y, z, vx, vy, vz, r, g, b, size, life, gravity, drag) {
    var i = this.cursor;
    this.cursor = (this.cursor + 1) % this.cap;
    var i3 = i * 3;
    this.pos[i3] = x; this.pos[i3 + 1] = y; this.pos[i3 + 2] = z;
    this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
    this.col[i3] = r; this.col[i3 + 1] = g; this.col[i3 + 2] = b;
    this.baseSize[i] = size;
    this.size[i] = size;
    this.alpha[i] = 1;
    this.life[i] = life; this.maxLife[i] = life;
    this.grav[i] = gravity || 0;
    this.drag[i] = drag === undefined ? 1.2 : drag;
  };

  ParticlePool.prototype.update = function (dt) {
    var n = this.cap, pos = this.pos, vel = this.vel, life = this.life, maxLife = this.maxLife;
    var any = false;
    for (var i = 0; i < n; i++) {
      if (life[i] <= 0) { if (this.alpha[i] !== 0) { this.alpha[i] = 0; any = true; } continue; }
      life[i] -= dt;
      var i3 = i * 3;
      if (life[i] <= 0) { this.alpha[i] = 0; any = true; continue; }
      var d = Math.max(0, 1 - this.drag[i] * dt);
      vel[i3] *= d; vel[i3 + 1] *= d; vel[i3 + 2] *= d;
      vel[i3 + 1] -= this.grav[i] * dt;
      pos[i3] += vel[i3] * dt;
      pos[i3 + 1] += vel[i3 + 1] * dt;
      pos[i3 + 2] += vel[i3 + 2] * dt;
      var f = life[i] / maxLife[i];
      this.alpha[i] = f;
      this.size[i] = this.baseSize[i] * (0.4 + 0.6 * f);
      any = true;
    }
    if (any) {
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.aSize.needsUpdate = true;
      this.geo.attributes.aAlpha.needsUpdate = true;
      this.geo.attributes.aColor.needsUpdate = true;
    }
  };

  ParticlePool.prototype.setScale = function (h) { this.material.uniforms.uScale.value = h * 0.6; };
  ParticlePool.prototype.dispose = function () {
    if (this.points.parent) this.points.parent.remove(this.points);
    this.geo.dispose();
    this.material.dispose();
  };

  /* ---------------- shockwave sprite pool ---------------- */
  function ShockwavePool(scene, count) {
    this.items = [];
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    var ctx = canvas.getContext('2d');
    var grd = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,200,120,0.75)');
    grd.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(canvas);
    this.tex = tex;

    for (var i = 0; i < count; i++) {
      var mat = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
      var sp = new THREE.Sprite(mat);
      sp.visible = false;
      scene.add(sp);
      this.items.push({ sprite: sp, t: 0, dur: 0, size: 1 });
    }
    this.cursor = 0;
  }
  ShockwavePool.prototype.spawn = function (x, y, z, size, dur, color) {
    var it = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    it.sprite.position.set(x, y, z);
    it.sprite.material.color.setHex(color === undefined ? 0xffffff : color);
    it.sprite.visible = true;
    it.t = 0; it.dur = dur || 0.35; it.size = size;
    it.sprite.scale.setScalar(size * 0.4);
    return it;
  };
  ShockwavePool.prototype.update = function (dt, camera) {
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      if (!it.sprite.visible) continue;
      it.t += dt;
      var f = it.t / it.dur;
      if (f >= 1) { it.sprite.visible = false; it.sprite.material.opacity = 0; continue; }
      it.sprite.scale.setScalar(it.size * (0.4 + f * 1.1));
      it.sprite.material.opacity = (1 - f) * 0.95;
    }
  };
  ShockwavePool.prototype.dispose = function () {
    this.items.forEach(function (it) { if (it.sprite.parent) it.sprite.parent.remove(it.sprite); it.sprite.material.dispose(); });
    this.tex.dispose();
  };

  SB.Particles = {
    fire: null, smoke: null, shock: null,
    init: function (scene, quality) {
      var cap = quality === 'LOW' ? 500 : quality === 'MEDIUM' ? 900 : quality === 'HIGH' ? 1400 : 2000;
      this.fire = new ParticlePool(scene, cap, true);
      this.smoke = new ParticlePool(scene, Math.floor(cap * 0.6), false);
      this.shock = new ShockwavePool(scene, 14);
      return this;
    },
    dispose: function () {
      if (this.fire) this.fire.dispose();
      if (this.smoke) this.smoke.dispose();
      if (this.shock) this.shock.dispose();
      this.fire = this.smoke = this.shock = null;
    },
    update: function (dt, camera) {
      if (!this.fire) return;
      this.fire.update(dt); this.smoke.update(dt); this.shock.update(dt, camera);
    },
    resize: function (h) { if (this.fire) { this.fire.setScale(h); this.smoke.setScale(h); } },

    /* --- convenience emitters --- */
    explosion: function (pos, scale, color) {
      if (!this.fire) return;
      var n = Math.round(16 * scale);
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI - Math.PI / 2, s = U.rand(12, 55) * scale;
        this.fire.emit(pos.x, pos.y, pos.z,
          Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 6, Math.sin(a) * Math.cos(e) * s,
          1, U.rand(0.45, 0.85), U.rand(0.1, 0.35), U.rand(9, 20) * scale, U.rand(0.35, 0.8), 4, 1.6);
      }
      for (var j = 0; j < Math.round(8 * scale); j++) {
        this.smoke.emit(pos.x + U.rand(-6, 6), pos.y + U.rand(-6, 6), pos.z + U.rand(-6, 6),
          U.rand(-8, 8), U.rand(2, 10), U.rand(-8, 8), 0.25, 0.25, 0.28, U.rand(12, 24) * scale, U.rand(1.2, 2.4), -1, 0.8);
      }
      if (this.shock) this.shock.spawn(pos.x, pos.y, pos.z, 60 * scale, 0.45, color === undefined ? 0xffb060 : color);
    },
    hitSpark: function (pos, color) {
      if (!this.fire) return;
      for (var i = 0; i < 6; i++) {
        this.fire.emit(pos.x, pos.y, pos.z, U.rand(-30, 30), U.rand(-30, 30), U.rand(-30, 30),
          1, 0.85, 0.5, U.rand(3, 6), U.rand(0.15, 0.35), 2, 2);
      }
      if (this.shock) this.shock.spawn(pos.x, pos.y, pos.z, 16, 0.18, color === undefined ? 0xffd27a : color);
    },
    contrail: function (pos, strength) {
      if (!this.smoke) return;
      var c = 0.5 + (strength - 0.75) * 0.25;
      this.smoke.emit(pos.x, pos.y, pos.z, U.rand(-1.2, 1.2), U.rand(-0.8, 1.2), U.rand(-1.2, 1.2),
        c, c, c * 1.06, 0.75 + strength * 0.5, 0.8, -0.5, 0.7);
    },
    trail: function (pos, color, size) {
      if (!this.fire) return;
      this.fire.emit(pos.x, pos.y, pos.z, U.rand(-2, 2), U.rand(-2, 2), U.rand(-2, 2),
        color ? color[0] : 0.55, color ? color[1] : 0.8, color ? color[2] : 1, size || 4, 0.3, 0, 1.2);
    }
  };
})(window.SB = window.SB || {});
