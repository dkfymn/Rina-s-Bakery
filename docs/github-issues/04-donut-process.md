# [Feature] Proses pembuatan donat mengikuti scroll

## User story
Sebagai pengunjung, saya ingin melihat tahapan donat dibuat agar lebih yakin dengan proses dan bahan yang dipakai.

## UAC — User Acceptance Criteria
- [ ] **AC3.1** Tahap tampil berurutan: roti → selai → meses → donat jadi.
- [ ] **AC3.2** Tiap tahap memiliki nomor, judul pendek, dan satu kalimat penjelasan.
- [ ] **AC3.3** Scroll maju memajukan tahap; scroll balik memundurkannya.
- [ ] **AC3.4** Pengunjung dapat terus menggulir tanpa menunggu atau terjebak animasi.
- [ ] **AC3.5** Tersedia tombol menuju Donat pada bagian menu.

## Tech notes
- Implementasikan sebagai `ProcessSection.astro` dengan satu scene Three.js; ubah state objek dari progress scroll, tanpa mengunci scroll halaman.
- Konten tiap tahap tetap tersedia dalam HTML; sediakan fallback gambar/ilustrasi 2D.
- Scene dan animasi dimuat malas, pause saat offscreen, dan dihormati `prefers-reduced-motion`.
- Tombol menuju anchor item Donat (mis. `#menu-donut`); tidak menambahkan filter/kategori.

## Paralelisasi
Scene dapat dikerjakan paralel dengan hero jika kedua implementasi memakai utilitas Three.js bersama yang disepakati. Konten dan fallback dapat dikerjakan mandiri.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F3, AC3.1–3.5.
- TSD: [`docs/TSD.md`](../TSD.md), arsitektur dan pipeline GLB.
- [bar-topas.ch](https://bar-topas.ch/) sebagai inspirasi gerak.
- Referensi desain tambahan hanya inspirasi; UAC dan kemudahan scroll dari PRD mengikat.