/* ==========================================================================
   SKYBREAK: AIR COMBAT — data/aircraft.js
   Six flyable aircraft, their model shapes, stats, specials and skins.
   ========================================================================== */
SB.DATA.SKINS = {
  default:  { name: 'DEFAULT',  body: 0x6d7a86, wing: 0x59646f, trim: 0x232a31, canopy: 0x6fa8c0, accent: 0x4fd8ff, glow: 0x8fe6ff, unlockLevel: 1 },
  arctic:   { name: 'ARCTIC',   body: 0xd7e3ec, wing: 0xc3d2de, trim: 0x8fa3b3, canopy: 0x8fc7e0, accent: 0x7fd4ff, glow: 0xbfeaff, unlockLevel: 2 },
  midnight: { name: 'MIDNIGHT', body: 0x1b2430, wing: 0x141c26, trim: 0x0c1118, canopy: 0x3f6f8a, accent: 0x2f7fd6, glow: 0x6fa8ff, unlockLevel: 4 },
  desert:   { name: 'DESERT',   body: 0xb59a6a, wing: 0x9c8257, trim: 0x5f4f34, canopy: 0x9bb8a4, accent: 0xffc46b, glow: 0xffe0a8, unlockLevel: 6 },
  crimson:  { name: 'CRIMSON',  body: 0x8e2b2b, wing: 0x6f1f1f, trim: 0x2a1010, canopy: 0xd08a7a, accent: 0xff6b5a, glow: 0xff9a80, unlockLevel: 8 },
  elite:    { name: 'ELITE',    body: 0x2a2f3a, wing: 0x1d2129, trim: 0xd4af37, canopy: 0x8fd4ff, accent: 0xffd766, glow: 0xffe9a8, unlockLevel: 10 }
};

