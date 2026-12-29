/* ==========================================================================
   SKYBREAK: AIR COMBAT — aircraft/models.js
   Procedural jet / enemy / boss models.
   Geometry helpers (loft, slab, prism, fin) are ported from the original
   LANGIT DAN BAJA build and parameterised for the SKYBREAK fleet.
   ========================================================================== */
(function (SB) {
  'use strict';
  var PI = Math.PI;
  var M = {};

  /* ---------------- geometry helpers ---------------- */
  function mesh(geo, mat, parent, x, y, z, sx, sy, sz) {
    var o = new THREE.Mesh(geo, mat);
    o.position.set(x || 0, y || 0, z || 0);
    o.scale.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    parent.add(o);
    return o;
  }

  function loft(profile, mat, parent, x) {
    var n = 20, v = [], ix = [];
    var f = function (a) { return Math.sign(a) * Math.pow(Math.abs(a), 1.35); };
    for (var i = 0; i < profile.length; i++) {
      var p = profile[i], z = p[0], rx = p[1], ry = p[2], cy = p[3] || 0;
      for (var j = 0; j < n; j++) {
        var a = j / n * PI * 2;
        v.push(f(Math.cos(a)) * rx, cy + f(Math.sin(a)) * ry, z);
      }
    }
    for (var i2 = 0; i2 < profile.length - 1; i2++) {
      for (var j2 = 0; j2 < n; j2++) {
        var a1 = i2 * n + j2, b1 = i2 * n + (j2 + 1) % n;
        ix.push(a1, b1, a1 + n, b1, b1 + n, a1 + n);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    var flat = g.toNonIndexed();
    flat.computeVertexNormals();
    g.dispose();
    return mesh(flat, mat, parent, x || 0, 0, 0);
  }

  function slab(pts, thickness, mat, parent, y) {
    var shape = new THREE.Shape(pts.map(function (a) { return new THREE.Vector2(a[0], a[1]); }));
    var g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
    g.rotateX(PI / 2);
    g.translate(0, thickness / 2, 0);
    return mesh(g, mat, parent, 0, y || 0, 0);
  }

  function bothSlabs(pts, thickness, mat, parent, y) {
    return [1, -1].map(function (k) {
      return slab(pts.map(function (p) { return [p[0] * k, p[1]]; }), thickness, mat, parent, y);
    });
  }

  function prism(pts, width, mat, parent) {
    var shape = new THREE.Shape(pts.map(function (a) { return new THREE.Vector2(a[0], a[1]); }));
    var g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    g.translate(0, 0, -width / 2);
    g.rotateY(-PI / 2);
    return mesh(g, mat, parent, 0, 0, 0);
  }

  function finGroup(pts, mat, parent, x, cant) {
    var g = new THREE.Group();
    g.position.set(x, 0.3, 0);
    g.rotation.z = cant;
    parent.add(g);
    prism(pts, 0.16, mat, g);
    return g;
  }

  function hinge(parent, x, y, z, w, d, mat) {
    var h = new THREE.Group();
    h.position.set(x, y, z);
    parent.add(h);
    mesh(new THREE.BoxGeometry(w, 0.09, d), mat, h, 0, 0, -d / 2);
    return h;
  }

  var shared = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sph: new THREE.SphereGeometry(1, 14, 10),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
    disc: new THREE.CircleGeometry(1, 16),
    cone: new THREE.ConeGeometry(1, 1, 10, 1, true),
    torus: new THREE.TorusGeometry(1, 0.12, 8, 24)
  };
  M.shared = shared;

  function basic(color, opacity) {
    return new THREE.MeshBasicMaterial({ color: color, transparent: opacity !== undefined, opacity: opacity === undefined ? 1 : opacity, depthWrite: opacity === undefined });
  }

  /* ---------------- player jet ---------------- */
  M.jetMaterials = function (skin) {
    return {
      body: new THREE.MeshStandardMaterial({ color: skin.body, metalness: 0.55, roughness: 0.42 }),
      wing: new THREE.MeshStandardMaterial({ color: skin.wing, metalness: 0.5, roughness: 0.46 }),
      trim: new THREE.MeshStandardMaterial({ color: skin.trim, metalness: 0.7, roughness: 0.35 }),
      accent: new THREE.MeshStandardMaterial({ color: skin.accent, metalness: 0.3, roughness: 0.3, emissive: skin.accent, emissiveIntensity: 0.55 }),
      canopy: new THREE.MeshPhysicalMaterial({ color: skin.canopy, metalness: 0.35, roughness: 0.06, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false })
    };
  };

  M.jet = function (cfg, skinId) {
    var skin = SB.DATA.SKINS[skinId] || SB.DATA.SKINS['default'];
    var mats = M.jetMaterials(skin);
    var m = cfg.model;
    var g = new THREE.Group();
    var ab = [], glows = [], surf = { elevon: [], rudder: [] };

    loft(m.body, mats.body, g);

    if (m.wing) bothSlabs(m.wing, m.wingT || 0.2, mats.wing, g);
    if (m.canard) {
      var cp = m.canard.pts.map(function (p) { return [p[0] + m.canard.x, p[1] + m.canard.z]; });
      bothSlabs(cp, 0.12, mats.wing, g);
    }
    if (m.tail) {
      for (var k = 1; k >= -1; k -= 2) {
        finGroup(m.tail.pts, mats.body, g, k * m.tail.x, -k * (m.tail.cant || 0.4));
      }
    }

    // engines + afterburners
    var engines = m.engines || [0];
    var nz = m.nozzleZ === undefined ? -5.4 : m.nozzleZ;
    for (var e = 0; e < engines.length; e++) {
      var ex = engines[e];
      var noz = loft([[nz + 1.2, 0.52, 0.52], [nz, 0.6, 0.6], [nz - 0.35, 0.46, 0.46]], mats.trim, g, ex);
      var glow = mesh(shared.disc, basic(skin.glow), g, ex, 0, nz - 0.36, 0.36, 0.36, 1);
      glow.rotation.y = PI;
      glow.name = 'glow';
      glows.push(glow);
      var flame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.2, 12, 1, true).translate(0, 1.6, 0),
        new THREE.MeshBasicMaterial({ color: 0xff9a4a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      flame.rotation.x = -PI / 2;
      flame.position.set(ex, 0, nz - 0.4);
      flame.name = 'ab';
      g.add(flame);
      ab.push(flame);
    }

    // cockpit
    if (m.canopy) {
      var can = mesh(shared.sph, mats.canopy, g, 0, m.canopy.y, m.canopy.z, m.canopy.sx, m.canopy.sy, m.canopy.sz);
      can.castShadow = false;
      mesh(shared.box, mats.trim, g, 0, m.canopy.y - 0.12, m.canopy.z - 0.9, m.canopy.sx * 1.2, 0.1, m.canopy.sz * 1.3);
    }

    // accent stripe along the spine
    mesh(shared.box, mats.accent, g, 0, m.body[1][2] * 0.85, m.body[1][0] * 0.35, 0.16, 0.05, 2.6);

    // under-wing pylons + missiles (detail)
    if (m.wing) {
      var px0 = Math.abs(m.wing[2][0]) * 0.5, pz0 = m.wing[2][1] * 0.55;
      for (var sd = 1; sd >= -1; sd -= 2) {
        mesh(shared.box, mats.trim, g, sd * px0, -0.32, pz0, 0.22, 0.5, 1.8);
        var msl = mesh(shared.cyl, mats.wing, g, sd * px0, -0.72, pz0, 0.16, 1.5, 0.16);
        msl.rotation.x = Math.PI / 2;
        mesh(shared.cone, mats.accent, g, sd * px0, -0.72, pz0 + 1.5, 0.16, 0.5, 0.16).rotation.x = Math.PI / 2;
      }
    }
    // wingtip nav lights
    if (m.wing) {
      var tipX = m.wing[2][0], tipZ = m.wing[2][1];
      mesh(shared.sph, basic(0xff3b3b), g, -tipX, 0.05, tipZ, 0.16, 0.16, 0.16);
      mesh(shared.sph, basic(0x35ff9a), g, tipX, 0.05, tipZ, 0.16, 0.16, 0.16);
    }

    // control surfaces on the wing trailing edge
    if (m.wing) {
      var span = Math.abs(m.wing[2][0]) - Math.abs(m.wing[0][0]);
      var zTrail = m.wing[2][1];
      for (var s = 1; s >= -1; s -= 2) {
        var h = hinge(g, s * (Math.abs(m.wing[0][0]) + span * 0.55), 0.02, zTrail - 0.4, span * 0.45, 1.5, mats.trim);
        surf.elevon.push(h);
      }
    }

    g.userData = { afterburners: ab, glows: glows, surf: surf, skin: skinId };
    g.rotation.order = 'YXZ';
    return g;
  };

  /* ---------------- enemy templates ---------------- */
  var enemyTemplates = {};

  function collectByName(root, name) {
    var out = [];
    root.traverse(function (o) { if (o.name === name) out.push(o); });
    return out;
  }

  function buildEnemyTemplate(type) {
    var def = SB.DATA.ENEMIES[type] || SB.DATA.BOSSES[type];
    var body = new THREE.MeshStandardMaterial({ color: def.color, metalness: 0.6, roughness: 0.45 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x1a1a20, metalness: 0.7, roughness: 0.35 });
    var eye = basic(def.accent);
    var g = new THREE.Group();

    if (type === 'scout') {
      mesh(shared.sph, body, g, 0, 0, 0, 5.5, 3.6, 7.5);
      var ring = mesh(shared.torus, dark, g, 0, 0, 0, 7.5, 7.5, 7.5);
      ring.rotation.x = PI / 2;
      ring.name = 'spin';
      mesh(shared.sph, eye, g, 0, 0, 6.6, 1.5, 1.5, 1.5);
      mesh(shared.box, body, g, 0, 3.2, -2, 0.8, 3.2, 4);
      mesh(shared.cone, basic(def.accent), g, 0, 0, -7.6, 1.6, 3.4, 1.6).rotation.x = PI / 2;
    } else if (type === 'interceptor') {
      loft([[-5.2, 1.1, 0.8], [-2, 1.5, 1.0], [2, 1.0, 0.8], [6.4, 0.05, 0.05]], body, g);
      bothSlabs([[0.8, 2.6], [2.0, 1.0], [7.0, -2.2], [7.0, -3.0], [4.0, -2.8], [1.0, -3.2]], 0.16, body, g);
      finGroup([[-2.6, 0], [-4.0, 2.2], [-4.8, 2.2], [-4.4, 0]], body, g, 1.3, -0.35);
      finGroup([[-2.6, 0], [-4.0, 2.2], [-4.8, 2.2], [-4.4, 0]], body, g, -1.3, 0.35);
      mesh(shared.sph, eye, g, 0, 0.5, 5.2, 0.8, 0.6, 1.4);
      mesh(shared.cone, basic(def.accent), g, 0, 0, -5.6, 1.1, 3.0, 1.1).rotation.x = PI / 2;
    } else if (type === 'heavy') {
      mesh(shared.box, body, g, 0, 0, 0, 9, 5, 20);
      mesh(shared.box, body, g, 0, 1.5, 6, 7, 3, 8);
      bothSlabs([[3.5, 4], [5.0, 2], [11.0, -3], [11.0, -4.4], [6, -4.4], [3.2, -5]], 0.5, body, g);
      mesh(shared.box, dark, g, 4.4, -2, 2, 2.4, 2.4, 8);
      mesh(shared.box, dark, g, -4.4, -2, 2, 2.4, 2.4, 8);
      mesh(shared.sph, eye, g, 0, 1.6, 10.4, 1.6, 1.0, 0.8);
      mesh(shared.cone, basic(def.accent), g, 2.4, 0, -10.6, 1.4, 3.6, 1.4).rotation.x = PI / 2;
      mesh(shared.cone, basic(def.accent), g, -2.4, 0, -10.6, 1.4, 3.6, 1.4).rotation.x = PI / 2;
    } else if (type === 'elite') {
      loft([[-6.2, 1.3, 0.75], [-3, 1.9, 0.95], [0, 1.8, 1.0], [3.2, 1.1, 0.75], [6.0, 0.5, 0.45], [8.8, 0.04, 0.04]], body, g);
      bothSlabs([[1.2, 3.8], [3.0, 1.4], [10.2, -2.6], [10.2, -3.6], [6.6, -3.3], [3.6, -4.5], [1.2, -3.9]], 0.2, body, g);
      finGroup([[-3.2, 0], [-4.8, 2.8], [-5.8, 2.8], [-5.2, 0]], body, g, 2.0, -0.35);
      finGroup([[-3.2, 0], [-4.8, 2.8], [-5.8, 2.8], [-5.2, 0]], body, g, -2.0, 0.35);
      mesh(shared.sph, eye, g, 0, 0.9, 3.0, 0.62, 0.66, 1.7);
      mesh(shared.cone, basic(def.accent), g, 1.2, 0, -6.6, 1.1, 3.4, 1.1).rotation.x = PI / 2;
      mesh(shared.cone, basic(def.accent), g, -1.2, 0, -6.6, 1.1, 3.4, 1.1).rotation.x = PI / 2;
      mesh(shared.box, dark, g, 0, -0.9, 0, 2.2, 0.6, 8);
    } else if (type === 'guardian') {
      loft([[-11, 3.2, 2.2], [-6, 4.6, 3.2], [0, 5.0, 3.6], [6, 4.0, 3.0], [11, 2.2, 1.8], [15, 0.3, 0.3]], body, g);
      bothSlabs([[3, 6], [5, 3], [18, -5], [18, -7.4], [11, -7.0], [5, -8.4], [2.6, -7.6]], 0.8, body, g);
      finGroup([[-5.4, 0], [-8.0, 4.6], [-9.4, 4.6], [-8.6, 0]], body, g, 3.2, -0.25);
      finGroup([[-5.4, 0], [-8.0, 4.6], [-9.4, 4.6], [-8.6, 0]], body, g, -3.2, 0.25);
      mesh(shared.box, dark, g, 0, 3.2, 4, 6, 2.4, 14);
      mesh(shared.sph, eye, g, 0, 2.4, 13.6, 2.4, 1.6, 1.6);
      for (var i = 0; i < 4; i++) {
        var px = (i < 2 ? 1 : -1) * 5.5, pz = i % 2 ? -3 : 3;
        mesh(shared.cyl, dark, g, px, -3.4, pz, 1.4, 4, 1.4);
        mesh(shared.sph, eye, g, px, -5.6, pz, 1.1, 1.1, 1.1);
      }
      mesh(shared.cone, basic(def.accent), g, 3.4, 0, -11.6, 2.0, 5, 2.0).rotation.x = PI / 2;
      mesh(shared.cone, basic(def.accent), g, -3.4, 0, -11.6, 2.0, 5, 2.0).rotation.x = PI / 2;
    } else if (type === 'warden' || type === 'overlord') {
      var big = type === 'overlord';
      var s = big ? 1.45 : 1.0;
      loft([[-20 * s, 5 * s, 4 * s], [-10 * s, 8 * s, 6 * s], [0, 9.5 * s, 7.5 * s], [10 * s, 8 * s, 6 * s], [20 * s, 4 * s, 3.4 * s], [27 * s, 0.5 * s, 0.5 * s]], body, g);
      bothSlabs([[5 * s, 10 * s], [8 * s, 5 * s], [30 * s, -8 * s], [30 * s, -12 * s], [18 * s, -12 * s], [8 * s, -15 * s], [4 * s, -14 * s]], 1.4 * s, body, g);
      finGroup([[-9 * s, 0], [-13 * s, 7 * s], [-15 * s, 7 * s], [-14 * s, 0]], body, g, 6 * s, -0.25);
      finGroup([[-9 * s, 0], [-13 * s, 7 * s], [-15 * s, 7 * s], [-14 * s, 0]], body, g, -6 * s, 0.25);
      mesh(shared.sph, eye, g, 0, 5 * s, 22 * s, 4 * s, 2.6 * s, 2.6 * s);
      // core
      var core = mesh(shared.sph, basic(def.accent), g, 0, 0, 0, 5 * s, 5 * s, 5 * s);
      core.name = 'core';
      // rotating rings
      for (var r = 0; r < (big ? 2 : 1); r++) {
        var tr = mesh(shared.torus, basic(def.accent), g, 0, 0, -4 * s - r * 6 * s, (16 - r * 3) * s, (16 - r * 3) * s, 16 * s);
        tr.name = 'spin';
        tr.rotation.x = PI / 2;
      }
      // engine pods
      for (var q = 0; q < 4; q++) {
        var qx = (q % 2 ? 1 : -1) * (8 + q) * s, qz = q < 2 ? -6 * s : 2 * s;
        mesh(shared.cyl, dark, g, qx, -4 * s, qz, 2.4 * s, 9 * s, 2.4 * s).rotation.x = PI / 2;
        mesh(shared.cone, basic(def.accent), g, qx, -4 * s, qz - 8 * s, 2.6 * s, 8 * s, 2.6 * s).rotation.x = PI / 2;
      }
      // spikes
      for (var w = 0; w < 6; w++) {
        var ang = w / 6 * PI * 2;
        mesh(shared.cone, body, g, Math.cos(ang) * 14 * s, 6 * s, Math.sin(ang) * 8 * s - 2, 2 * s, 8 * s, 2 * s);
      }
    }

    g.userData = { type: type, afterburners: [], spin: collectByName(g, 'spin'), core: collectByName(g, 'core')[0] || null };
    g.rotation.order = 'YXZ';
    return g;
  }

  M.enemyTemplate = function (type) {
    if (!enemyTemplates[type]) enemyTemplates[type] = buildEnemyTemplate(type);
    return enemyTemplates[type];
  };

  M.enemy = function (type) {
    var t = M.enemyTemplate(type);
    var c = t.clone(true);
    c.userData = { type: type, spin: collectByName(c, 'spin'), core: collectByName(c, 'core')[0] || null };
    c.rotation.order = 'YXZ';
    return c;
  };

  M.disposeEnemyTemplates = function () {
    Object.keys(enemyTemplates).forEach(function (k) {
      enemyTemplates[k].traverse(function (o) {
        if (o.geometry && !isShared(o.geometry)) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      delete enemyTemplates[k];
    });
  };
  function isShared(g) {
    for (var k in shared) if (shared[k] === g) return true;
    return false;
  }

  SB.Models = M;
})(window.SB = window.SB || {});
