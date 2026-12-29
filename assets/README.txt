SKYBREAK: AIR COMBAT — assets

This project ships with NO binary assets on purpose.

Every visual and audio element is generated procedurally at runtime:

- Aircraft, enemy and boss models .......... js/aircraft/models.js (loft / slab / prism builders)
- Terrain, water, city, airbase, arena ..... js/engine/world.js (heightmap + instanced props)
- Sky dome, clouds, rain, snow, lightning ... js/engine/sky.js (shader + sprite + points)
- Particle sprites / shockwave texture ..... js/engine/particles.js (canvas generated)
- Hangar grid texture ...................... js/interface/hangar.js (canvas generated)
- Music, engine, afterburner, wind, SFX ..... js/core/audio.js (Web Audio synthesis)

Only third-party file: vendor/three.min.js (Three.js r128, MIT License).

The empty folders below mirror the architecture described in README.md and are
kept as placeholders if real assets are added later.
