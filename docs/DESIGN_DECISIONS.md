# Keputusan Desain Lintas Section

Dokumen ini merangkum keputusan desain dari diskusi issue #7 (Kontak dan lokasi) yang berlaku umum dan bisa diterapkan ke semua issue F0–F8. PRD tetap sumber utama untuk UAC; wireframe Figma dan [bar-topas.ch](https://bar-topas.ch/) hanya referensi visual dan gerak.

## 1. Prinsip umum

- Penuhi seluruh UAC di PRD. Jangan mengorbankan keterbacaan atau fungsi demi animasi.
- Jangan mengarang data toko. Kalau data belum ada, tampilkan placeholder yang jujur atau nonaktifkan kontrol terkait.
- Semua keputusan harus bekerja di rentang lebar 320px sampai 1440px+ tanpa overflow horizontal.
- Hormati `prefers-reduced-motion: reduce`: animasi dekoratif dimatikan, konten tetap tampil dan terbaca.
- Halaman harus tetap rapi saat browser di-zoom in atau zoom out, bukan hanya saat lebar viewport diubah.

## 2. Tipografi dan judul interaktif

- Font display memakai Fraunces Variable; teks isi memakai Plus Jakarta Sans Variable.
- Judul yang beranimasi per karakter dipecah menjadi `<span>` per huruf dengan teks utuh di `aria-label` dan spasi non-interaktif.
- Hover bekerja per karakter, bukan seluruh kalimat. Karakter yang disentuh kursor melompat sekali, karakter lain tidak ikut beranimasi.
- Durasi lompatan 0,8 detik dengan easing lembut; warna aksen (emas) bertahan selama animasi lalu kembali ke warna dasar 0,5 detik setelah animasi selesai.
- Kursor yang keluar tidak membatalkan animasi. Hover ulang membatalkan timer reset lama dan memulai animasi baru.
- Hindari animasi judul yang terus berulang selama kursor menempel.

## 3. Hover tombol dan label

- Efek isi label memakai `clip-path: circle()` dari tengah bawah (`circle(0% at 50% 100%)` ke `circle(150% at 50% 100%)`), bukan kotak yang membesar.
- Durasi 900ms dengan easing lembut; warna teks berubah kontras saat terisi.
- Bentuk dan ukuran label sejenis diseragamkan; label dalam satu grup memakai grid dan tinggi yang konsisten.
- Tombol nonaktif/pending tidak ikut beranimasi dan tidak boleh terlihat seperti bisa ditekan.

## 4. Watermark dan teks latar

- Teks latar dekoratif adalah `aria-hidden`, `pointer-events: none`, dan berada di dalam section ber-`overflow: clip`.
- Watermark berupa pita diagonal dari kiri atas ke kanan bawah: 8° di desktop dan 5° di breakpoint <=1023px. Jangan dibuat memenuhi seluruh section.
- Untuk teks latar yang bergerak, pakai track berisi tiga salinan teks (contoh: `Tulungagung-Tulungagung-Tulungagung`) dan geser tepat satu salinan sepanjang progress scroll section (`0` sampai `1`).
- Pergerakan memakai persentase lebar track (`-33.333%`), bukan offset `px`/`vw` tetap. Ini membuat loop tetap presisi saat teks mengecil/membesar karena zoom atau resize, tanpa celah dan tanpa overflow.
- Implementasi: simpan progress di CSS variable (misalnya `--marquee`), lalu `transform: translate3d(calc(var(--marquee, 0) * -33.333%), 0, 0) rotate(...)`. Gunakan `requestAnimationFrame` untuk update saat scroll.
- Ukuran font memakai satuan fluid/clamp yang mengikuti viewport; watermark tidak boleh memengaruhi tinggi section.

## 5. Peta, lokasi, dan data

- Peta memakai geometri nyata (OpenStreetMap dan Overture Maps); penanda memakai nama dan koordinat lokasi nyata di sekitar toko. Jangan mengarang lokasi.
- Peta fallback harus tetap berfungsi tanpa API key. Kredit data ditaruh kecil di dalam peta.
- Jangan menambah caption atau tautan "Buka di Google Maps" di bawah peta.
- Label penanda tidak boleh bertabrakan atau keluar area. Marker sekunder boleh disembunyikan di layar sempit atau desktop compact.
- Peta interaktif Google Maps hanya aktif jika API key dan Map ID valid. Jika belum ada, tampilkan peta fallback nyata.
- Field kontak yang belum tersedia tetap kosong/nonaktif; jangan diisi data karangan.

## 6. Pembatas dan palet

- Pembatas antar-section memakai SVG gelombang di atas/bawah, `aria-hidden`, `preserveAspectRatio="none"`, tinggi fluid `clamp(40px, 5vw, 64px)`, dan tidak menambah overflow.
- Warna utama mengikuti token section: cocoa untuk latar kontak, krem untuk teks, emas untuk aksen, terracotta bila diperlukan.
- Gelombang atas kontak memakai warna golden crust menuju cocoa; gelombang bawah cocoa menuju warm flour.

## 7. Gerak dan scroll

- Durasi animasi dibuat lambat dan halus: umumnya 700–900ms, easing lembut; stagger item sekitar 60ms.
- Utamakan animasi `transform`, `opacity`, dan `clip-path` agar tidak memicu layout berulang.
- Animasi berbasis scroll memakai progress section yang dinormalisasi 0–1 dan ditulis ke CSS variable lewat `requestAnimationFrame`; jangan menghitung ulang layout mahal per frame.
- Tiru pola gerak referensi bar-topas.ch (parallax, reveal, marquee satu salinan) tanpa menyalin warna atau kontennya.
- Animasi masuk section sebaiknya berhenti setelah selesai atau mengikuti scroll; jangan berputar terus tanpa alasan.

## 8. Responsif dan zoom browser

- Uji minimal di 320, 390, 600, 768, 1023, 1024, 1200, 1280, 1366, dan 1440px. `scrollWidth` harus sama dengan `innerWidth`.
- Di mobile, konten utama tampil sebelum peta dan label yang tidak muat boleh disederhanakan.
- Gunakan `clamp()`, `vw`, persentase, dan `overflow: clip`; hindari posisi/transform yang bergantung pada lebar px hardcoded.
- Saat browser di-zoom in/out (lebar CSS efektif berubah), watermark dan elemen dekoratif harus tetap menutupi area yang dimaksud, tidak muncul celah, dan tidak membuat scroll horizontal.

## 9. Aksesibilitas

- Teks yang dipecah per karakter tetap punya nama aksesibel utuh lewat `aria-label`.
- Elemen dekoratif diberi `aria-hidden` dan tidak menangkap pointer.
- Fokus keyboard harus terlihat (`:focus-visible`), tombol nonaktif memakai atribut `disabled` dan dijelaskan lewat catatan.
- Jangan menyampaikan informasi hanya lewat warna atau animasi.

## 10. Checklist implementasi issue lain

- [ ] Semua UAC issue terpenuhi dan data tidak dikarang.
- [ ] Animasi punya durasi/easing konsisten dan berhenti dengan benar.
- [ ] Hover bekerja per elemen yang benar, bukan seluruh blok.
- [ ] Layout aman di 320px–1440px dan saat browser di-zoom in/out.
- [ ] `prefers-reduced-motion` disiapkan.
- [ ] Tidak ada overflow horizontal; klaim validasi diukur, bukan diasumsikan.
