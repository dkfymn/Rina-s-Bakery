# [Feature] Lini masa horizontal sejarah toko

## User story
Sebagai pengunjung, saya ingin mengikuti perjalanan toko dalam momen singkat yang mudah dijelajahi.

## UAC — User Acceptance Criteria
- [ ] **AC5.1–5.2** Tampilkan 4–6 momen; tiap momen memiliki tahun, foto, dan 1–2 kalimat.
- [ ] **AC5.3** Di HP, timeline dapat digeser jari dan memberi petunjuk bahwa konten bisa digeser.
- [ ] **AC5.4** Setelah momen terakhir, scroll vertikal berlanjut normal ke kontak; pengunjung tidak terjebak.
- [ ] **AC5.5** Ada penanda tahun dan tombol panah; momen terakhir berlabel “Sekarang”.

## Tech notes
- Gunakan track native `overflow-x: auto` dan scroll-snap; sediakan tombol panah aksesibel.
- Jangan hijack wheel/scroll vertikal atau membuat interaksi memerlukan animasi.
- Data 4–6 momen berasal dari file konten; jangan mengarang tahun, foto, atau cerita.
- Optimalkan foto dan berikan alt text sesuai isi.

## Paralelisasi
Komponen dapat dikerjakan mandiri setelah kontrak `HistoryItem` dan warna desain disepakati.

## Referensi
- PRD: [`docs/PRD.md`](../PRD.md), F5, AC5.1–5.5.
- TSD: [`docs/TSD.md`](../TSD.md), tipe sejarah, aksesibilitas, dan responsif.
- [kesbeke.onform.studio](https://kesbeke.onform.studio/) sebagai inspirasi.
- Referensi desain mendatang hanya acuan visual, UAC PRD tidak berubah karenanya.