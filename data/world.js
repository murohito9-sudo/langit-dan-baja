/* ==========================================================================
   SKYBREAK: AIR COMBAT — data/world.js
   Lore, characters, environments, intro cinematic shots.
   ========================================================================== */
window.SB = window.SB || {};
SB.DATA = SB.DATA || {};

SB.DATA.LORE = {
  year: 2087,
  world: 'In 2087 the airspace above the Coral Strait turned hostile. A private military network called VOID seized the shipping lanes with automated drone fleets and cut the region off from the mainland.',
  squadron: 'SKYBREAK SQUADRON',
  airbase: 'AIRBASE KESTREL',
  carrier: 'KESTREL CARRIER GROUP',
  voidOrg: 'VOID (Vanguard of Order and Integrated Defence)',
  conflict: 'The Strait Conflict began when VOID drones disabled three civilian relays in a single night. Airbase Kestrel is the last allied staging point in the sector.',
  characters: {
    COMMANDER: { name: 'CMDR. ELENA VOSS', role: 'Squadron Commander', callsign: 'KESTREL ACTUAL' },
    OPERATOR:  { name: 'LT. MIRA CHEN',    role: 'Flight Operator',     callsign: 'KESTREL OPS' },
    PILOT:     { name: 'SKYBREAK ONE',      role: 'Squadron Pilot',      callsign: 'SKYBREAK ONE' },
    VEGA:      { name: 'LT. ARJUN VEGA',    role: 'Wingman',             callsign: 'SKYBREAK TWO' },
    HALO:      { name: 'LT. NORA HALO',     role: 'Recon Pilot',         callsign: 'SKYBREAK THREE' },
    VOID:      { name: 'VOID OVERLORD',     role: 'VOID Fleet Core',     callsign: 'VOID OVERLORD' }
  }
};

