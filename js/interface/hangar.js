/* ==========================================================================
   SKYBREAK: AIR COMBAT — interface/hangar.js
   Futuristic hangar scene used as the main-menu backdrop and the 3D
   aircraft viewer (orbit, front, side, back, top, compare).
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;

  var H = {
    scene: null, camera: null, jetGroup: null, platform: null,
    lights: [], view: 'orbit', orbit: 0.6, orbitSpeed: 0.18,
    targetPos: new THREE.Vector3(0, 8, 0),
    camPos: new THREE.Vector3(28, 12, 30),
    viewTarget: new THREE.Vector3(28, 12, 30),
    dragAngle: 0, dragging: false, lastX: 0,
    currentId: null, compareId: null, autoOrbit: true,
    time: 0, ready: false, width: 1, height: 1
  };

  var VIEWS = {
    orbit: null,
    front: [0, 7, 34],
    side: [34, 7, 0],
    back: [0, 8, -34],
    top: [0, 40, 0.5]
  };

  function gridTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 512;
    var g = c.getContext('2d');
    g.fillStyle = '#0a1420';
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(79,216,255,0.28)';
    g.lineWidth = 1;
    for (var i = 0; i <= 512; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    g.strokeStyle = 'rgba(79,216,255,0.6)';
    g.lineWidth = 3;
    g.strokeRect(0, 0, 512, 512);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(8, 8);
    return t;
  }

  H.init = function () {
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050a12);
    scene.fog = new THREE.FogExp2(0x050a12, 0.012);
    H.scene = scene;

    H.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 400);

    // lights
    var hemi = new THREE.HemisphereLight(0x8fc8ff, 0x1a2632, 0.4);
    scene.add(hemi);
    var key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(16, 26, 20);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0x4fd8ff, 1.1);
    rim.position.set(-20, 10, -18);
    scene.add(rim);
    var l1 = new THREE.PointLight(0x4fd8ff, 2.2, 70);
    l1.position.set(-16, 14, 10);
    scene.add(l1);
    var l2 = new THREE.PointLight(0xffb84d, 2.0, 70);
    l2.position.set(18, 12, -12);
    scene.add(l2);
    var l3 = new THREE.PointLight(0xffffff, 1.2, 60);
    l3.position.set(0, 22, 0);
    scene.add(l3);
    H.lights = [l1, l2, l3];

    // floor
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ map: gridTexture(), color: 0x27404f, metalness: 0.7, roughness: 0.42 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    scene.add(floor);

    // hangar shell
    var wallMat = new THREE.MeshStandardMaterial({ color: 0x14202c, metalness: 0.4, roughness: 0.7 });
    var backWall = new THREE.Mesh(new THREE.BoxGeometry(140, 60, 2), wallMat);
    backWall.position.set(0, 30, -46);
    scene.add(backWall);
    var leftWall = new THREE.Mesh(new THREE.BoxGeometry(2, 60, 110), wallMat);
    leftWall.position.set(-56, 30, 0);
    scene.add(leftWall);
    var rightWall = new THREE.Mesh(new THREE.BoxGeometry(2, 60, 110), wallMat);
    rightWall.position.set(56, 30, 0);
    scene.add(rightWall);
    var ceiling = new THREE.Mesh(new THREE.BoxGeometry(140, 2, 110), wallMat);
    ceiling.position.set(0, 52, 0);
    scene.add(ceiling);

    // ceiling light strips
    var stripMat = new THREE.MeshBasicMaterial({ color: 0x9fe0ff });
    for (var i = -3; i <= 3; i++) {
      var strip = new THREE.Mesh(new THREE.BoxGeometry(40, 0.5, 2.2), stripMat);
      strip.position.set(0, 50, i * 14);
      strip.name = 'strip';
      scene.add(strip);
    }

    // landing pad
    var pad = new THREE.Mesh(
      new THREE.CylinderGeometry(17, 18, 1.2, 40),
      new THREE.MeshStandardMaterial({ color: 0x1d2a36, metalness: 0.7, roughness: 0.35, emissive: 0x0a2c3c, emissiveIntensity: 0.7 })
    );
    pad.position.y = 0.6;
    scene.add(pad);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(19, 0.35, 8, 60), new THREE.MeshBasicMaterial({ color: 0x4fd8ff }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.4;
    scene.add(ring);
    H.platform = pad;

    H.jetGroup = new THREE.Group();
    H.jetGroup.position.y = 9;
    scene.add(H.jetGroup);

    H.ready = true;
    return H;
  };

  /* Build / rebuild the displayed aircraft. compareId shows a second jet. */
  H.show = function (aircraftId, skinId, compareId, compareSkin) {
    if (!H.ready) return;
    H.clearJets();
    H.currentId = aircraftId;
    H.compareId = compareId || null;
    var def = SB.DATA.AIRCRAFT_BY_ID[aircraftId];
    var jet = SB.Models.jet(def, skinId || 'default');
    jet.position.set(compareId ? -9.5 : 0, 0, 0);
    jet.rotation.y = 0;
    H.jetGroup.add(jet);
    if (compareId) {
      var def2 = SB.DATA.AIRCRAFT_BY_ID[compareId];
      var jet2 = SB.Models.jet(def2, compareSkin || 'default');
      jet2.position.set(9.5, 0, 0);
      H.jetGroup.add(jet2);
      H.targetPos.set(0, 8, 0);
    } else {
      H.targetPos.set(0, 8, 0);
    }
    H.setView(H.view);
  };

  H.clearJets = function () {
    while (H.jetGroup.children.length) {
      var c = H.jetGroup.children.pop();
      c.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
  };

  H.setView = function (view) {
    H.view = view;
    if (view === 'compare') { H.view = 'orbit'; }
  };

  H.rotate = function (dx) { H.dragAngle -= dx * 0.01; H.autoOrbit = false; };

  H.resize = function (w, h) {
    if (!H.camera) return;
    H.camera.aspect = w / Math.max(1, h);
    H.camera.updateProjectionMatrix();
  };

  H.update = function (dt) {
    if (!H.ready) return;
    H.time += dt;
    // slow orbit (menu backdrop and "orbit" view)
    var orbiting = (H.view === 'orbit');
    if (orbiting && H.autoOrbit) H.orbit += dt * H.orbitSpeed;

    if (H.jetGroup) {
      H.jetGroup.rotation.y = H.orbit + H.dragAngle;
      H.jetGroup.position.y = 9 + Math.sin(H.time * 0.8) * 0.35;
    }

    // camera placement
    var aspect = H.camera.aspect;
    if (orbiting) {
      var dist = H.compareId ? 44 : 34;
      if (aspect < 1) dist *= 1.55;
      var cx = Math.sin(H.orbit * 0.6) * dist;
      var cz = Math.cos(H.orbit * 0.6) * dist;
      H.viewTarget.set(cx, 11 + Math.sin(H.time * 0.3) * 2.5, cz);
    } else if (VIEWS[H.view]) {
      var v = VIEWS[H.view];
      var k = aspect < 1 ? 1.5 : 1;
      H.viewTarget.set(v[0] * k, v[1] * k, v[2] * k);
    }
    H.camera.position.lerp(H.viewTarget, 1 - Math.exp(-dt * 3.2));
    H.camera.lookAt(H.targetPos.x, H.targetPos.y + (H.compareId ? 0 : 1), H.targetPos.z);

    // blinking hangar lights
    for (var i = 0; i < H.lights.length; i++) {
      var l = H.lights[i];
      l.intensity = (i === 2 ? 1.0 : 2.0) * (0.75 + 0.25 * Math.sin(H.time * (1.2 + i * 0.7) + i));
    }
    if (H.scene) {
      H.scene.traverse(function (o) {
        if (o.name === 'strip') o.material.color.setHSL(0.55, 0.9, 0.55 + 0.25 * Math.sin(H.time * 2 + o.position.z));
      });
    }
  };

  H.render = function () {
    if (!H.ready || !SB.Engine.renderer) return;
    SB.Engine.renderer.render(H.scene, H.camera);
  };

  SB.Hangar = H;
})(window.SB = window.SB || {});
