# Rina’s Bakery — Landing Page 3D

## Tentang Website

**Rina’s Bakery** adalah website satu halaman (*single-page static website*) bervisual 3D interaktif untuk toko roti dan aneka jajanan pasar tradisional di Kauman, Tulungagung (berdiri sejak 2011).

Website ini dirancang sebagai **katalog produk yang cepat dan mudah dibaca di HP** sekaligus **pengarah pemesanan langsung ke WhatsApp**—tanpa keranjang belanja, akun pelanggan, pembayaran otomatis, maupun database backend.

## Preview

![Preview Hero 3D Rina's Bakery](./docs/images/preview-hero.jpg)

## Masalah & Solusi

| Masalah | Solusi di Website Ini |
| --- | --- |
| **Menu & harga sulit dicek cepat** — Calon pembeli (untuk arisan, pengajian, atau acara) kesulitan membandingkan varian dan menghitung anggaran lewat HP. | **Katalog ringkas 9 jajanan** langsung menampilkan foto, nama varian, dan harga di kartu menu tanpa perlu banyak klik. |
| **Pembeli ragu soal bahan & alergen** — Orang tua atau pembeli tertentu perlu memastikan komposisi sebelum memesan. | **Dialog detail produk (dengan pratinjau 3D)** menyajikan deskripsi singkat, daftar bahan lengkap, serta info alergen (telur, susu, gluten, kacang, dsb.). |
| **Format pesanan di WhatsApp sering tidak rapi** — Pembeli bingung harus mengetik apa, sementara pemilik toko sering menerima chat pesanan yang kurang lengkap; alur checkout e-commerce yang rumit juga kurang cocok untuk pembeli lokal. | **Form pemesanan ke WhatsApp (`wa.me`)** menyusun format pesan secara otomatis (nama, produk, jumlah, tanggal/jam dibutuhkan, opsi **Ambil Sendiri** atau **COD Tulungagung**, alamat, dan catatan) lengkap dengan pratinjau real-time yang bisa disunting dan draft otomatis di `sessionStorage`. |
| **Calon pembeli baru belum mengenal toko** — Informasi cerita toko, cara pembuatan, alamat, jam buka, dan layanan COD belum terkumpul di satu tempat. | **Storytelling & info toko lengkap**: visual hero pastel 3D, proses pembuatan donat 3D mengikuti scroll, profil toko, lini masa sejarah sejak 2011, jadwal buka harian WIB (`Asia/Jakarta`) dengan penanda **Hari ini**, serta peta & tombol Petunjuk Arah Google Maps. |
| **Visual 3D berisiko berat di HP spesifikasi rendah** — Animasi berat dapat menghambat pelanggan melihat harga atau memesan. | **Degradasi anggun (*graceful fallback*)**: halaman dirender sebagai HTML statis (Astro), Three.js dimuat malas (*lazy-load*), dan fallback gambar/peta statis tetap tampil lengkap saat WebGL mati atau `prefers-reduced-motion` aktif. |

## Fitur Utama

- **Opening Intro & Header Adaptif** — Animasi pembuka serta header bersih berisi logo dan tombol pesan WhatsApp.
- **Hero Pastel 3D Interaktif** — Model pastel 3D (`Three.js`) dengan bahan isian melayang dan gambar fallback statis.
- **Proses Pembuatan Donat 3D** — Tahapan pembuatan donat (roti → selai → meses → donat jadi) yang mengikuti guliran (`GSAP` + `Three.js`) tanpa mengunci scroll.
- **Katalog Menu & Detail 3D** — 9 jajanan khas (**Pastel, Risol, Sosis Solo, Donat, Putu Ayu, Kue Lapis, Kue Lumpur, Lemper, Apem**) dengan tombol pesan yang langsung mencentang produk di form.
- **Lini Masa Sejarah Toko** — Perjalanan Rina’s Bakery secara horizontal dari **2011 hingga Sekarang**.
- **Kontak, Jam Buka & Peta Lokasi** — Alamat Tulungagung, jadwal buka harian WIB, tautan WhatsApp/media sosial/Petunjuk Arah, dan peta lokasi.
- **Form Pemesanan WhatsApp** — Multi-produk, validasi input, pratinjau pesan langsung, opsi Ambil Sendiri/COD Tulungagung, dan redirect ke `wa.me`.
- **Footer, Pembatas Gelombang & Kursor Custom** — Navigasi bagian di footer, pembatas bergelombang antarbagian, dan kursor penggulung adonan khusus desktop.

## Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| Framework & SSG | [Astro](https://astro.build/) (`^7.5.2`) |
| Runtime, Package Manager & Test | [Bun](https://bun.sh/) (`1.5.0`) |
| 3D WebGL | [Three.js](https://threejs.org/) (`0.188.0`) + model `.glb` |
| Animasi | CSS Transitions + [GSAP](https://gsap.com/) (`3.15.1`) |
| Tipografi | Fontsource (`Fraunces`, `Plus Jakarta Sans`, `DM Sans`, `Lilita One`) |
| Hosting Target | Cloudflare Pages (static output `./dist`) |

## Cara Menjalankan Web

Pastikan [Bun](https://bun.sh/) sudah terpasang, lalu jalankan perintah berikut di terminal:

```bash
# 1. Clone repositori
git clone https://github.com/dkfymn/Rina-s-Bakery.git
cd Rina-s-Bakery

# 2. Install dependensi
bun install --frozen-lockfile

# 3. Jalankan server lokal (buka http://localhost:4321)
bun run dev
```

Perintah lainnya:

| Perintah | Fungsi |
| --- | --- |
| `bun run dev` | Menjalankan dev server lokal di `http://localhost:4321` |
| `bun run build` | Membangun situs statis produksi ke folder `./dist` |
| `bun run preview` | Meninjau hasil build produksi secara lokal |
| `bun test` | Menjalankan seluruh unit test di folder `tests/` |

## Struktur Proyek

```text
/
├── docs/                  # PRD, TSD, catatan keputusan desain, dan gambar preview
├── public/                # Aset statis publik (favicon, decoder Draco)
├── src/
│   ├── assets/            # Gambar produk/sejarah (WebP/SVG) & model 3D (.glb)
│   ├── components/        # Header, Footer, Menu, Peta, Efek, dan Section halaman
│   ├── data/              # Data konten toko (menu.ts, store.ts, history.ts)
│   ├── layouts/           # Layout HTML utama
│   ├── lib/               # Helper (jam buka, format pesan WA, tautan kontak)
│   ├── pages/             # Halaman tunggal index.astro
│   ├── scripts/           # Interaksi klien, scene Three.js, dan animasi GSAP
│   └── styles/            # Gaya tambahan katalog menu
├── tests/                 # Unit test (Bun test)
├── astro.config.mjs
└── package.json
```

## Dokumentasi & Deployment

- [PRD (`docs/PRD.md`)](./docs/PRD.md) — Tujuan produk, persona, susunan halaman, dan acceptance criteria
- [TSD (`docs/TSD.md`)](./docs/TSD.md) — Arsitektur teknis, aset 3D, aksesibilitas, keamanan, dan pengujian
- [Design Decisions (`docs/DESIGN_DECISIONS.md`)](./docs/DESIGN_DECISIONS.md) — Catatan keputusan desain
- [Workflow Kontribusi (`AGENTS.md`)](./AGENTS.md) — Aturan branch, PR, dan pengembangan lokal

Untuk deployment statis (misalnya Cloudflare Pages):
- **Build command:** `bun run build`
- **Output directory:** `dist`

## Tim Pengembang

- [@dkfymn](https://github.com/dkfymn)
- [@Hysan67](https://github.com/Hysan67)
- [@Rayy-404](https://github.com/Rayy-404)