SB.DATA.AIRCRAFT = [
  {
    id: 'falcon', code: 'SKY-01', name: 'FALCON', cls: 'MULTIROLE FIGHTER',
    desc: 'The squadron workhorse. Balanced speed, handling and hull — the jet every SKYBREAK pilot learns on.',
    stats: { speed: 68, acceleration: 70, handling: 74, durability: 62, energy: 70, armor: 42 },
    special: { id: 'nova', name: 'NOVA SALVO', desc: 'Launches six homing micro-missiles that lock the current target.', cost: 40, cooldown: 9 },
    unlock: { type: 'default' },
    model: {
      body: [[-5.2, 1.0, 0.62], [-3, 1.5, 0.82], [0, 1.6, 0.9], [2.4, 1.05, 0.72], [4.6, 0.6, 0.42], [7.0, 0.03, 0.03]],
      wing: [[1.0, 3.2], [2.4, 1.2], [8.6, -2.4], [8.6, -3.3], [5.6, -3.0], [3.2, -4.0], [1.0, -3.4]],
      wingT: 0.2,
      tail: { pts: [[-3, 0], [-4.6, 2.6], [-5.6, 2.6], [-5, 0]], x: 1.6, cant: 0.5 },
      engines: [0], nozzleZ: -5.7,
      canopy: { y: 0.92, z: 2.3, sx: 0.6, sy: 0.66, sz: 1.6 },
      gear: true
    }
  },
  {
    id: 'phantom', code: 'SKY-02', name: 'PHANTOM', cls: 'STEALTH STRIKE FIGHTER',
    desc: 'Blended delta wing with no vertical tail. Fast and slippery, but light on armour.',
    stats: { speed: 84, acceleration: 78, handling: 66, durability: 52, energy: 74, armor: 28 },
    special: { id: 'phase', name: 'PHASE CLOAK', desc: 'Cloaks the airframe: immune to damage and faster for 5 seconds.', cost: 45, cooldown: 14 },
    unlock: { type: 'mission', mission: 'm02' },
    model: {
      body: [[-5.8, 1.2, 0.5], [-2.4, 1.8, 0.56], [1.4, 1.6, 0.56], [4.2, 0.8, 0.36], [7.8, 0.03, 0.03]],
      wing: [[0.8, 3.9], [1.8, 1.5], [8.4, -3.2], [8.4, -4.3], [5.6, -3.9], [2.6, -4.4], [0.8, -4.0]],
      wingT: 0.18,
      canard: { pts: [[0.4, 1.1], [1.0, -0.2], [0.3, -0.5]], x: 1.5, z: 3.2, cant: 0 },
      tail: null,
      engines: [-1.0, 1.0], nozzleZ: -6.1,
      canopy: { y: 0.6, z: 2.6, sx: 0.5, sy: 0.5, sz: 1.5 },
      gear: true
    }
  },
  {
    id: 'raptor', code: 'SKY-03', name: 'RAPTOR', cls: 'AIR SUPERIORITY FIGHTER',
    desc: 'Twin-engine hunter with canards and canted tails. The best turning jet in the squadron.',
    stats: { speed: 80, acceleration: 82, handling: 86, durability: 58, energy: 76, armor: 36 },
    special: { id: 'rail', name: 'RAIL BURST', desc: 'Fires a piercing rail shot that cuts straight through the target line.', cost: 50, cooldown: 12 },
    unlock: { type: 'mission', mission: 'm04' },
    model: {
      body: [[-6.0, 1.2, 0.7], [-3, 1.8, 0.95], [0, 1.9, 1.0], [3, 1.2, 0.8], [5.5, 0.6, 0.5], [8.2, 0.03, 0.03]],
      wing: [[1.2, 3.6], [3.0, 1.4], [9.8, -2.6], [9.8, -3.6], [6.5, -3.2], [3.6, -4.4], [1.2, -3.8]],
      wingT: 0.22,
      canard: { pts: [[0.5, 1.3], [1.2, -0.1], [0.4, -0.6]], x: 1.7, z: 4.0, cant: 0.1 },
      tail: { pts: [[-3.2, 0], [-4.8, 2.8], [-5.8, 2.8], [-5.2, 0]], x: 2.0, cant: 0.35 },
      engines: [-1.2, 1.2], nozzleZ: -6.5,
      canopy: { y: 1.0, z: 2.9, sx: 0.62, sy: 0.7, sz: 1.7 },
      gear: true
    }
  },
  {
    id: 'vortex', code: 'SKY-04', name: 'VORTEX', cls: 'HEAVY STRIKE FIGHTER',
    desc: 'Wide-wing strike platform with heavy armour and a deep energy core for long afterburners.',
    stats: { speed: 74, acceleration: 66, handling: 60, durability: 78, energy: 86, armor: 58 },
    special: { id: 'pulse', name: 'VORTEX PULSE', desc: 'Releases a shockwave that damages every enemy in a wide radius.', cost: 45, cooldown: 13 },
    unlock: { type: 'mission', mission: 'm06' },
    model: {
      body: [[-6.5, 1.4, 0.9], [-3, 2.0, 1.15], [0.5, 2.1, 1.2], [3.5, 1.4, 0.95], [6, 0.7, 0.5], [9, 0.03, 0.03]],
      wing: [[1.5, 4.2], [3.2, 1.6], [10.5, -1.6], [10.5, -2.6], [7, -3.4], [4, -4.6], [1.4, -4.0]],
      wingT: 0.24,
      tail: { pts: [[-3.4, 0], [-5.0, 2.9], [-6.0, 2.9], [-5.4, 0]], x: 2.4, cant: 0.22 },
      engines: [-1.5, 1.5], nozzleZ: -7.0,
      canopy: { y: 1.15, z: 3.4, sx: 0.66, sy: 0.72, sz: 1.9 },
      gear: true
    }
  },
  {
    id: 'titan', code: 'SKY-05', name: 'TITAN', cls: 'HEAVY ASSAULT GUNSHIP',
    desc: 'Four engines, thick hull and the heaviest armour in the fleet. Slow to turn, hard to kill.',
    stats: { speed: 58, acceleration: 52, handling: 44, durability: 96, energy: 80, armor: 88 },
    special: { id: 'shield', name: 'FORTRESS SHIELD', desc: 'Raises a shield that halves damage and repairs the hull for 8 seconds.', cost: 40, cooldown: 16 },
    unlock: { type: 'mission', mission: 'm08' },
    model: {
      body: [[-7.5, 1.6, 1.3], [-4, 2.4, 1.8], [0, 2.6, 1.9], [4, 2.0, 1.5], [7, 1.0, 0.8], [10, 0.05, 0.05]],
      wing: [[2, 5.0], [4, 2.0], [13, -2.0], [13, -3.6], [8, -4.0], [4, -5.6], [1.6, -5.0]],
      wingT: 0.3,
      tail: { pts: [[-3.6, 0], [-5.4, 3.2], [-6.6, 3.2], [-5.8, 0]], x: 2.6, cant: 0.12 },
      engines: [-4.6, -2.0, 2.0, 4.6], nozzleZ: -3.4,
      canopy: { y: 1.6, z: 4.2, sx: 0.72, sy: 0.8, sz: 2.0 },
      gear: true
    }
  },
  {
    id: 'specter', code: 'SKY-06', name: 'SPECTER', cls: 'FLYING-WING PROTOTYPE',
    desc: 'Experimental flying wing. Blistering fire rate and acceleration, minimal hull.',
    stats: { speed: 90, acceleration: 90, handling: 80, durability: 46, energy: 92, armor: 24 },
    special: { id: 'overdrive', name: 'OVERDRIVE', desc: 'Doubles fire rate and shot damage for 7 seconds.', cost: 45, cooldown: 15 },
    unlock: { type: 'mission', mission: 'm09' },
    model: {
      body: [[-5.5, 1.8, 0.45], [-2, 2.4, 0.6], [1, 2.2, 0.55], [4, 1.2, 0.4], [7, 0.03, 0.03]],
      wing: [[0.5, 5.5], [1.5, 2.0], [10, -1.0], [10, -2.4], [6, -3.6], [2.4, -5.0], [0.4, -5.0]],
      wingT: 0.16,
      tail: null,
      engines: [-1.2, 1.2], nozzleZ: -5.9,
      canopy: { y: 0.52, z: 2.2, sx: 0.46, sy: 0.4, sz: 1.3 },
      gear: true
    }
  }
];

