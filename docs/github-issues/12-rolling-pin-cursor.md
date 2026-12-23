# [Feature] Kursor custom penggulung adonan di desktop

## User story
Sebagai pengunjung desktop, saya ingin kursor custom yang sesuai tema bakery dan tetap jelas saat menunjuk elemen interaktif.

## UAC — User Acceptance Criteria
- [ ] **AC9.9** Pada komputer dengan pointer presisi, kursor memakai bentuk penggulung adonan.
- [ ] **AC9.10–9.11** Kursor bereaksi pada elemen yang dapat ditekan dan ujung penunjuk tetap jelas tanpa menutupi teks/tombol.
- [ ] **AC9.12** Pada input/textarea, kursor teks native dipakai; pada HP kursor custom tidak tampil.

## Tech notes
- Implementasikan sebagai dekorasi SVG/CSS dengan `pointer-events: none`, `aria-hidden="true"`, dan animasi posisi via `requestAnimationFrame`.
- Aktifkan hanya dengan media query `pointer: fine`; jangan mengganti cursor native di input/editable.
- Hormati reduced motion; jika JS atau aset gagal, kembali ke cursor native.
- Kursor bukan indikator tunggal untuk interaksi; focus-visible dan affordance tombol tetap ada.

## Paralelisasi
Mandiri dari section konten; dapat dibuat bersamaan dengan komponen UI setelah aset dan token visual tersedia.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), AC9.9–9.12.
- TSD: [`docs/TSD.md`](../TSD.md), bagian animasi dan kursor custom.
- Referensi desain tambahan yang diberikan kemudian hanya inspirasi visual.