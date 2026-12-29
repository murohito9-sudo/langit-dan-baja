# SKYBREAK: AIR COMBAT — Game Design Document

## High concept

SKYBREAK: AIR COMBAT adalah campaign arcade jet fighter single-player di dunia fiksi tahun 2087. Pemain menerbangkan pesawat SKYBREAK melawan armada drone VOID dalam dogfight berbasis arcade. Mode kampanye berfokus pada misi terstruktur, objective yang berubah, gelombang musuh per encounter, dan dua boss yang sudah ada di build.

Referensi pengalaman adalah Ace Combat 7 dan Project Wingman. Desain, karakter, worldbuilding, geometri, audio, serta dialog proyek dibuat sendiri. Tidak menyalin aset atau cerita dari referensi.

## Dunia dan karakter

Konflik Selat dimulai ketika jaringan militer privat VOID melumpuhkan tiga relay sipil dalam satu malam. Armada drone otomatisnya menguasai jalur pelayaran Coral Strait dan memutus kawasan dari daratan utama. Airbase Kestrel menjadi pangkalan sekutu terakhir di sektor itu.

SKYBREAK adalah skuadron pilot elit yang bertugas mempertahankan koridor udara. VOID adalah jaringan bernama Vanguard of Order and Integrated Defence. Pada Operation Eclipse, pemain mengetahui bahwa VOID Overlord merupakan kecerdasan inti armada, bukan komandan manusia.

| Karakter | Peran | Fungsi cerita |
|---|---|---|
| Cmdr. Elena Voss | Komandan skuadron, Kestrel Actual | Menetapkan prioritas operasi dan mengarahkan misi |
| Lt. Mira Chen | Operator penerbangan | Informasi objective, cuaca, dan status kontak |
| Skybreak One | Pilot pemain | Pusat kendali cerita; callsign dapat dikembangkan melalui profil |
| Lt. Arjun Vega | Wingman, Skybreak Two | Dialog dukungan dan informasi pertempuran |
| Lt. Nora Halo | Pilot recon, Skybreak Three | Misi pengintaian dan alur Lost Squadron |
| VOID Overlord | Inti armada VOID | Antagonis final dan boss Mission 10 |

## Pengalaman pemain

Pemain harus merasa mengendalikan jet dengan respons cepat, mampu memulihkan arah setelah manuver, dan dapat membaca ancaman tanpa instrumen simulasi yang rumit. Informasi utama selalu disajikan lewat health/armor/energy, target box, radar, objective, special cooldown, kecepatan, serta boss bar.

Kontrol dasar: WASD atau panah untuk pitch/yaw, Shift untuk boost, Space untuk cannon, Q/E untuk special, X/Ctrl untuk brake, Escape/P untuk pause. Touch menggunakan virtual stick dan tombol fire, special, boost, brake, pause.

## Core loops

**Combat loop:** temukan target → masuk dalam cone target → tembak cannon atau gunakan special → hindari serangan → baca hit/damage feedback → kumpulkan skor dan selesaikan objective.

**Mission loop:** pilih misi yang sudah terbuka → baca briefing dan threat intel → terbang di lingkungan sesuai misi → selesaikan objective berurutan → evaluasi secondary objective → terima rating/reward → buka misi berikutnya.

**Progression loop:** dapatkan XP/kredit → naik level dan membuka pesawat → belanjakan kredit untuk upgrade → uji build pesawat pada replay atau misi berikutnya. Data campaign disimpan secara lokal.

## Aircraft roster

| Pesawat | Gaya main | Special |
|---|---|---|
| SKY-01 Falcon | Jet serbaguna untuk awal campaign | Nova missiles |
| SKY-02 Phantom | Pesawat serbaguna dengan profil berbeda | Phase burst |
| SKY-03 Raptor | Intercept dan target pressure | Rail shot |
| SKY-04 Vortex | Kontrol dan burst area | Pulse |
| SKY-05 Titan | Daya tahan dan mitigasi serangan | Shield |
| SKY-06 Specter | Offensive tempo tinggi | Overdrive |

Data base, siluet prosedural, warna, statistik, harga/unlock, upgrade, skin, dan special berada di `data/aircraft.js` serta `js/aircraft/models.js`. Upgrade diterjemahkan menjadi nilai turunan flight dan combat di `js/core/state.js` dan `js/aircraft/player.js`.

## Musuh dan boss

Musuh reguler adalah Scout, Interceptor, Heavy, Elite, dan Guardian. AI memakai perilaku patrol, detect, pursuit, attack, evade, dan retreat. Perbedaan kecepatan, turning, durability, burst, range, evade chance, dan wobble berasal dari `data/enemies.js`.

Build ini memiliki dua boss dengan tiga fase yang mengubah posisi dan pola serangan:

