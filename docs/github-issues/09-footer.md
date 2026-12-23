# [Feature] Footer informasi dan ajakan pesan

## User story
Sebagai pengunjung yang sudah sampai bagian bawah, saya ingin melihat cara memesan dan info toko tanpa harus menggulir kembali ke atas.

## UAC — User Acceptance Criteria
- [ ] **AC8.1–8.2** Tampilkan pesan COD area Tulungagung, kalimat penutup, dan CTA WhatsApp.
- [ ] **AC8.3** Navigasi Tentang, Menu, Cerita, Kontak menuju section yang sesuai dengan scroll halus.
- [ ] **AC8.4–8.5** Tampilkan logo, jam buka ringkas, alamat, sosial, dan hak cipta.

## Tech notes
- Implementasikan `SiteFooter.astro` sebagai markup statis.
- Pakai ID anchor stabil (`#about`, `#menu`, `#story`, `#contact`) dan nonaktifkan smooth scroll saat reduced motion.
- Data alamat, jam, sosial, dan nomor hanya dari `StoreInfo` yang dikonfirmasi; jangan tampilkan placeholder sebagai fakta.
- CTA WhatsApp tidak mengirim otomatis dan menggunakan tujuan dari data toko.

## Paralelisasi
Bisa dikerjakan paralel; integrasi final perlu section IDs dari pemilik komponen lain.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F8, AC8.1–8.5.
- TSD: [`docs/TSD.md`](../TSD.md), spesifikasi Footer dan `StoreInfo`.
- Referensi desain akan datang kemudian sebagai inspirasi, tidak mengubah isi UAC.