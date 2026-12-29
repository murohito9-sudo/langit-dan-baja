/* ==========================================================================
   SKYBREAK: AIR COMBAT — data/enemies.js
   Enemy definitions and boss phase scripts.
   ========================================================================== */
SB.DATA.ENEMIES = {
  scout: {
    id: 'scout', name: 'SCOUT DRONE', model: 'scout', color: 0x7a2b2b, accent: 0xff5a3c,
    hp: 26, speed: 104, turn: 1.75, radius: 9,
    fireRate: 1.9, burst: 2, damage: 6, bulletSpeed: 380, range: 520, prefer: 320,
    detect: 1400, score: 120, xp: 10, evade: 0.25, wobble: 1.2,
    ai: 'weave'
  },
  interceptor: {
    id: 'interceptor', name: 'INTERCEPTOR', model: 'interceptor', color: 0x5a1f24, accent: 0xff7a4a,
    hp: 46, speed: 126, turn: 1.5, radius: 11,
    fireRate: 1.45, burst: 3, damage: 8, bulletSpeed: 420, range: 620, prefer: 380,
    detect: 1600, score: 200, xp: 16, evade: 0.4, wobble: 0.6,
    ai: 'chase'
  },
  heavy: {
    id: 'heavy', name: 'HEAVY DRONE', model: 'heavy', color: 0x4a3a2a, accent: 0xffa040,
    hp: 115, speed: 68, turn: 0.72, radius: 17,
    fireRate: 2.3, burst: 5, damage: 10, bulletSpeed: 360, range: 660, prefer: 440,
    detect: 1500, score: 320, xp: 26, evade: 0.05, wobble: 0.2,
    ai: 'hold'
  },
  elite: {
    id: 'elite', name: 'ELITE FIGHTER', model: 'elite', color: 0x2a2030, accent: 0xff3d6a,
    hp: 95, speed: 136, turn: 1.95, radius: 12,
    fireRate: 1.0, burst: 3, damage: 10, bulletSpeed: 460, range: 680, prefer: 300,
    detect: 2000, score: 480, xp: 40, evade: 0.7, wobble: 0.8,
    ai: 'duel'
  },
  guardian: {
    id: 'guardian', name: 'GUARDIAN AIRCRAFT', model: 'guardian', color: 0x3a3a46, accent: 0xffb040,
    hp: 280, speed: 56, turn: 0.5, radius: 28,
    fireRate: 1.7, burst: 6, damage: 12, bulletSpeed: 380, range: 780, prefer: 520,
    detect: 2200, score: 800, xp: 70, evade: 0, wobble: 0.1,
    ai: 'hold'
  }
};

SB.DATA.BOSSES = {
  warden: {
    id: 'warden', name: 'VOID WARDEN', model: 'warden', color: 0x35323f, accent: 0xff7a2a,
    hp: 2200, speed: 52, turn: 0.55, radius: 46,
    fireRate: 1.1, burst: 4, damage: 11, bulletSpeed: 400, range: 900,
    score: 3000, xp: 260, detect: 4000,
    intro: [
      { who: 'OPERATOR', text: 'Skybreak One, a VOID command ship is breaking through the cloud deck. That is the Warden.' },
      { who: 'COMMANDER', text: 'Take it down before it reaches the base. Watch for its shield cycle.' }
    ],
    death: [
      { who: 'COMMANDER', text: 'Warden is down. Outstanding work, Skybreak One.' }
    ],
    phases: [
      { name: 'PHASE 1', hpAbove: 0.66, speedMul: 1.0, move: 'orbit', attack: 'cannon',    add: { type: 'scout', interval: 14, max: 3 } },
      { name: 'PHASE 2', hpAbove: 0.33, speedMul: 1.35, move: 'strafe', attack: 'spread',  add: { type: 'interceptor', interval: 16, max: 3 } },
      { name: 'PHASE 3', hpAbove: 0.0, speedMul: 1.6, move: 'charge', attack: 'ring',     add: { type: 'elite', interval: 18, max: 2 } }
    ]
  },
  overlord: {
    id: 'overlord', name: 'VOID OVERLORD', model: 'overlord', color: 0x2a1a24, accent: 0xff2f4a,
    hp: 4200, speed: 46, turn: 0.45, radius: 62,
    fireRate: 0.85, burst: 5, damage: 12, bulletSpeed: 420, range: 1100,
    score: 6000, xp: 520, detect: 6000,
    intro: [
      { who: 'VOID', text: 'SKYBREAK ONE. YOU HAVE REACHED THE ECLIPSE CORE. THIS IS WHERE YOUR SQUADRON ENDS.' },
      { who: 'COMMANDER', text: 'That voice — it is the VOID Overlord itself. Stay on its core, pilot. We are with you.' }
    ],
    death: [
      { who: 'VOID', text: 'SYSTEM... FAILURE...' },
      { who: 'COMMANDER', text: 'It is over. The Overlord is down. The strait is ours, Skybreak One.' }
    ],
    phases: [
      { name: 'PHASE 1', hpAbove: 0.66, speedMul: 1.0, move: 'orbit',  attack: 'cannon',   add: { type: 'scout', interval: 12, max: 4 } },
      { name: 'PHASE 2', hpAbove: 0.33, speedMul: 1.3, move: 'strafe', attack: 'spiral',   add: { type: 'interceptor', interval: 14, max: 4 } },
      { name: 'PHASE 3', hpAbove: 0.0, speedMul: 1.55, move: 'charge', attack: 'storm',   add: { type: 'elite', interval: 15, max: 3 } }
    ]
  }
};
