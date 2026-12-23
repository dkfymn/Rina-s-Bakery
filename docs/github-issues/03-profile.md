# [Feature] Section profil toko dan pemilik

## User story
Sebagai calon pembeli, saya ingin mengenal pemilik dan keunikan toko supaya lebih percaya sebelum memesan.

## UAC — User Acceptance Criteria
- [ ] **AC2.1** Desktop menampilkan teks profil di kiri dan foto bundar pemilik di kanan.
- [ ] **AC2.2** Profil menyebut nama pemilik dan keunikan toko, maksimal sekitar 80 kata.
- [ ] **AC2.3** Di HP, foto dan teks tersusun atas-bawah serta tidak terpotong.

## Tech notes
- Implementasikan sebagai `ProfileSection.astro`, data dari `src/data/store.ts`.
- Jangan mengarang nama pemilik, cerita, atau foto; gunakan placeholder sampai materi disetujui.
- Sediakan alt text informatif untuk foto pemilik; optimalkan crop responsif.
- Gunakan HTML statis Astro tanpa framework client-side.

## Paralelisasi
Mandiri dari fitur 3D/menu setelah kontrak `StoreInfo` di TSD tersedia.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F2, AC2.1–2.3.
- TSD: [`docs/TSD.md`](../TSD.md), struktur data toko dan struktur folder.
- [kesbeke.onform.studio](https://kesbeke.onform.studio/) sebagai inspirasi tata letak.
- Referensi desain tambahan nanti hanya acuan visual; isi dan UAC PRD tetap utama.