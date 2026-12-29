# Audit proyek SKYBREAK: AIR COMBAT

Audit ini membaca source repository `murohito9-sudo/langit-dan-baja`, bukan hanya README. Pemeriksaan source dilakukan pada 29 Desember 2026. Hasil uji otomatis yang tercantum di sini berasal dari `tests/smoke-test.mjs` pada Chromium headless dengan SwiftShader.

## Ringkasan

Repo sudah merupakan game browser 3D yang dapat dimainkan, bukan mockup. Entry point menggunakan HTML/CSS, JavaScript klasik, dan Three.js r128 lokal. Loop kampanye berjalan di `js/main.js`; mode Perang Nusantara adalah game terpisah di iframe, dengan bridge reward dan setting melalui `js/war-bridge.js`.

Kampanye memuat 10 definisi misi, enam pesawat, lima tipe musuh reguler, dua boss, beberapa jenis objective, model prosedural, AI musuh, combat, hanggar, HUD, audio sintetis, profil, upgrade, pencapaian, dan localStorage. Uji otomatis sudah mencakup startup sampai beberapa subsistem inti. Uji tersebut belum merupakan playthrough manusia lengkap.

## Struktur dan sistem yang ditemukan

| Sistem | Lokasi utama | Status source |
|---|---|---|
| Shell, menu, briefing, HUD, overlay | `index.html`, `css/main.css`, `js/interface/ui.js` | Ada dan terhubung |
| Loop, mode, misi, input dan resize | `js/main.js` | Loop `requestAnimationFrame` tunggal; delta time dibatasi |
| Three.js scene, kamera dan tier grafis | `js/engine/engine.js` | LOW/MEDIUM/HIGH/ULTRA |
| Dunia, terrain dan cuaca visual | `js/engine/world.js`, `js/engine/sky.js`, `data/world.js` | Procedural; kondisi cuaca belum semua memengaruhi flight |
| Flight dan pesawat | `js/aircraft/player.js`, `js/aircraft/models.js`, `data/aircraft.js` | Enam model parametrik; stats dipakai flight derivation |
| Combat, projectile pool dan target | `js/combat/combat.js` | Projectile dibatasi dengan pool |
| Enemy AI dan boss | `js/enemies/enemies.js`, `data/enemies.js` | FSM musuh; pola boss multi-fase |
| Misi dan objective | `js/missions/missions.js`, `data/missions.js` | 10 misi; reach/destroy/survive/defend/boss |
| Save dan progression | `js/core/state.js`, `js/core/storage.js` | localStorage berversi, normalisasi data, rewards dan unlock |
| Mode Perang Nusantara | `war/index.html`, `js/war-bridge.js` | Game terpisah dalam iframe; bukan encounter campaign |

## Perbaikan dalam pembaruan ini

- Pilihan graphics UI kini hanya menampilkan empat preset yang benar-benar didukung engine dan save validator. Sebelumnya UI juga menawarkan EXTREME/CINEMATIC, tetapi engine campaign tidak mengenalinya.
- Statistik kill kini bertambah satu kali pada hasil misi. Sebelumnya kill dihitung saat musuh mati dan kembali dihitung saat reward misi diterapkan.
- Best mission rank dihitung ulang dari best score yang tersimpan. Perbandingan string rank pada replay tidak memberi urutan rank yang benar.
- Save tertunda kini dapat di-flush pada `pagehide` dan ketika dokumen menjadi hidden. Profil juga memvalidasi label rank terhadap `S/A/B/C`.
- Tes otomatis browser ditambahkan tanpa library npm eksternal.

## Fitur lama yang dipertahankan

Game shell, menu, campaign data, enam pesawat, aircraft selection/hangar, flight model, kontrol keyboard dan touch, senjata arcade, AI musuh, objective misi, boss Warden dan Overlord, radio subtitle, audio Web Audio, profil, progression, upgrade, achievements, save localStorage, serta iframe mode Perang Nusantara tetap berada di source tree.

## Gap dan bug yang diketahui dari source

- **Allied AI belum ada sebagai unit tempur.** Dialog menyebut wingman dan skuadron, tetapi tidak ditemukan manager ally/wingman yang terbang dan bertempur bersama pemain.
- **Dua dari empat boss yang diminta belum tersedia.** Data boss berisi Warden dan Overlord. Guardian aircraft adalah enemy reguler, bukan boss; Night Hunter dan Storm Colossus belum menjadi encounter tersendiri.
- **Skala encounter campaign masih kecil.** Spawn limit di banyak objective adalah 2–4 musuh aktif, bukan pertempuran udara masif.
- **Wave system tidak berdiri sendiri.** Beberapa misi menyusun objective destroy/survive seperti wave, tetapi belum ada manager wave lima tahap, counter wave global, atau announcement generik.
- **Cuaca sebagian besar atmosfer.** Rain, snow dan lightning punya efek visual; field `weather.turbulence` belum menjadi gangguan flight model.
- **Model/audio berasal dari procedural geometry dan Web Audio.** Repo tidak menyertakan koleksi file model atau musik rekaman. Audio sintetis dan model prosedural adalah aset runtime saat ini.
- **Save lokal saja.** Data terikat browser/perangkat dan tidak sinkron ke cloud.
- **Full playthrough belum diuji.** Smoke test menguji semua misi dapat start/dispose dan memverifikasi sejumlah logika terisolasi. Test ini tidak menyelesaikan sepuluh misi lewat input pemain.
- **Device QA belum dijalankan.** Touch layout responsif pada CSS, tetapi tidak ada uji tangan pada perangkat nyata. Kinerja GPU fisik juga belum diukur.

## Catatan implementasi yang diverifikasi

Objective defend di `Mission.createStation()` sudah mengakhiri misi dengan `PERIMETER LOST` ketika health station menjadi nol. Smoke test mengonfirmasi perilaku itu pada Mission 05. Karena itu temuan audit yang menyebut base destruction tidak mengakhiri misi tidak berlaku untuk source yang diuji.

Engine memakai `requestAnimationFrame` tunggal dalam `Main.loop`, membatasi delta time, dan menurunkan preset bila FPS rata-rata berada di bawah ambang selama jendela pengukuran. Model musuh memakai template dan shared geometry, sehingga instance yang mati dilepas dari scene tanpa menghancurkan resource template yang masih dipakai.

## Urutan pengembangan berikutnya

1. Tambahkan uji gameplay deterministik untuk combat collision, damage, special cooldown, save reset, reward replay, dan objective tiap tipe.
2. Implementasikan wingman manager beserta formation, status, komunikasi, dan contribution combat.
3. Bangun wave manager yang terpisah dari urutan objective dan kalibrasikan batas unit per preset/device.
4. Tambahkan dua boss tersisa hanya setelah desain perilaku, model, fase, audio, dan reward disetujui.
5. Terapkan turbulensi sebagai efek ringan dan terbaca di HUD, atau revisi briefing agar efek cuaca disebut visual saja.
6. Jalankan playthrough manusia dari OP-01 hingga OP-10, lalu uji kontrol sentuh di perangkat dan profil GPU yang mewakili target.
