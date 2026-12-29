/* ==========================================================================
   SKYBREAK: AIR COMBAT — data/missions.js
   Ten-mission campaign. Objective types: reach | destroy | survive | defend | boss
   ========================================================================== */
SB.DATA.MISSIONS = [
  {
    id: 'm01', num: 1, code: 'OP-01', name: 'FIRST FLIGHT', env: 'ocean',
    brief: 'Welcome to SKYBREAK, pilot. Before VOID reaches the strait you will run a check flight over the Coral Strait: four training gates, then a live-fire test against three scout drones that wandered into the zone.',
    intel: 'No hostile air cover is expected. This is a systems check — learn the controls, the camera and the HUD.',
    objectives: [
      { type: 'reach', count: 4, radius: 150, label: 'Fly through the training gates', lines: [{ who: 'OPERATOR', text: 'Skybreak One, flight systems are green. Follow the amber gates — they will lead you through the training corridor.' }] },
      { type: 'destroy', count: 3, types: ['scout'], spawn: { count: 3, interval: 2.2, maxAlive: 3 }, label: 'Destroy the scout drones', lines: [{ who: 'COMMANDER', text: 'Three VOID scout drones are probing the corridor. Lock them with your targeting system and open fire.' }] }
    ],
    secondary: { type: 'nodamage', label: 'Complete the mission without taking damage', xp: 80, credits: 100 },
    dialogue: [
      { t: 1.0, who: 'COMMANDER', text: 'Skybreak One, this is command. Your first operation is ready.' },
      { t: 4.5, who: 'PILOT', text: 'Understood. Preparing for takeoff.' },
      { t: 8.0, who: 'OPERATOR', text: 'Flight systems are ready. You are cleared for the training zone.' }
    ],
    reward: { xp: 300, credits: 400 }, par: 900,
    unlockNext: 'm02'
  },
  {
    id: 'm02', num: 2, code: 'OP-02', name: 'ENEMY CONTACT', env: 'ocean',
    brief: 'VOID has pushed its drone screen into the strait. Clear three contact waves, including the first interceptor flight, and confirm the target-lock system under combat conditions.',
    intel: 'Scout drones weave and break off after each pass. Interceptors will chase you — use boost to break their line.',
    objectives: [
      { type: 'destroy', count: 5, types: ['scout'], spawn: { count: 5, interval: 2.0, maxAlive: 3 }, label: 'Clear the scout screen', lines: [{ who: 'OPERATOR', text: 'Contact. Scout drones inbound from the east. They are fast and they zigzag.' }] },
      { type: 'destroy', count: 4, types: ['interceptor'], spawn: { count: 4, interval: 2.6, maxAlive: 2 }, label: 'Break the interceptor flight', lines: [{ who: 'COMMANDER', text: 'Interceptor flight on your six. They will chase — use boost, then turn back on them.' }] }
    ],
    secondary: { type: 'kills', count: 9, label: 'Destroy every enemy before the last wave ends', xp: 100, credits: 120 },
    dialogue: [
      { t: 1.0, who: 'COMMANDER', text: 'Skybreak One, VOID is testing our line. They sent drones. Clear them.' },
      { t: 6.0, who: 'VEGA', text: 'Skybreak Two on station. I will keep the eastern corridor open. You take the lead.' }
    ],
    reward: { xp: 450, credits: 500, unlockAircraft: 'phantom' }, par: 2000,
    unlockNext: 'm03'
  },
  {
    id: 'm03', num: 3, code: 'OP-03', name: 'STORM BREAKER', env: 'storm',
    brief: 'A VOID strike group is moving under the storm front. Visibility is poor, turbulence is heavy and lightning will blind your instruments. Break the formation before it clears the cloud deck.',
    intel: 'Storm zone: low visibility, rain and turbulence. Heavy drones carry a five-shot burst — do not fly straight at them.',
    objectives: [
      { type: 'destroy', count: 6, types: ['scout', 'interceptor'], spawn: { count: 6, interval: 2.2, maxAlive: 3 }, label: 'Break the storm formation', lines: [{ who: 'OPERATOR', text: 'Weather is at the edge of the envelope. Your radar still works — trust it.' }] },
      { type: 'destroy', count: 3, types: ['heavy'], spawn: { count: 3, interval: 3.5, maxAlive: 2 }, label: 'Destroy the heavy drones', lines: [{ who: 'COMMANDER', text: 'Heavy drones above the cloud deck. They hit hard — keep moving.' }] }
    ],
    secondary: { type: 'time', seconds: 210, label: 'Clear the storm zone in under 3:30', xp: 120, credits: 150 },
    dialogue: [
      { t: 1.0, who: 'OPERATOR', text: 'Entering the storm zone. Lightning is close, stay off the peaks.' },
      { t: 5.0, who: 'COMMANDER', text: 'VOID is using the weather as cover. Find them and break the formation.' }
    ],
    reward: { xp: 550, credits: 600 }, par: 2600,
    unlockNext: 'm04'
  },
  {
    id: 'm04', num: 4, code: 'OP-04', name: 'SILENT SKIES', env: 'snow',
    brief: 'Reconnaissance run over the Frostline Peaks. Five VOID relay beacons are feeding data to their fleet. Fly the survey points and mark them — a clean pass gives us the whole VOID network map.',
    intel: 'Light air patrol only. Avoid the patrols and mark every beacon. The quieter the pass, the more data we recover.',
    objectives: [
      { type: 'reach', count: 5, radius: 130, label: 'Survey the five VOID relay beacons', lines: [{ who: 'OPERATOR', text: 'Survey beacons marked. Fly the amber markers in order, and keep your signature low.' }] },
      { type: 'destroy', count: 2, types: ['interceptor'], spawn: { count: 2, interval: 4.0, maxAlive: 2 }, label: 'Clear the patrol that spotted you', lines: [{ who: 'VEGA', text: 'They tagged you. Two interceptors inbound — put them down before they call the fleet.' }] }
    ],
    secondary: { type: 'time', seconds: 150, label: 'Finish the survey in under 2:30', xp: 130, credits: 160 },
    dialogue: [
      { t: 1.0, who: 'COMMANDER', text: 'Quiet flight, Skybreak One. We need their relay map, not a battle.' },
      { t: 7.0, who: 'HALO', text: 'Skybreak Three here. I flew this ridge yesterday — the beacons are along the valley line.' }
    ],
    reward: { xp: 500, credits: 550, unlockAircraft: 'raptor' }, par: 2200,
    unlockNext: 'm05'
  },
  {
    id: 'm05', num: 5, code: 'OP-05', name: 'IRON WALL', env: 'airbase',
    brief: 'VOID has found Airbase Kestrel. Hold the wall: the base perimeter must survive the assault while you break every attacking wave. If the perimeter falls, the squadron loses its only runway.',
    intel: 'Defend the perimeter for 75 seconds. Heavy drones will aim at the base — intercept them first.',
    objectives: [
      { type: 'defend', seconds: 75, targetHp: 140, types: ['scout', 'interceptor', 'heavy'], spawn: { interval: 2.6, maxAlive: 4, pool: ['scout', 'scout', 'interceptor', 'heavy'] }, label: 'Defend Airbase Kestrel', lines: [{ who: 'COMMANDER', text: 'Kestrel is under attack. Keep those drones off the perimeter!' }] },
      { type: 'destroy', count: 5, types: ['interceptor', 'heavy'], spawn: { count: 5, interval: 2.4, maxAlive: 3 }, label: 'Break the last assault group', lines: [{ who: 'OPERATOR', text: 'Perimeter is holding. One last group is coming in low from the west.' }] }
    ],
    secondary: { type: 'defendhp', fraction: 0.6, label: 'Keep the base above 60% integrity', xp: 150, credits: 180 },
    dialogue: [
      { t: 1.0, who: 'OPERATOR', text: 'Kestrel tower to Skybreak One. Base perimeter is armed and holding.' },
      { t: 4.0, who: 'COMMANDER', text: 'Iron Wall is go. Nothing gets through to the runway.' }
    ],
    reward: { xp: 650, credits: 700 }, par: 3200,
    unlockNext: 'm06'
  },
  {
    id: 'm06', num: 6, code: 'OP-06', name: 'LOST SQUADRON', env: 'mountains',
    brief: 'SKYBREAK Three went down in the Ironspine Range. Find Halo\'s beacon, hold the rescue corridor while the recovery team works, then cover the extraction.',
    intel: 'Halo is alive but her jet is down. VOID patrols are converging on the crash site — protect the recovery zone.',
    objectives: [
      { type: 'reach', count: 3, radius: 140, label: 'Follow the beacon trail to the crash site', lines: [{ who: 'OPERATOR', text: 'Halo\'s distress beacon is weak. Follow the markers up the ridge.' }] },
      { type: 'defend', seconds: 55, targetHp: 120, types: ['interceptor', 'elite'], spawn: { interval: 2.8, maxAlive: 3, pool: ['interceptor', 'interceptor', 'elite'] }, label: 'Protect the rescue zone', lines: [{ who: 'HALO', text: 'I hear your engines. Recovery team is moving — keep them off me!' }] },
      { type: 'destroy', count: 4, types: ['elite'], spawn: { count: 4, interval: 3.0, maxAlive: 2 }, label: 'Destroy the VOID pursuit flight', lines: [{ who: 'COMMANDER', text: 'Elite fighters inbound. They want our pilot. Do not let them through.' }] }
    ],
    secondary: { type: 'defendhp', fraction: 0.7, label: 'Keep the rescue zone above 70% integrity', xp: 160, credits: 200 },
    dialogue: [
      { t: 1.0, who: 'OPERATOR', text: 'Skybreak Three is down. Beacon is active — she is alive.' },
      { t: 6.0, who: 'COMMANDER', text: 'Get her home, Skybreak One.' }
    ],
    reward: { xp: 700, credits: 750, unlockAircraft: 'vortex' }, par: 3800,
    unlockNext: 'm07'
  },
  {
    id: 'm07', num: 7, code: 'OP-07', name: 'BURNING HORIZON', env: 'desert',
    brief: 'A full VOID battlegroup is crossing the Dune Basin toward the city. This is the largest engagement of the campaign — four waves, every enemy type, no room to retreat.',
    intel: 'Expect guardians escorting heavy drones. Kill the guardian first — it shields the formation.',
    objectives: [
      { type: 'destroy', count: 6, types: ['scout', 'interceptor'], spawn: { count: 6, interval: 1.8, maxAlive: 4 }, label: 'Break the forward screen', lines: [{ who: 'COMMANDER', text: 'All SKYBREAK flights, weapons free. First wave is entering the basin.' }] },
      { type: 'destroy', count: 4, types: ['heavy', 'interceptor'], spawn: { count: 4, interval: 2.4, maxAlive: 3 }, label: 'Destroy the heavy column', lines: [{ who: 'OPERATOR', text: 'Heavy drones in the second wave. They are heading for Neo-Kestrel.' }] },
      { type: 'destroy', count: 3, types: ['elite'], spawn: { count: 3, interval: 3.0, maxAlive: 2 }, label: 'Defeat the elite escort', lines: [{ who: 'VEGA', text: 'Elite fighters dropping in. They are fast — use the sun, come at them from above.' }] },
      { type: 'destroy', count: 1, types: ['guardian'], spawn: { count: 1, interval: 1.0, maxAlive: 1 }, label: 'Destroy the Guardian aircraft', lines: [{ who: 'COMMANDER', text: 'That is a Guardian. Big, slow, and it will not go down easy. Aim for the engines.' }] }
    ],
    secondary: { type: 'kills', count: 14, label: 'Destroy all 14 enemies in the battlegroup', xp: 200, credits: 240 },
    dialogue: [
      { t: 1.0, who: 'COMMANDER', text: 'Skybreak One, this is the biggest one yet. Four waves. Hold the horizon.' },
      { t: 5.0, who: 'HALO', text: 'I am back in the air. Skybreak Three is with you.' }
    ],
    reward: { xp: 800, credits: 850 }, par: 5200,
    unlockNext: 'm08'
  },
  {
    id: 'm08', num: 8, code: 'OP-08', name: 'OPERATION ECLIPSE', env: 'night',
    brief: 'Night strike on the VOID sky fortress. Fight through the elite guard, reach the command relay and pull the data core. What is on it will tell us who commands VOID.',
    intel: 'Night operations: low visibility, elite fighters with evasive behaviour. The relay is deep inside the fortress.',
    objectives: [
      { type: 'destroy', count: 4, types: ['elite'], spawn: { count: 4, interval: 2.6, maxAlive: 2 }, label: 'Break the elite night guard', lines: [{ who: 'OPERATOR', text: 'Eclipse is go. The guard flight is airborne — they know we are coming.' }] },
      { type: 'reach', count: 3, radius: 130, label: 'Reach the command relay', lines: [{ who: 'OPERATOR', text: 'Relay markers are live. Fly them and the data core is ours.' }] },
      { type: 'destroy', count: 2, types: ['guardian'], spawn: { count: 2, interval: 5.0, maxAlive: 2 }, label: 'Destroy the relay guardians', lines: [{ who: 'COMMANDER', text: 'Two Guardians are guarding the relay. Take them out and the fortress goes dark.' }] }
    ],
    secondary: { type: 'time', seconds: 260, label: 'Extract the data in under 4:20', xp: 180, credits: 220 },
    dialogue: [
      { t: 1.0, who: 'COMMANDER', text: 'Operation Eclipse. We are going into the dark, Skybreak One.' },
      { t: 8.0, who: 'OPERATOR', text: 'I am pulling the data core now... pilot, the Overlord is a VOID core intelligence. It is not a person.' }
    ],
    reward: { xp: 900, credits: 950, unlockAircraft: 'titan' }, par: 4800,
    unlockNext: 'm09'
  },
  {
    id: 'm09', num: 9, code: 'OP-09', name: 'LAST DEFENSE', env: 'skyfortress',
    brief: 'The VOID Warden is moving on Airbase Kestrel. Hold the line through two assault waves, then bring the Warden down before it reaches the base.',
    intel: 'The Warden is a VOID command ship with three combat phases. Its shield cycle changes the attack pattern each phase.',
    objectives: [
      { type: 'survive', seconds: 40, types: ['scout', 'interceptor'], spawn: { interval: 2.2, maxAlive: 4, pool: ['scout', 'interceptor', 'interceptor'] }, label: 'Hold the line against the first assault', lines: [{ who: 'COMMANDER', text: 'They are coming in waves. Hold the line until the Warden shows itself.' }] },
      { type: 'destroy', count: 4, types: ['interceptor', 'elite'], spawn: { count: 4, interval: 2.2, maxAlive: 3 }, label: 'Break the escort flight', lines: [{ who: 'VEGA', text: 'Escorts are screening the Warden. I will draw them off — you take the opening.' }] },
      { type: 'boss', boss: 'warden', label: 'Destroy the VOID WARDEN' }
    ],
    secondary: { type: 'nodamage', label: 'Defeat the Warden without taking damage', xp: 220, credits: 260 },
    dialogue: [
      { t: 1.0, who: 'COMMANDER', text: 'Last Defense. Everything we have built comes down to this line.' }
    ],
    reward: { xp: 1100, credits: 1200, unlockAircraft: 'specter' }, par: 7200,
    unlockNext: 'm10'
  },
  {
    id: 'm10', num: 10, code: 'OP-10', name: 'SKYBREAK', env: 'arena',
    brief: 'The Eclipse Core. The VOID Overlord is waiting at the heart of the storm. Clear its guard, then end the conflict for good.',
    intel: 'The Overlord has three phases. Each phase changes its movement and its weapon pattern. Stay on the core.',
    objectives: [
      { type: 'destroy', count: 4, types: ['elite', 'guardian'], spawn: { count: 4, interval: 3.0, maxAlive: 3, pool: ['elite', 'elite', 'guardian', 'elite'] }, label: 'Clear the Eclipse guard', lines: [{ who: 'COMMANDER', text: 'This is it, Skybreak One. Clear the guard and go for the Overlord.' }] },
      { type: 'boss', boss: 'overlord', label: 'Destroy the VOID OVERLORD' }
    ],
    secondary: { type: 'time', seconds: 300, label: 'Finish the Overlord in under 5:00', xp: 260, credits: 320 },
    dialogue: [
      { t: 1.0, who: 'OPERATOR', text: 'We are inside the Eclipse Core. Signal is clean — for now.' },
      { t: 5.0, who: 'COMMANDER', text: 'For Kestrel, for the squadron. End this, pilot.' }
    ],
    reward: { xp: 1500, credits: 1600 }, par: 9000,
    unlockNext: null
  }
];

SB.DATA.MISSIONS_BY_ID = {};
SB.DATA.MISSIONS.forEach(function (m) { SB.DATA.MISSIONS_BY_ID[m.id] = m; });
