# [Feature] Pembatas bergelombang antar-section

## User story
Sebagai pengunjung, saya ingin perpindahan antar-section terasa lembut dan selaras dengan identitas visual toko.

## UAC — User Acceptance Criteria
- [ ] **AC10.1** Batas hero → profil → proses → menu → sejarah → kontak → form → footer memakai pembatas bergelombang yang menyatu dengan latar section berikutnya.
- [ ] **AC10.2** Bentuk responsif tanpa scroll horizontal, overlap, atau mengurangi area baca/tap.
- [ ] **AC10.3** Wave tetap statis dan tampil ketika 3D/animasi mati atau gagal.
- [ ] **AC10.4** Wave tidak dibaca screen reader dan tidak menerima fokus keyboard.
- [ ] **AC10.5** Kontras konten tetap terjaga; wave bukan penyampai informasi.

## Tech notes
- Buat `SectionDivider.astro` reusable dengan SVG inline; warna mengikuti design token/warna section berikutnya.
- Tempatkan pada batas konten, bukan header. Komponen tidak membutuhkan JS/Three.js/GSAP.
- Gunakan `aria-hidden="true"`, `focusable="false"`, dan `pointer-events: none`.
- Uji ukuran viewport ponsel kecil sampai desktop.

## Paralelisasi
Sangat independen dari fitur section; bisa dikerjakan bersamaan setelah token warna/konvensi background tersedia.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F9, AC10.1–10.5.
- TSD: [`docs/TSD.md`](../TSD.md), spesifikasi pembatas gelombang.
- [bar-topas.ch](https://bar-topas.ch/) sebagai inspirasi, bukan desain untuk disalin.
- Referensi desain berikutnya hanya inspirasi visual; UAC PRD tetap menjadi sumber acceptance.