/* Environment presets. Colours are hex numbers for Three.js. */
SB.DATA.ENVIRONMENTS = {
  ocean: {
    name: 'CORAL STRAIT', sector: 'SECTOR A-1 · OCEAN BATTLEFIELD',
    skyTop: 0x1e6fa8, skyBottom: 0xbfe6f5, sunColor: 0xfff0c8, sunDir: [0.45, 0.55, 0.35], sunSize: 0.045,
    fogColor: 0xa9d3e6, fogDensity: 0.00042, stars: 0,
    terrain: 'ocean', terrainAmp: 260, groundColor: 0x2d6b3a, waterColor: 0x0d5d86,
    clouds: 90, cloudColor: 0xffffff, cloudOpacity: 0.85,
    weather: { rain: 0, snow: 0, lightning: 0, turbulence: 0.15 }
  },
  mountains: {
    name: 'IRONSPINE RANGE', sector: 'SECTOR B-2 · MOUNTAIN RANGE',
    skyTop: 0x1a5d8f, skyBottom: 0xd8e9f0, sunColor: 0xffe7c0, sunDir: [-0.5, 0.45, 0.4], sunSize: 0.04,
    fogColor: 0xb9d2df, fogDensity: 0.00052, stars: 0,
    terrain: 'mountain', terrainAmp: 1150, groundColor: 0x4a5c46, rockColor: 0x6a6f73,
    clouds: 70, cloudColor: 0xffffff, cloudOpacity: 0.8,
    weather: { rain: 0, snow: 0, lightning: 0, turbulence: 0.3 }
  },
  desert: {
    name: 'DUNE BASIN', sector: 'SECTOR C-3 · DESERT ZONE',
    skyTop: 0x2d7fb5, skyBottom: 0xf3d9a8, sunColor: 0xffd9a0, sunDir: [0.55, 0.62, -0.3], sunSize: 0.05,
    fogColor: 0xdcc79c, fogDensity: 0.0005, stars: 0,
    terrain: 'desert', terrainAmp: 300, groundColor: 0xc2a26a, rockColor: 0x8a6a45,
    clouds: 30, cloudColor: 0xf7e8cc, cloudOpacity: 0.5,
    weather: { rain: 0, snow: 0, lightning: 0, turbulence: 0.25 }
  },
  snow: {
    name: 'FROSTLINE PEAKS', sector: 'SECTOR D-4 · SNOW MOUNTAIN',
    skyTop: 0x5d7fa6, skyBottom: 0xe6eef5, sunColor: 0xeaf3ff, sunDir: [0.3, 0.5, 0.6], sunSize: 0.035,
    fogColor: 0xd3e0ea, fogDensity: 0.0006, stars: 0,
    terrain: 'snow', terrainAmp: 1000, groundColor: 0xe8f1f7, rockColor: 0x8d99a6,
    clouds: 60, cloudColor: 0xffffff, cloudOpacity: 0.75,
    weather: { rain: 0, snow: 1, lightning: 0, turbulence: 0.4 }
  },
  city: {
    name: 'NEO-KESTREL', sector: 'SECTOR E-5 · FUTURISTIC CITY',
    skyTop: 0x123a5e, skyBottom: 0x6f97b3, sunColor: 0xcfe6ff, sunDir: [0.4, 0.35, 0.5], sunSize: 0.03,
    fogColor: 0x62869f, fogDensity: 0.00065, stars: 0.1,
    terrain: 'city', terrainAmp: 40, groundColor: 0x27313a, waterColor: 0x0a3550,
    clouds: 45, cloudColor: 0xc9d8e4, cloudOpacity: 0.6,
    weather: { rain: 0.25, snow: 0, lightning: 0, turbulence: 0.35 }
  },
  storm: {
    name: 'STORM ZONE', sector: 'SECTOR F-6 · STORM ZONE',
    skyTop: 0x101d2b, skyBottom: 0x2f4457, sunColor: 0x9fb4c4, sunDir: [0.2, 0.3, 0.4], sunSize: 0.02,
    fogColor: 0x2c3d4e, fogDensity: 0.00062, stars: 0,
    terrain: 'ocean', terrainAmp: 420, groundColor: 0x33463a, waterColor: 0x0a3242,
    clouds: 150, cloudColor: 0x4a5d6e, cloudOpacity: 0.95,
    weather: { rain: 1, snow: 0, lightning: 1, turbulence: 0.85 }
  },
  airbase: {
    name: 'AIRBASE KESTREL', sector: 'SECTOR G-7 · MILITARY AIRBASE',
    skyTop: 0x1b5c8c, skyBottom: 0xc7e2ee, sunColor: 0xffe9c2, sunDir: [0.5, 0.5, 0.3], sunSize: 0.04,
    fogColor: 0xb2d0dd, fogDensity: 0.0005, stars: 0,
    terrain: 'airbase', terrainAmp: 60, groundColor: 0x5a6a4a, rockColor: 0x555b60,
    clouds: 55, cloudColor: 0xffffff, cloudOpacity: 0.7,
    weather: { rain: 0, snow: 0, lightning: 0, turbulence: 0.2 }
  },
  skyfortress: {
    name: 'VOID SKY FORTRESS', sector: 'SECTOR H-8 · SKY FORTRESS',
    skyTop: 0x1c2c4a, skyBottom: 0xa6b8cf, sunColor: 0xffd7b0, sunDir: [-0.35, 0.42, -0.4], sunSize: 0.035,
    fogColor: 0x9fb1c7, fogDensity: 0.0004, stars: 0,
    terrain: 'skyfortress', terrainAmp: 200, groundColor: 0x2c3b4c, rockColor: 0x41536a,
    clouds: 80, cloudColor: 0xffffff, cloudOpacity: 0.85,
    weather: { rain: 0, snow: 0, lightning: 0, turbulence: 0.3 }
  },
  night: {
    name: 'MIDNIGHT FRONT', sector: 'SECTOR I-9 · NIGHT BATTLEFIELD',
    skyTop: 0x050a16, skyBottom: 0x1b2c44, sunColor: 0xa9c4ff, sunDir: [-0.4, 0.5, -0.3], sunSize: 0.03,
    fogColor: 0x121e30, fogDensity: 0.0007, stars: 1,
    terrain: 'night', terrainAmp: 700, groundColor: 0x1a2530, rockColor: 0x2b3742,
    clouds: 40, cloudColor: 0x3a4a60, cloudOpacity: 0.55,
    weather: { rain: 0.15, snow: 0, lightning: 0, turbulence: 0.3 }
  },
  arena: {
    name: 'THE ECLIPSE CORE', sector: 'SECTOR Z-0 · FINAL BOSS ARENA',
    skyTop: 0x1a0608, skyBottom: 0x6b1d1d, sunColor: 0xff6a4a, sunDir: [0.2, 0.35, 0.5], sunSize: 0.06,
    fogColor: 0x3a1414, fogDensity: 0.00085, stars: 0.5,
    terrain: 'arena', terrainAmp: 500, groundColor: 0x2a1a1c, rockColor: 0x45262a,
    clouds: 60, cloudColor: 0x5a2b2b, cloudOpacity: 0.8,
    weather: { rain: 0, snow: 0, lightning: 0.6, turbulence: 0.6 }
  }
};

