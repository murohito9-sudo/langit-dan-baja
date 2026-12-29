# LANGIT DAN BAJA — KAMPANYE & PERANG NUSANTARA

Build integrasi awal yang menyatukan game modular SKYBREAK dan mode perang V5. SKYBREAK tetap menjadi shell, hangar, serta penyimpanan utama. Perang Nusantara dimuat dari `war/index.html` di iframe same-origin dan menggunakan Three.js r128 lokal (`vendor/three.min.js`); bentuk model pemain jet, tank, dan kapal induk serta simulasi V5 dipertahankan.

## Cara menjalankan

1. Ekstrak ZIP repository, atau clone repo `langit-dan-baja`.
2. Dari folder root repo jalankan `python3 -m http.server 8080`.
3. Buka `http://localhost:8080` di Chrome, Edge, atau Firefox modern.
4. Pilih **KAMPANYE · MULAI** untuk campaign atau **PERANG NUSANTARA** untuk mode perang.

Jika browser membatasi iframe/penyimpanan saat dibuka sebagai `file://`, jalankan server lokal (tetap offline):

```bash
cd SKYBREAK
python3 -m http.server 8080
```

Kemudian buka `http://localhost:8080`. Audio browser baru dapat aktif setelah klik pertama.

## Mode dan kontrol

Menu menyediakan **KAMPANYE · MULAI** (SKYBREAK, sepuluh misi) dan **PERANG NUSANTARA**. Hangar, profil pilot, XP, kredit, achievement, pengaturan, dan key save tetap berada di SKYBREAK. Keluar dari perang memakai tombol **KEMBALI** atau tombol shell **KEMBALI KE MENU**.

### Kampanye SKYBREAK — desktop

| Aksi | Tombol |
|---|---|
| Arah / pitch | W A S D atau tombol panah |
| Boost | Shift |
| Tembak | Spasi |
| Special pesawat | Q atau E |
| Airbrake | X atau Ctrl |
| Pause | Esc atau P |
| Hangar | Seret model dengan mouse untuk memutar |

### Perang Nusantara — desktop

| Aksi | Tombol |
|---|---|
| Jet: naik/turun; kendaraan darat/laut: maju/mundur | W / S atau ↑ / ↓ |
| Belok | Q / E atau ← / → |
| Boost | Shift |
| Tembak | Spasi |
| Pindah ke kapal induk | A |
| Pindah ke tank | Z |
| Tukar jet/tank | V |
| Auto-fire | M |
| Salvo auto-aim jet | C |
| Salvo 20 rudal | N |
| Salvo 12 bom | B |

Darah perang tidak terbatas sesuai V5. Kampanye tetap menggunakan sistem damage SKYBREAK. Kontrol sentuh V5 memuat tombol WASD/QE, pergantian Jet/Tank, Kapal, Tank, turbo, rudal, bom, Auto M, AIM, dan tembak. Pada kapal induk, Q/E membelokkan kapal dan W/S mengatur gerak.

**Pemisahan konflik tombol:** Q dan A mempunyai fungsi berbeda di tiap mode. Kontrol aktif mengikuti mode yang sedang tampil; tombol perang tidak diproses oleh input kampanye. Header perang merangkum kontrol yang paling penting.

## Progres dan grafis

Perang mengirim skor dan jumlah unit musuh yang dieliminasi ke profil SKYBREAK saat keluar. Rumus reward integrasi saat ini: XP = `min(2500, floor(kill × 2 + score / 500))`; kredit = `min(1800, floor(kill × 1.5 + score / 1000))`. Save tetap menggunakan localStorage `skybreak_save`; save versi lama tetap dimuat lewat validator/migrasi SKYBREAK.

Preset grafis campaign yang tersedia: **LOW, MEDIUM, HIGH, ULTRA**. Saat mode perang dibuka, level preset tersebut diteruskan ke V5 untuk mengatur skala resolusi dan sejumlah efek rendering. Performa tetap bergantung pada GPU/perangkat.

## Struktur ringkas

- `index.html`: shell/menu SKYBREAK dan frame mode perang.
- `js/war-bridge.js`: lifecycle frame, pengiriman pengaturan, reward perang ke profil.
- `war/index.html`: game V5, diadaptasi dari file sumber untuk memakai vendor lokal dan tombol kembali.
- `js/`, `data/`, `css/`, `vendor/`: modul kampanye SKYBREAK asli.

Tidak ada permintaan jaringan eksternal dari game saat bermain; Three.js disertakan secara lokal.

## Fitur yang dibawa ke build

