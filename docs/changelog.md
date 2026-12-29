# Changelog

## 1.1.0 — 2026-12-29

- Menyamakan pilihan preset grafis campaign menjadi LOW, MEDIUM, HIGH, dan ULTRA agar UI, renderer, dan save validation menggunakan daftar yang sama.
- Menghapus hitungan kill saat event kematian musuh karena hasil misi sudah menambahkan kill ke statistik profil.
- Menghitung best rating dari best score misi yang tersimpan sehingga replay dapat memperbaiki rank tanpa memakai perbandingan string.
- Menambahkan flush localStorage tertunda saat tab akan ditutup atau berpindah ke background.
- Memvalidasi best rating pada data save terhadap nilai S, A, B, atau C.
- Menambahkan test browser end-to-end berbasis Chromium dan Node.js tanpa paket tambahan.
- Menambahkan audit source, GDD, instruksi tes, dan laporan QA.

## Batas perubahan

Pembaruan ini memperbaiki integritas statistik/progres dan menambah pengujian. Pembaruan ini tidak menambahkan wingman AI, manager wave generik, atau dua boss baru yang belum tersedia pada source.