/* Opening cinematic — 8 shots. */
SB.DATA.INTRO = [
  { type: 'logo', duration: 4.5, lines: [] },
  { type: 'planet', duration: 6.0, lines: [
      { t: 0.6, who: 'NARRATOR', text: '2087. The Coral Strait has gone dark.' },
      { t: 3.0, who: 'NARRATOR', text: 'An organisation called VOID now controls the airspace.' }
  ]},
  { type: 'conflict', duration: 5.5, lines: [
      { t: 0.5, who: 'NARRATOR', text: 'Three civilian relays were cut in one night. The region is unstable.' }
  ]},
  { type: 'airbase', duration: 5.5, lines: [
      { t: 0.5, who: 'NARRATOR', text: 'Airbase Kestrel — the last allied staging point in the sector.' }
  ]},
  { type: 'jets', duration: 5.0, lines: [
      { t: 0.4, who: 'OPERATOR', text: 'Kestrel Ops to SKYBREAK flight line. All jets are fueled and armed.' }
  ]},
  { type: 'briefing', duration: 6.5, lines: [
      { t: 0.4, who: 'COMMANDER', text: 'Skybreak One, this is command. Your first operation is ready.' },
      { t: 3.2, who: 'COMMANDER', text: 'VOID drones are probing the strait. We need eyes on them — and guns if it comes to that.' }
  ]},
  { type: 'pilot', duration: 5.5, lines: [
      { t: 0.5, who: 'PILOT', text: 'Understood. Preparing for takeoff.' },
      { t: 2.6, who: 'OPERATOR', text: 'Flight systems are ready. You are cleared for the training zone.' }
  ]},
  { type: 'launch', duration: 5.0, lines: [
      { t: 0.4, who: 'COMMANDER', text: 'Good luck, pilot. Complete your mission.' }
  ]}
];

/* Ending cinematic after mission 10. */
SB.DATA.ENDING = [
  { type: 'planet', duration: 6.0, lines: [
      { t: 0.5, who: 'NARRATOR', text: 'The VOID Overlord falls. The Eclipse Core goes silent.' }
  ]},
  { type: 'airbase', duration: 6.0, lines: [
      { t: 0.5, who: 'OPERATOR', text: 'Skybreak One, the strait is clear. All allied channels are back online.' },
      { t: 3.2, who: 'COMMANDER', text: 'You held the line, pilot. The squadron owes you its wings.' }
  ]},
  { type: 'logo', duration: 5.0, lines: [
      { t: 0.4, who: 'NARRATOR', text: 'SKYBREAK SQUADRON — the skies are yours again.' }
  ]}
];