**Kampanye:** enam pesawat SKYBREAK dengan skin dan upgrade, sepuluh misi/lingkungan, lima kelas musuh dan boss tiga fase, AI musuh, objective dan reward, achievement, briefing/cinematic, hangar 3D, radar/HUD, audio Web Audio, pengaturan, kontrol keyboard/sentuh, dan save profil. Implementasinya tetap memakai modul dan data SKYBREAK.

**Perang Nusantara:** 30 unit kawan, 1.700 unit musuh awal, 8 sektor, peta 11.000 × 11.000, kota/pelabuhan/pangkalan, level perang, jet/tank/kapal induk pemain, darah tak terbatas, AI dan senjata V5, salvo bom/rudal, minimap, audio, pantulan air, PBR, LOD, InstancedMesh, pooling, shader pascaproses serta preset/resolusi dinamis. Logika/model V5 tetap dibawa dalam satu entry HTML perang untuk mengurangi risiko mengubah geometri yang diminta dipertahankan.

## Hasil uji yang benar-benar dijalankan

Pengujian menggunakan Chromium headless dengan SwiftShader/software rendering. Karena itu uji render dan performa bukan representasi GPU/perangkat nyata.

| Uji | Hasil |
|---|---|
| Menu SKYBREAK tampil pada desktop; tangkapan layar diperiksa dan tidak hitam | LULUS |
| `file://.../index.html` membuka menu utama dengan Three.js lokal | LULUS untuk menu; interaksi lintas-frame file URL tidak seluruhnya terverifikasi |
| V5 termuat di frame gabungan melalui HTTP lokal; HUD, minimap, menu perang, dan tombol kembali terlihat | LULUS |
| JavaScript `war-bridge.js`, inline JS V5, `engine.js`, dan `ui.js` lolos `node --check` | LULUS |
| Tidak ada pemanggilan CDN Three.js di mode perang | LULUS |
| Mulai perang, pergantian kendaraan via keyboard terpantau pada HUD: Jet → Tank → Kapal Induk → Jet | LULUS |
| Formula reward bridge dihitung pada uji sintetis dan profil `skybreak_save` bertahan setelah reload; source validation ditambahkan setelah uji itu | PARSIAL — pengiriman reward final dari frame perang belum terverifikasi end-to-end |
| Save lama dengan pilot `LEGACY`, XP 1234, kredit 5678 pada key `skybreak_save` dimuat tanpa hilang | LULUS |
| Kampanye: memulai misi, damage, pergantian level, dan semua loop gameplay | BELUM diuji ulang pada build gabungan |
| Steering/menembak aktual untuk tiga kendaraan serta sentuh di HP | BELUM diuji; uji baru membuktikan pergantian mode kendaraan via keyboard |
| Masuk-keluar perang berulang, pemeriksaan kebocoran memori/objek | BELUM diuji |
| Uji browser nyata / GPU dan perilaku iframe `file://` lintas browser | BELUM diuji |

## Status yang perlu diketahui

Build 1.1.0 sudah menjalankan smoke test Chromium untuk startup, OP-01, gerak keyboard, lifecycle sepuluh misi, defend failure, fase Warden, progression, dan save/reload. Menu, briefing, dan sebagian besar teks kampanye masih berbahasa Inggris; lokalisasi seluruh campaign ke Bahasa Indonesia belum selesai. Laporan test yang lebih lama di atas berasal dari build integrasi awal; cakupan dan hasil pembaruan terbaru tercatat di `docs/testing-report.md`. Full campaign playthrough, perangkat touch nyata, dan GPU fisik belum diuji.

## Pembaruan SKYBREAK: AIR COMBAT 1.1.0

Pembaruan ini menyamakan preset grafis campaign menjadi empat tingkat, menghilangkan hitungan kill ganda, memperbaiki best mission rank, dan memastikan save tertunda di-flush saat halaman tersembunyi atau ditutup. Smoke test Chromium mencakup startup, peluncuran OP-01, input terbang, lifecycle sepuluh misi, defend failure, fase Warden, progression, dan save/reload.

Jalankan QA dengan `npm run verify`. Laporan dan spesifikasi tersedia pada [`docs/project-audit.md`](docs/project-audit.md), [`docs/game-design.md`](docs/game-design.md), dan [`docs/testing-report.md`](docs/testing-report.md). Test otomatis tidak menggantikan playthrough manual penuh, uji perangkat sentuh, atau pengukuran GPU fisik. Gap seperti wingman AI dan dua boss yang belum dibuat dicatat di audit.