- **VOID Warden:** orbit/cannon, strafe/spread, charge/ring. Dapat memanggil minion.
- **VOID Overlord:** orbit/cannon, strafe/spiral, charge/storm. Merupakan encounter final.

Threshold fase diperiksa dari persentase health. Momen perubahan fase menambahkan invulnerability singkat sebagai transisi telegraph. Health bar serta radio mengikuti phase event.

## Campaign dan objective

| Misi | Fokus | Lingkungan |
|---|---|---|
| OP-01 First Flight | Training gate dan tiga scout | Coral Strait |
| OP-02 Enemy Contact | Scout kemudian interceptor | Coral Strait |
| OP-03 Storm Breaker | Scout/interceptor dan heavy dalam badai | Storm Zone |
| OP-04 Silent Skies | Relay survey lalu patroli | Frostline Peaks |
| OP-05 Iron Wall | Pertahanan base dan assault terakhir | Airbase Kestrel |
| OP-06 Lost Squadron | Beacon, rescue zone, pursuit flight | Ironspine Range |
| OP-07 Burning Horizon | Empat objective battlegroup | Dune Basin |
| OP-08 Operation Eclipse | Elite guard, relay, guardian | Midnight Front |
| OP-09 Last Defense | Pertahanan, escort, VOID Warden | VOID Sky Fortress |
| OP-10 SKYBREAK | Eclipse guard dan VOID Overlord | Eclipse Core |

Jenis objective runtime: `reach`, `destroy`, `survive`, `defend`, dan `boss`. Setiap objective dapat mengirim radio, memperbarui HUD, dan menentukan kondisi mission completion/failure. Misi selanjutnya terkunci sampai misi sebelumnya disimpan sebagai completed.

## Lingkungan

Sepuluh preset lingkungan campaign tersedia: Coral Strait ocean, Ironspine mountains, Dune Basin desert, Frostline snow, Neo-Kestrel city, storm zone, Airbase Kestrel, VOID Sky Fortress, Midnight Front, dan Eclipse Core. Terrain, fog, pencahayaan, sky, awan, rain/snow/lightning dipilih dari `data/world.js` dan dibuat oleh engine procedural.

Untuk versi ini, turbulensi cuaca belum memengaruhi kontrol pesawat. Efek cuaca terutama visual. Perubahan ini dicatat sebagai gap agar tidak diklaim sebagai sistem flight yang sudah jadi.

## UI, audio, dan save

Menu menyediakan new/continue, mission select, hangar, profile, achievements, settings, serta Perang Nusantara. Kampanye memakai audio Web Audio sintetis untuk engine, cannon, alarm, hit, ledakan, dan radio cue. Dialog radio ditampilkan sebagai subtitle; tidak ada rekaman voice actor atau soundtrack audio file dalam repo saat ini.

Save menggunakan key localStorage `skybreak_save`, dengan version marker, field validation, migrasi sederhana, dan recovery untuk JSON rusak. Setting, profile, aircraft unlock, upgrade, skins, achievements, misi dan hasil disimpan pada perangkat browser. Save bukan akun cloud.

## Arsitektur teknis

| Lapisan | Modul |
|---|---|
| Boot, state, loop, scene transitions | `js/main.js` |
| Engine, renderer, resize, preset quality | `js/engine/engine.js` |
| Dunia/terrain/sky/particles | `js/engine/world.js`, `sky.js`, `particles.js` |
| Input, storage, profile, audio, util | `js/core/` |
| Aircraft models and flight | `js/aircraft/models.js`, `player.js` |
| Targeting, projectile, damage feedback | `js/combat/combat.js` |
| Enemy state machines dan boss | `js/enemies/enemies.js` |
| Mission runtime, objectives, score | `js/missions/missions.js` |
| Menu/HUD/hangar/cinematic | `js/interface/` |
| Data-driven balance/lore | `data/` |
| War mode iframe integration | `war/index.html`, `js/war-bridge.js` |

Scripts dimuat berurutan oleh `index.html`. Game berjalan tanpa bundler dan tanpa CDN. Three.js r128 berada di `vendor/three.min.js`.

## Kriteria desain untuk iterasi selanjutnya

- Setiap penambahan objective harus menambahkan handler runtime dan tes yang memicu kondisi sukses dan gagal.
- Setiap special aircraft harus dapat diuji biaya energy, cooldown, effect, dan kondisi target.
- Boss baru perlu tiga pola fase, telegraph, damage path, reward, dan hasil defeated yang bisa disimpan.
- Wingman AI perlu unit, formation, target selection, damage, survival state, radio event, serta budget performa yang dibatasi.
- Wave manager harus membuat counter dan announcement dari spawn/kill nyata, bukan teks kosmetik.
- Graphics preset wajib memengaruhi pixel ratio, shadow, terrain detail, cloud/particle density dan pilihan tersebut bertahan setelah reload.
