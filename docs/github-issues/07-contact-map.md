# [Feature] Informasi kontak, jam buka, dan Google Maps

## User story
Sebagai pembeli, saya ingin mengetahui kontak, lokasi, dan jam buka agar dapat menghubungi toko atau merencanakan kunjungan.

## UAC — User Acceptance Criteria
- [ ] **AC6.1** Tampilkan alamat, WhatsApp, telepon, media sosial, dan jadwal per hari.
- [ ] **AC6.2–6.3** Tampilkan Google Maps bergaya warna merek dengan marker besar dan tombol Petunjuk Arah.
- [ ] **AC6.4** Tombol Telepon Kami memakai `tel:`.
- [ ] **AC6.5** Di HP, informasi tampil di atas peta.
- [ ] **AC6.6** Jam hari ini ditandai.

## Tech notes
- Data toko/jam/koordinat berasal dari `src/data/store.ts`; jangan mengarang alamat, nomor, akun, koordinat, atau jadwal.
- Lazy-load Maps JavaScript API saat section mendekati viewport. Advanced Marker memerlukan map ID.
- Jika key, koordinat, atau API belum siap, tampilkan fallback; tautan arah/telepon hanya aktif dengan data valid.
- Key browser dibatasi HTTP referrer dan API di Google Cloud; Maps dapat memerlukan billing tersendiri.
- Hari ini dihitung dalam zona `Asia/Jakarta`.

## Paralelisasi
Layout, jam, dan link dapat dikerjakan terpisah. Integrasi Google Maps menunggu lokasi, map ID, dan API key dari pemilik/developer.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F6, AC6.1–6.6.
- TSD: [`docs/TSD.md`](../TSD.md), `StoreInfo`, keamanan API key, deployment.
- [bar-topas.ch](https://bar-topas.ch/) sebagai inspirasi presentasi peta.
- Referensi desain selanjutnya hanya inspirasi visual, tidak mengganti UAC PRD.