SB.DATA.AIRCRAFT_BY_ID = {};
SB.DATA.AIRCRAFT.forEach(function (a) { SB.DATA.AIRCRAFT_BY_ID[a.id] = a; });

/* Upgrade categories — 5 levels each, costs escalate. */
SB.DATA.UPGRADES = [
  { id: 'engine',     name: 'ENGINE',         desc: '+6 speed, +4 acceleration per level',   cost: [600, 1100, 1800, 2800, 4200], stat: { speed: 6, acceleration: 4 } },
  { id: 'handling',   name: 'HANDLING',       desc: '+7 handling per level',                 cost: [600, 1100, 1800, 2800, 4200], stat: { handling: 7 } },
  { id: 'armor',      name: 'ARMOR',          desc: '+6 armor, +4 durability per level',     cost: [700, 1300, 2100, 3200, 4800], stat: { armor: 6, durability: 4 } },
  { id: 'energy',     name: 'ENERGY CORE',    desc: '+8 energy per level',                   cost: [550, 1000, 1700, 2600, 3900], stat: { energy: 8 } },
  { id: 'special',    name: 'SPECIAL ABILITY',desc: '-6% special cooldown per level',        cost: [800, 1500, 2400, 3600, 5200], stat: {} }
];
SB.DATA.MAX_UPGRADE = 5;
