# [Feature] Hero pastel 3D dengan fallback statis

## User story
Sebagai pengunjung baru, saya ingin langsung mengenali Rina’s Bakery dan melihat produk unggulan serta cara memesan tanpa harus menggulir.

## UAC — User Acceptance Criteria
- [ ] **AC1.1–1.2** Pastel 3D menjadi fokus dengan bahan melayang; bahan yang ditampilkan hanya sesuai resep asli yang dikonfirmasi.
- [ ] **AC1.3** Nama toko, ajakan singkat, CTA WhatsApp, dan **Lihat Menu** terlihat tanpa scroll.
- [ ] **AC1.4** Bahan bergerak halus mengikuti scroll/sentuhan, tidak menutupi teks/CTA.
- [ ] **AC1.5** Fallback gambar pastel tampil sebelum/ketika 3D gagal; hero tidak kosong.
- [ ] Memenuhi **AC9.2–9.3** untuk tampilan awal cepat dan fallback di HP lemah.

## Tech notes
- Render konten dan fallback di HTML Astro; lazy-load Three.js/GLB, jangan tahan LCP pada WebGL.
- Model memakai GLB teroptimasi dan hanya gunakan bahan setelah resep dikonfirmasi pemilik.
- CTA menu menuju `#menu`; nomor WhatsApp berasal dari data toko, tidak direka.
- Hormati reduced motion dan dukung browser tanpa WebGL.

## Paralelisasi
Bisa dikembangkan terpisah dari konten section lain setelah token warna, layout container, dan kontrak data toko disepakati. Integrasi header dilakukan bersama.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F1, AC1.1–1.5; prinsip utama.
- TSD: [`docs/TSD.md`](../TSD.md), arsitektur, pipeline aset 3D, performa.
- [bar-topas.ch](https://bar-topas.ch/) sebagai inspirasi.
- Referensi desain berikutnya bersifat inspirasi saja, bukan pengganti UAC.