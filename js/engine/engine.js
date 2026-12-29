/* ==========================================================================
   SKYBREAK: AIR COMBAT — engine/engine.js
   Renderer, scene, camera, lights, quality tiers, resize handling.
   ========================================================================== */
(function (SB) {
  'use strict';
  var U = SB.U;

  var E = {
    renderer: null, scene: null, camera: null,
    sun: null, hemi: null, baseHemi: 0.55,
    quality: 'HIGH',
    terrainSegments: 120,
    cloudMult: 1,
    shakeAmt: 0, shakeTime: 0,
    width: 1, height: 1,
    onResize: []
  };

  var QUALITY = {
    LOW:    { pr: 0.75, shadow: 0,    seg: 64,  clouds: 0.45, particles: 0.5,  far: 9000 },
    MEDIUM: { pr: 1.0,  shadow: 1024, seg: 90,  clouds: 0.7,  particles: 0.75, far: 12000 },
    HIGH:   { pr: 1.5,  shadow: 2048, seg: 120, clouds: 1.0,  particles: 1.0,  far: 15000 },
    ULTRA:  { pr: 2.0,  shadow: 4096, seg: 160, clouds: 1.4,  particles: 1.3,  far: 18000 }
  };

  E.init = function (canvas) {
    var gl = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    gl.setClearColor(0x05090f, 1);
    gl.outputEncoding = THREE.sRGBEncoding;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    E.renderer = gl;

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xa9d3e6, 0.0004);
    E.scene = scene;

    E.camera = new THREE.PerspectiveCamera(66, 1, 1, 20000);
    E.camera.position.set(0, 400, -800);

    E.hemi = new THREE.HemisphereLight(0xcfe6ff, 0x394a52, 0.55);
    scene.add(E.hemi);
    E.baseHemi = 0.55;

    E.sun = new THREE.DirectionalLight(0xfff0d8, 1.5);
    E.sun.castShadow = true;
    E.sun.shadow.mapSize.set(2048, 2048);
    E.sun.shadow.camera.left = -400;
    E.sun.shadow.camera.right = 400;
    E.sun.shadow.camera.top = 400;
    E.sun.shadow.camera.bottom = -400;
    E.sun.shadow.camera.near = 1;
    E.sun.shadow.camera.far = 3000;
    E.sun.shadow.bias = -0.0006;
    scene.add(E.sun);
    scene.add(E.sun.target);

    E.setQuality('HIGH');

    window.addEventListener('resize', function () { E.resize(); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { E.resize(); }, 250); });
    E.resize();
    return E;
  };

  E.setQuality = function (q) {
    if (!QUALITY[q]) q = 'HIGH';
    E.quality = q;
    var p = QUALITY[q];
    E.terrainSegments = p.seg;
    E.cloudMult = p.clouds;
    E.particleMult = p.particles;
    if (!E.renderer) return;
    E.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, p.pr));
    E.renderer.shadowMap.enabled = p.shadow > 0;
    E.sun.castShadow = p.shadow > 0;
    if (E.sun.shadow.mapSize.x !== p.shadow) {
      E.sun.shadow.mapSize.set(p.shadow || 512, p.shadow || 512);
      if (E.sun.shadow.map) { E.sun.shadow.map.dispose(); E.sun.shadow.map = null; }
    }
    E.camera.far = p.far;
    E.camera.updateProjectionMatrix();
    E.resize();
  };

  E.resize = function () {
    if (!E.renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    E.width = w; E.height = h;
    E.renderer.setSize(w, h, false);
    E.camera.aspect = w / Math.max(1, h);
    E.camera.updateProjectionMatrix();
    if (SB.Particles && SB.Particles.resize) SB.Particles.resize(h);
    E.onResize.forEach(function (fn) { fn(w, h); });
  };

  E.shake = function (amount, time) {
    E.shakeAmt = Math.max(E.shakeAmt, amount);
    E.shakeTime = Math.max(E.shakeTime, time || 0.3);
  };

  E.updateShake = function (dt) {
    if (E.shakeTime > 0) {
      E.shakeTime -= dt;
      if (E.shakeTime <= 0) { E.shakeAmt = 0; E.shakeTime = 0; }
    }
  };

  E.render = function () {
    if (E.renderer && E.scene && E.camera) E.renderer.render(E.scene, E.camera);
  };

  SB.Engine = E;
})(window.SB = window.SB || {});
