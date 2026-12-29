/* ==========================================================================
   SKYBREAK: AIR COMBAT — engine/sky.js
   Sky dome shader, cloud sprites, rain/snow and lightning.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;

  var Sky = { group: null, dome: null, clouds: [], env: null, rain: null, snow: null, flash: 0, lightTimer: 6, lightningOn: false };

  var domeVS = [
    'varying vec3 vDir;',
    'void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'
  ].join('\n');

  var domeFS = [
    'uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uSunColor; uniform vec3 uSunDir;',
    'uniform float uSunSize; uniform float uStars; uniform float uFlash; uniform float uTime;',
    'varying vec3 vDir;',
    'float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }',
    'void main(){',
    '  vec3 d = normalize(vDir);',
    '  float h = clamp(d.y, 0.0, 1.0);',
    '  vec3 col = mix(uBottom, uTop, pow(h, 0.55));',
    '  float sd = max(dot(d, normalize(uSunDir)), 0.0);',
    '  col += uSunColor * pow(sd, 220.0 / max(uSunSize * 40.0, 1.0)) * 1.6;',
    '  col += uSunColor * pow(sd, 10.0) * 0.22;',
    '  if (uStars > 0.01 && d.y > 0.02) {',
    '    vec3 cell = floor(d * 320.0);',
    '    float s = hash(cell);',
    '    float tw = 0.6 + 0.4 * sin(uTime * 2.0 + s * 40.0);',
    '    float star = step(0.9965, s) * tw;',
    '    col += vec3(star) * uStars * 1.4;',
    '  }',
    '  col += vec3(0.65, 0.75, 1.0) * uFlash;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function cloudTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var g = c.getContext('2d');
    for (var i = 0; i < 26; i++) {
      var x = 64 + U.rand(-34, 34), y = 64 + U.rand(-22, 22), r = U.rand(14, 30);
      var grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(255,255,255,0.5)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    var t = new THREE.CanvasTexture(c);
    return t;
  }

  Sky.build = function (scene, env) {
    Sky.dispose();
    Sky.env = env;
    var group = new THREE.Group();
    scene.add(group);
    Sky.group = group;

    var domeGeo = new THREE.SphereGeometry(9000, 32, 20);
    var domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(env.skyTop) },
        uBottom: { value: new THREE.Color(env.skyBottom) },
        uSunColor: { value: new THREE.Color(env.sunColor) },
        uSunDir: { value: new THREE.Vector3().fromArray(env.sunDir).normalize() },
        uSunSize: { value: env.sunSize || 0.04 },
        uStars: { value: env.stars || 0 },
        uFlash: { value: 0 },
        uTime: { value: 0 }
      },
      vertexShader: domeVS, fragmentShader: domeFS
    });
    var dome = new THREE.Mesh(domeGeo, domeMat);
    dome.frustumCulled = false;
    group.add(dome);
    Sky.dome = dome;

    // ---- clouds ----
    var tex = cloudTexture();
    Sky.cloudTex = tex;
    Sky.clouds = [];
    var n = env.clouds || 60;
    var wind = env.weather && env.weather.rain ? 60 : 18;
    for (var i = 0; i < n; i++) {
      var mat = new THREE.SpriteMaterial({
        map: tex, transparent: true, depthWrite: false, opacity: (env.cloudOpacity || 0.8) * U.rand(0.55, 1),
        color: new THREE.Color(env.cloudColor || 0xffffff), fog: true
      });
      var sp = new THREE.Sprite(mat);
      var ang = Math.random() * Math.PI * 2;
      var rad = U.rand(300, 5200);
      var sc = U.rand(700, 2200);
      sp.position.set(Math.cos(ang) * rad, U.rand(350, 2200), Math.sin(ang) * rad);
      sp.scale.set(sc, sc * U.rand(0.45, 0.7), 1);
      sp.userData.drift = wind * U.rand(0.5, 1.4);
      group.add(sp);
      Sky.clouds.push(sp);
    }

    // ---- precipitation ----
    Sky.lightningOn = !!(env.weather && env.weather.lightning);
    Sky.flash = 0;
    Sky.lightTimer = U.rand(4, 10);
    Sky.rain = null; Sky.snow = null;

    if (env.weather && env.weather.rain > 0) Sky.rain = makePrecip(1400, 0x9fc6e0, 3.2, 900, 0.55, 'rain');
    if (env.weather && env.weather.snow > 0) Sky.snow = makePrecip(900, 0xffffff, 5.5, 60, 0.85, 'snow');

    return group;
  };

  function makePrecip(count, color, size, speed, opacity, kind) {
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(count * 3);
    var spd = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      pos[i * 3] = U.rand(-1400, 1400);
      pos[i * 3 + 1] = U.rand(0, 1200);
      pos[i * 3 + 2] = U.rand(-1400, 1400);
      spd[i] = speed * U.rand(0.7, 1.4);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({
      color: color, size: size, sizeAttenuation: true, transparent: true, opacity: opacity,
      depthWrite: false, fog: true
    });
    var pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.userData = { pos: pos, spd: spd, count: count, kind: kind, geo: geo, mat: mat };
    return pts;
  }

  Sky.update = function (dt, t, camPos) {
    if (!Sky.group) return;
    Sky.dome.material.uniforms.uTime.value = t;
    Sky.dome.position.copy(camPos);

    // clouds drift and wrap around the arena
    for (var i = 0; i < Sky.clouds.length; i++) {
      var c = Sky.clouds[i];
      c.position.x += c.userData.drift * dt;
      if (c.position.x > 5600) c.position.x = -5600;
    }

    // precipitation follows the camera and wraps
    [Sky.rain, Sky.snow].forEach(function (pts) {
      if (!pts) return;
      var d = pts.userData, p = d.pos;
      for (var i = 0; i < d.count; i++) {
        var i3 = i * 3;
        p[i3 + 1] -= d.spd[i] * dt;
        if (d.kind === 'rain') p[i3] -= 40 * dt;
        if (p[i3 + 1] < 0) { p[i3 + 1] = 1200; p[i3] = camPos.x + U.rand(-1400, 1400); p[i3 + 2] = camPos.z + U.rand(-1400, 1400); }
        // keep the volume centred on the camera
        if (p[i3] - camPos.x > 1400) p[i3] -= 2800; else if (p[i3] - camPos.x < -1400) p[i3] += 2800;
        if (p[i3 + 2] - camPos.z > 1400) p[i3 + 2] -= 2800; else if (p[i3 + 2] - camPos.z < -1400) p[i3 + 2] += 2800;
      }
      d.geo.attributes.position.needsUpdate = true;
      pts.position.y = 0;
    });

    // lightning
    if (Sky.lightningOn) {
      Sky.lightTimer -= dt;
      if (Sky.lightTimer <= 0) {
        Sky.lightTimer = U.rand(5, 14);
        Sky.flash = 1;
        if (SB.Audio) SB.Audio.sfx('thunder');
      }
    }
    if (Sky.flash > 0) {
      Sky.flash = Math.max(0, Sky.flash - dt * 2.6);
      var f = Sky.flash * Sky.flash;
      Sky.dome.material.uniforms.uFlash.value = f * 0.85;
      if (SB.Engine && SB.Engine.hemi) SB.Engine.hemi.intensity = SB.Engine.baseHemi + f * 1.6;
    }
  };

  Sky.dispose = function () {
    if (!Sky.group) return;
    Sky.group.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map && o.material.map !== Sky.cloudTex) o.material.map.dispose();
        o.material.dispose();
      }
    });
    if (Sky.cloudTex) { Sky.cloudTex.dispose(); Sky.cloudTex = null; }
    if (Sky.group.parent) Sky.group.parent.remove(Sky.group);
    Sky.group = null; Sky.dome = null; Sky.clouds = []; Sky.rain = null; Sky.snow = null;
  };

  SB.Sky = Sky;
})(window.SB = window.SB || {});
