# [Feature] Form pesanan yang diteruskan ke WhatsApp

## User story
Sebagai pembeli, saya ingin mengisi detail pesanan sekali agar pesan WhatsApp tersusun rapi dan lengkap.

## UAC — User Acceptance Criteria
- [ ] Form memuat nama, satu atau lebih produk tersedia, jumlah minimal 1 per produk, tanggal/jam dibutuhkan, cara terima, alamat wajib untuk COD, dan catatan opsional.
- [ ] **AC7.1** Field wajib kosong/invalid ditandai jelas; WhatsApp belum dibuka.
- [ ] **AC7.2–7.3** Form lengkap menghasilkan teks terformat di preview yang dapat dibaca dan diedit, lalu membuka chat toko.
- [ ] **AC7.4** Jelaskan bahwa pesanan baru masuk setelah konfirmasi toko.
- [ ] **AC7.5** Isian tetap tersedia saat pengunjung kembali ke website.

## Tech notes
- Frontend saja: validasi browser, bentuk link `wa.me` dengan teks ter-encode; tidak ada endpoint, database, atau pengiriman otomatis.
- Pilihan produk membaca `MenuItem` bersama dengan katalog; unavailable tidak bisa dipilih.
- Persist draft hanya di `sessionStorage` selama sesi; jangan kirim data form ke analytics/server.
- Nomor tujuan memakai placeholder sampai nomor resmi dikonfirmasi. Validasi jam dengan data toko terverifikasi dan zona `Asia/Jakarta`.

## Paralelisasi
Dapat dikembangkan bersamaan dengan katalog setelah kontrak `MenuItem` dan `StoreInfo` disepakati; gunakan data fixture lokal yang diberi label test, bukan informasi toko rekaan.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F7, AC7.1–7.5 dan contoh format pesan.
- TSD: [`docs/TSD.md`](../TSD.md), tipe data, validasi, keamanan/privasi.
- Referensi desain mendatang hanya inspirasi visual; field wajib dan alur WhatsApp PRD tetap mengikat.