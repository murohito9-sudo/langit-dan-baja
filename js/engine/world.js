/* ==========================================================================
   SKYBREAK: AIR COMBAT — engine/world.js
   Procedural environments: terrain, water, cities, airbase, sky fortress, arena.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;

  var W = {
    group: null, env: null, h: null, water: null, extras: [], owned: [], ARENA: 4000,
    MIN_Y: 70, MAX_Y: 2800
  };

  W.groundAt = function (x, z) {
    return W.h ? W.h(x, z) : 0;
  };

  function makeHeightFn(type, env) {
    var amp = env.terrainAmp || 300;
    switch (type) {
      case 'ocean':
        return function (x, z) {
          var n = U.fbm(x * 0.00042 + 3.1, z * 0.00042 + 7.7, 4);
          var h = (n - 0.58) * amp * 3.2;
          return h > 0 ? Math.min(h, 520) : 0;
        };
      case 'mountain':
      case 'night':
        return function (x, z) {
          var n = U.fbm(x * 0.00028 + 1.3, z * 0.00028 + 2.9, 5);
          var ridge = Math.abs(U.fbm(x * 0.0007, z * 0.0007, 3) - 0.5) * 2;
          return (n - 0.32) * amp * 2.1 + ridge * amp * 0.4;
        };
      case 'snow':
        return function (x, z) {
          var n = U.fbm(x * 0.0003 + 5.1, z * 0.0003 + 1.7, 5);
          return (n - 0.34) * amp * 2.2;
        };
      case 'desert':
        return function (x, z) {
          var n = U.fbm(x * 0.00035 + 9.2, z * 0.00035 + 4.4, 4);
          var dune = Math.sin(x * 0.0022 + z * 0.0011) * 0.5 + 0.5;
          return (n - 0.4) * amp * 1.8 + dune * 90;
        };
      case 'city':
        return function (x, z) {
          var n = U.fbm(x * 0.0004, z * 0.0004, 3);
          return (n - 0.5) * 60;
        };
      case 'airbase':
        return function (x, z) {
          var d = Math.hypot(x, z);
          if (d < 900) return 4;
          return (U.fbm(x * 0.0004 + 2, z * 0.0004 + 5, 3) - 0.45) * 160;
        };
      case 'skyfortress':
        return function () { return -600; };
      case 'arena':
        return function (x, z) {
          var d = Math.hypot(x, z);
          var n = U.fbm(x * 0.0005 + 4, z * 0.0005 + 8, 4);
          return (n - 0.4) * amp * 1.6 + Math.max(0, 900 - d) * 0.12;
        };
      default:
        return function () { return 0; };
    }
  }

  function buildTerrain(scene, env) {
    var type = env.terrain;
    if (type === 'skyfortress') return null;
    var seg = SB.Engine.terrainSegments || 110;
    var size = 16000;
    var geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    var colors = new Float32Array(pos.count * 3);
    var ground = new THREE.Color(env.groundColor || 0x4a5c46);
    var rock = new THREE.Color(env.rockColor || 0x6a6f73);
    var snow = new THREE.Color(0xe8f1f7);
    var sand = new THREE.Color(0xd9c08a);
    var c = new THREE.Color();
    var maxH = -Infinity;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i);
      var h = W.h(x, z);
      if (h > maxH) maxH = h;
      pos.setY(i, h);
    }
    var amp = Math.max(1, maxH);
    for (var j = 0; j < pos.count; j++) {
      var y = pos.getY(j);
      var f = U.clamp(y / amp, 0, 1);
      if (type === 'snow') c.copy(rock).lerp(snow, U.clamp(f * 2.2, 0, 1));
      else if (type === 'desert') c.copy(sand).lerp(rock, U.clamp((f - 0.45) * 2, 0, 1));
      else if (type === 'ocean') c.copy(sand).lerp(ground, U.clamp(f * 1.6, 0, 1));
      else if (type === 'arena') c.copy(rock).lerp(new THREE.Color(0x6a2a2a), U.clamp(f * 1.5, 0, 1));
      else if (type === 'night') c.copy(ground).lerp(rock, U.clamp(f * 1.8, 0, 1));
      else c.copy(ground).lerp(rock, U.clamp(f * 1.7, 0, 1));
      colors[j * 3] = c.r; colors[j * 3 + 1] = c.g; colors[j * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    var mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.02 });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = false;
    scene.add(mesh);
    W.owned.push(mesh);
    return mesh;
  }

  function noiseTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var g = c.getContext('2d');
    var img = g.createImageData(128, 128);
    for (var y = 0; y < 128; y++) for (var x = 0; x < 128; x++) {
      var v = 128 + (U.fbm(x / 14, y / 14, 3) - 0.5) * 220;
      var i = (y * 128 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 40);
    return t;
  }

  function buildWater(scene, env) {
    if (!env.waterColor) return null;
    var geo = new THREE.PlaneGeometry(30000, 30000, 1, 1);
    geo.rotateX(-Math.PI / 2);
    var nt = noiseTexture();
    var mat = new THREE.MeshStandardMaterial({
      color: env.waterColor, metalness: 0.85, roughness: 0.18,
      transparent: true, opacity: 0.92, normalMap: nt
    });
    mat.normalScale.set(0.6, 0.6);
    var m = new THREE.Mesh(geo, mat);
    m.position.y = 0;
    scene.add(m);
    W.owned.push(m);
    W.water = m;
    return m;
  }

  function buildCity(scene) {
    var n = SB.Engine.quality === 'LOW' ? 90 : SB.Engine.quality === 'MEDIUM' ? 160 : 260;
    var geo = new THREE.BoxGeometry(1, 1, 1);
    var mat = new THREE.MeshStandardMaterial({ color: 0x2b3946, roughness: 0.55, metalness: 0.45, emissive: 0x18324a, emissiveIntensity: 0.55 });
    var inst = new THREE.InstancedMesh(geo, mat, n);
    var m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = U.rand(500, 3200);
      var x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
      var h = U.rand(120, 620) * (1 - rad / 4200);
      var w = U.rand(50, 110);
      p.set(x, W.groundAt(x, z) + h / 2, z);
      s.set(w, h, w * U.rand(0.8, 1.3));
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), U.rand(0, Math.PI));
      m.compose(p, q, s);
      inst.setMatrixAt(i, m);
    }
    inst.instanceMatrix.needsUpdate = true;
    scene.add(inst);
    W.extras.push(inst); W.owned.push(inst);
    return inst;
  }

  function buildAirbase(scene) {
    var g = new THREE.Group();
    var asphalt = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.85, metalness: 0.1 });
    var metal = new THREE.MeshStandardMaterial({ color: 0x59636e, roughness: 0.45, metalness: 0.7 });
    var glow = new THREE.MeshBasicMaterial({ color: 0xffb84d });

    var runway = new THREE.Mesh(new THREE.BoxGeometry(220, 2, 1500), asphalt);
    runway.position.set(0, 5, 0);
    g.add(runway);

    // runway edge lights
    for (var i = -7; i <= 7; i++) {
      for (var s = -1; s <= 1; s += 2) {
        var l = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), glow);
        l.position.set(s * 112, 8, i * 100);
        g.add(l);
      }
    }
    // hangars
    for (var h = 0; h < 3; h++) {
      var hx = -420 - h * 150, hz = -260 + h * 260;
      var body = new THREE.Mesh(new THREE.BoxGeometry(120, 60, 150), metal);
      body.position.set(hx, 35, hz);
      g.add(body);
      var roof = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 150, 12, 1, false, 0, Math.PI), metal);
      roof.rotation.z = Math.PI / 2;
      roof.rotation.y = Math.PI / 2;
      roof.position.set(hx, 65, hz);
      roof.scale.set(1, 1, 0.55);
      g.add(roof);
    }
    // control tower
    var tower = new THREE.Mesh(new THREE.BoxGeometry(46, 190, 46), metal);
    tower.position.set(360, 100, -120);
    g.add(tower);
    var cab = new THREE.Mesh(new THREE.CylinderGeometry(42, 34, 34, 10), new THREE.MeshStandardMaterial({ color: 0x1d2b38, emissive: 0x2f6f9a, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.6 }));
    cab.position.set(360, 212, -120);
    g.add(cab);
    // radar dish
    var dish = new THREE.Mesh(new THREE.SphereGeometry(34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), metal);
    dish.position.set(-140, 120, 420);
    dish.rotation.x = Math.PI;
    g.add(dish);
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 120, 8), metal);
    mast.position.set(-140, 60, 420);
    g.add(mast);

    scene.add(g);
    W.extras.push(g); W.owned.push(g);
    return g;
  }

  function buildSkyFortress(scene) {
    var g = new THREE.Group();
    var hull = new THREE.MeshStandardMaterial({ color: 0x2c3b4c, roughness: 0.5, metalness: 0.7 });
    var glow = new THREE.MeshBasicMaterial({ color: 0xff8a4a });
    for (var i = 0; i < 9; i++) {
      var ang = i / 9 * Math.PI * 2;
      var rad = U.rand(900, 2600);
      var y = U.rand(300, 1400);
      var plat = new THREE.Mesh(new THREE.BoxGeometry(U.rand(260, 520), U.rand(40, 80), U.rand(260, 520)), hull);
      plat.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      plat.rotation.y = U.rand(0, Math.PI);
      g.add(plat);
      var spire = new THREE.Mesh(new THREE.ConeGeometry(40, U.rand(180, 420), 6), hull);
      spire.position.set(plat.position.x, y + 180, plat.position.z);
      g.add(spire);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(90, 8, 6, 20), glow);
      ring.position.set(plat.position.x, y - 60, plat.position.z);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
    }
    scene.add(g);
    W.extras.push(g); W.owned.push(g);
    return g;
  }

  function buildArena(scene) {
    var g = new THREE.Group();
    var rock = new THREE.MeshStandardMaterial({ color: 0x3a1c1c, roughness: 0.8, metalness: 0.2, emissive: 0x3a0c0c, emissiveIntensity: 0.4 });
    var glow = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
    for (var i = 0; i < 12; i++) {
      var ang = i / 12 * Math.PI * 2;
      var rad = 2100;
      var mono = new THREE.Mesh(new THREE.BoxGeometry(180, U.rand(700, 1400), 180), rock);
      mono.position.set(Math.cos(ang) * rad, 600, Math.sin(ang) * rad);
      mono.rotation.y = ang;
      g.add(mono);
      var tip = new THREE.Mesh(new THREE.OctahedronGeometry(60), glow);
      tip.position.set(mono.position.x, mono.position.y + 500, mono.position.z);
      g.add(tip);
    }
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1500, 30, 8, 48), rock);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1600;
    g.add(ring);
    scene.add(g);
    W.extras.push(g); W.owned.push(g);
    return g;
  }

  W.build = function (scene, envId) {
    W.dispose();
    var env = SB.DATA.ENVIRONMENTS[envId];
    W.env = env;
    W.h = makeHeightFn(env.terrain, env);
    var group = new THREE.Group();
    scene.add(group);
    W.group = group;

    buildTerrain(scene, env);
    buildWater(scene, env);
    if (env.terrain === 'city') buildCity(scene);
    if (env.terrain === 'airbase') buildAirbase(scene);
    if (env.terrain === 'skyfortress') buildSkyFortress(scene);
    if (env.terrain === 'arena') buildArena(scene);

    return env;
  };

  W.update = function (dt, t) {
    if (W.water) {
      W.water.material.normalMap.offset.x = (t * 0.006) % 1;
      W.water.material.normalMap.offset.y = (t * 0.004) % 1;
    }
  };

  W.dispose = function () {
    W.owned.forEach(function (o) {
      if (o.parent) o.parent.remove(o);
      o.traverse(function (c) {
        if (c.geometry) c.geometry.dispose();
        if (c.material) {
          if (Array.isArray(c.material)) c.material.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
          else { if (c.material.map) c.material.map.dispose(); c.material.dispose(); }
        }
      });
    });
    W.owned = []; W.extras = []; W.water = null; W.group = null; W.h = null; W.env = null;
  };

  SB.World = W;
})(window.SB = window.SB || {});
