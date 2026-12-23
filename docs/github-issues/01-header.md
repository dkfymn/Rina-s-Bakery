# [Feature] Header logo dan CTA WhatsApp

## User story
Sebagai pengunjung, saya ingin identitas toko dan akses pesan selalu mudah ditemukan tanpa header yang ramai.

## UAC — User Acceptance Criteria
- [ ] **AC0.1** Header hanya berisi logo dan tombol **Pesan via WhatsApp**, tanpa tautan section.
- [ ] **AC0.2–0.4** Header transparan di hero; latar muncul perlahan saat scroll dan memudar kembali di paling atas.
- [ ] **AC0.5** Logo dan CTA tetap terbaca pada kedua state.
- [ ] **AC0.6** Di HP hanya logo dan CTA; logo membawa pengunjung ke atas.

## Tech notes
- Buat komponen `SiteHeader.astro`; gunakan anchor logo ke `#top`.
- Scroll state berbasis observer/scroll threshold ringan; tidak perlu library animasi.
- Jangan hardcode nomor WhatsApp yang belum diberikan; gunakan data toko dan fallback nonaktif/placeholder yang jelas.
- Header tidak mengambil alih navigasi section yang menjadi tanggung jawab footer.

## Paralelisasi
Dapat dikerjakan paralel dengan section lain. Sinkronkan posisi/z-index dan transparansi dengan implementasi hero saat integrasi.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F0, AC0.1–0.6.
- TSD: [`docs/TSD.md`](../TSD.md), spesifikasi header.
- Referensi desain tambahan dapat ditambahkan kemudian sebagai inspirasi visual saja; PRD/UAC tetap menjadi kriteria penerimaan.