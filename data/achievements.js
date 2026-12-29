/* ==========================================================================
   SKYBREAK: AIR COMBAT — data/achievements.js
   Each achievement is checked against the saved pilot profile.
   ========================================================================== */
SB.DATA.ACHIEVEMENTS = [
  { id: 'first_flight', name: 'FIRST FLIGHT', desc: 'Complete Mission 01 — First Flight.', icon: '✈', check: function (p) { return !!p.missions.m01; } },
  { id: 'first_victory', name: 'FIRST VICTORY', desc: 'Complete any mission.', icon: '★', check: function (p) { return Object.keys(p.missions).length > 0; } },
  { id: 'sky_defender', name: 'SKY DEFENDER', desc: 'Defend Airbase Kestrel in Mission 05 — Iron Wall.', icon: '⛨', check: function (p) { return !!p.missions.m05; } },
  { id: 'perfect_mission', name: 'PERFECT MISSION', desc: 'Earn an S rating on any mission.', icon: '◆', check: function (p) { return Object.keys(p.missions).some(function (k) { return p.missions[k].bestRating === 'S'; }); } },
  { id: 'boss_hunter', name: 'BOSS HUNTER', desc: 'Destroy a VOID boss aircraft.', icon: '☠', check: function (p) { return (p.stats.bossKills || 0) > 0; } },
  { id: 'campaign_complete', name: 'CAMPAIGN COMPLETE', desc: 'Complete all ten campaign missions.', icon: '⬟', check: function (p) { return !!p.missions.m10; } },
  { id: 'elite_pilot', name: 'ELITE PILOT', desc: 'Reach pilot level 10.', icon: '✦', check: function (p) { return p.level >= 10; } },
  { id: 'ace', name: 'ACE', desc: 'Destroy 100 enemy aircraft.', icon: '⚔', check: function (p) { return (p.stats.kills || 0) >= 100; } },
  { id: 'collector', name: 'COLLECTOR', desc: 'Unlock four or more aircraft.', icon: '▣', check: function (p) { return p.unlockedAircraft.length >= 4; } },
  { id: 'unstoppable', name: 'UNSTOPPABLE', desc: 'Complete five missions.', icon: '➤', check: function (p) { return Object.keys(p.missions).length >= 5; } },
  { id: 'overdrive', name: 'OVERDRIVE', desc: 'Use special abilities 20 times.', icon: '⚡', check: function (p) { return (p.stats.specialsUsed || 0) >= 20; } },
  { id: 'veteran', name: 'VETERAN', desc: 'Reach pilot level 5.', icon: '❖', check: function (p) { return p.level >= 5; } }
];
