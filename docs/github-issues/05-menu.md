# [Feature] Katalog menu dan detail produk

## User story
Sebagai pembeli, saya ingin membandingkan foto, nama, harga, bahan, dan alergen serta memesan produk yang sedang saya lihat tanpa mengetik namanya.

## UAC — User Acceptance Criteria
- [ ] **AC4.1** Kartu langsung menampilkan foto besar, nama varian, dan harga.
- [ ] **AC4.2** Kartu memiliki tilt/elevasi ringan saat disorot atau disentuh.
- [ ] **AC4.3–4.6** Aktivasi membuka detail full-screen beranimasi; detail berisi foto, nama, harga, deskripsi, bahan, alergen, CTA pesan dengan teks siap isi, dan dapat ditutup dengan tombol/Escape/Back HP dengan posisi/fokus dipulihkan.
- [ ] **AC4.7** Produk unavailable berlabel, CTA nonaktif, dan tidak dapat dipilih di form.
- [ ] **AC4.8** Foto menonjol, nama besar, keterangan ceria.

## Tech notes
- Render semua produk dalam satu grid/list **tanpa kategori, filter, atau pencarian**.
- Data hardcoded dari `src/data/menu.ts`; harga/bahan/alergen yang belum disediakan ditandai belum tersedia, tidak direka.
- Pakai `<dialog>` semantik full-viewport; CSS perspective untuk kartu, bukan model 3D per produk.
- CTA mengarah ke WhatsApp menggunakan nomor dari data toko dan teks PRD. Tidak ada cart/checkout.

## Paralelisasi
Katalog/dialog dapat dibuat terpisah dari form; sepakati `MenuItem` bersama melalui TSD agar form membaca status `available` dan harga dari sumber yang sama.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F4, AC4.1–4.8 dan daftar menu.
- TSD: [`docs/TSD.md`](../TSD.md), tipe `MenuItem` dan form WhatsApp.
- [kesbeke.onform.studio](https://kesbeke.onform.studio/) sebagai inspirasi visual.
- Referensi desain berikutnya adalah inspirasi saja; larangan kategori dan UAC PRD tetap berlaku.