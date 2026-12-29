# Laporan QA — SKYBREAK: AIR COMBAT

**Tanggal:** 29 Desember 2026  
**Build:** repository `langit-dan-baja`, branch `main`, pembaruan 1.1.0  
**Lingkungan:** Node.js 22, Chromium headless, WebGL SwiftShader/software rendering.  
**Perintah:** `npm run verify`

## Hasil otomatis

| Area | Hasil | Cara verifikasi |
|---|---|---|
| Sintaks semua JavaScript di `js/` dan `data/` | Lulus | `node --check` per file |
| Startup dan main menu | Lulus | Jalankan app di HTTP lokal melalui Chromium; cek menu aktif dan layar fatal tersembunyi |
| New Campaign dan Skip Intro | Lulus | Klik New Campaign, lewati intro, cek mode gameplay OP-01 |
| Input penerbangan keyboard | Lulus | Tekan W melalui Chrome DevTools Protocol; posisi pemain berubah |
| Jumlah definisi misi | Lulus | Runtime memuat 10 misi |
| Lifecycle start/dispose semua misi | Lulus | Semua definisi m01–m10 dapat start dan dispose pada runtime |
| Statistik kill dan best mission rating | Lulus | Hasil misi menaikkan kill satu kali; replay skor lebih baik menyimpan rank terbaik |
| Preset grafis | Lulus | Engine menerima LOW, MEDIUM, HIGH, ULTRA |
| Defend failure | Lulus | Station misi m05 dihancurkan; misi berakhir kalah dengan `PERIMETER LOST` |
| Transisi boss Warden | Lulus | Health di bawah threshold memindahkan fase ke 2 dan 3 |
| Save/reload | Lulus | ULTRA disimpan, halaman reload, setting dan profile termuat |
| Uncaught JavaScript exception | Tidak terdeteksi | Listener Runtime.exceptionThrown selama skenario test |

`tests/smoke-test.mjs` membuka browser terpisah dengan profil sementara. Test tersebut mengubah progress sintetis untuk membuka seluruh misi; ia tidak menyelesaikan misi melalui gameplay normal.

## Belum diuji

- Penyelesaian campaign penuh dari OP-01 sampai ending OP-10 dengan input pemain.
- Hit collision tiap jenis proyektil, variasi damage, dan semua special cooldown dalam dogfight penuh.
- AI ally, karena sistem wingman tempur belum tersedia.
- Mission replay dan reward pada browser profil pengguna.
- Reset progress end-to-end melalui UI dan konfirmasi.
- Uji touch nyata pada ponsel/tablet, rotasi layar, dan safe area perangkat.
- Pengukuran GPU fisik, stress test skala unit tinggi, durasi panjang, dan memory profiling.
- Browser selain Chromium.
- Save lintas tab/perangkat atau sinkronisasi akun; save saat ini lokal.

## Menjalankan ulang QA

Dari root repo jalankan:

```bash
npm run verify
```

Chromium harus tersedia pada `PATH`. Untuk binary lain, set `CHROME_BIN=/path/to/chromium` sebelum menjalankan perintah.

Jalankan game secara lokal dengan:

```bash
python3 -m http.server 8080
```

Buka `http://localhost:8080`. Untuk mode iframe Perang Nusantara, gunakan HTTP lokal, bukan hanya membuka `index.html` sebagai `file://`.
