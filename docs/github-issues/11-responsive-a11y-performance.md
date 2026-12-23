# [Quality] Responsif, aksesibilitas, dan performa lintas section

## User story
Sebagai pengunjung, terutama pengguna HP, saya ingin seluruh konten tetap cepat, terbaca, dan bisa digunakan meski perangkat atau koneksi terbatas.

## UAC — User Acceptance Criteria
- [ ] **AC9.1** Semua fitur nyaman digunakan di HP.
- [ ] **AC9.2** Konten utama hero terlihat dalam 3 detik pada koneksi seluler biasa.
- [ ] **AC9.3** HP lemah dapat memakai visual 3D sederhana/fallback tanpa kehilangan foto, harga, bahan, dan CTA.
- [ ] **AC9.4–9.5** Bahasa Indonesia terbaca/kontras; harga konsisten setelah nilai harga diberikan.
- [ ] **AC9.6–9.8** Hover/touch memberi respons singkat dan halus tanpa menggeser layout atau mengganggu baca.

## Tech notes
- Audit halaman pada viewport mobile, tablet, dan desktop; ukur LCP dan ukuran transfer, prioritaskan HTML/fallback hero dan lazy-load aset berat.
- Pastikan semua fungsi tersedia via keyboard, focus-visible, label/error field, dialog semantik, alt foto, kontras WCAG 2.2 AA, zoom, dan `prefers-reduced-motion`.
- Konten inti tidak boleh bergantung pada WebGL, hover, atau gerakan untuk dapat dibaca.
- Jalankan pemeriksaan Playwright/manual lintas browser setelah seluruh section terintegrasi.

## Paralelisasi
Pemeriksaan dasar dapat dilakukan saat tiap section dibangun; audit akhir lintas halaman bergantung pada integrasi semua section.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), AC9.1–9.8.
- TSD: [`docs/TSD.md`](../TSD.md), performa, responsif, aksesibilitas, rencana pengujian.
- Semua referensi desain hanya inspirasi; standar penerimaan utama tetap AC PRD.