# TSD — Landing Page 3D Rina’s Bakery

**Dokumen teknis turunan dari:** [`PRD.md`](./PRD.md)  
**Bahasa konten:** Indonesia  
**Cakupan:** satu halaman statis, katalog produk, informasi toko, dan pengarah pesanan ke WhatsApp. Tidak ada keranjang, pembayaran, login, stok otomatis, atau admin.

> Prinsip implementasi: konten dan pemesanan harus tetap mudah dibaca/dipakai jika 3D, animasi, atau API eksternal gagal.

## 1. Ringkasan teknis, stack, dan arsitektur

### Ringkasan

Gunakan Astro untuk menghasilkan HTML statis saat build. JavaScript hanya diaktifkan untuk interaksi yang perlu: adegan 3D, dialog detail menu, timeline, validasi form, dan Google Maps. Data menu dan informasi toko disimpan sebagai data TypeScript yang diedit developer; tidak ada backend atau CMS.

### Stack yang diusulkan

| Bagian | Teknologi | Alasan |
| --- | --- | --- |
| Framework/build | Astro `7.5.3` | Konten statis cepat, HTML SEO-friendly; cukup untuk halaman ini tanpa framework UI penuh. |
| Package manager/runtime | Bun `1.5.0` | Sudah digunakan proyek; `bun.lock` mengunci dependency. Install tim dengan `bun install --frozen-lockfile`. |
| 3D web | Three.js `0.188.0` | Kendali langsung atas GLB, scene, dan renderer; load dinamis hanya ketika dibutuhkan. Hindari React Three Fiber karena menambah runtime framework untuk beberapa scene terarah. |
| Animasi | CSS transitions + GSAP `3.15.1` dan ScrollTrigger | Gunakan CSS untuk hover/transisi kecil; GSAP hanya untuk sequence 3D, scroll progress, dan transisi kartu-dialog yang perlu kontrol/reverse. |
| Optimasi GLB | `@gltf-transform/cli` `4.5.1` (alat development) | Kompres mesh/tekstur saat pipeline aset, bukan di browser. |
| Peta | Google Maps JavaScript API, channel `weekly`, Advanced Marker + Cloud map ID | Memenuhi kebutuhan peta Google dengan gaya warna khusus dan marker merek. API dimuat malas (lazy). |
| Hosting | Cloudflare Pages Free (static output) | Cocok untuk hasil `dist/` statis dan deploy dari Git; tidak membutuhkan server aplikasi. Paket Free memadai selama batas build/asetnya cukup. |
| Pengujian E2E | Playwright `1.66.1` (dev dependency, jika test otomatis dibuat) | Menguji alur form, modal, responsif, dan aksesibilitas di browser nyata. |

Versi library di atas adalah versi stabil yang ditemukan saat penyusunan dokumen, 23 Desember 2026. Pin versi melalui lockfile dan perbarui terencana; jangan memakai tag beta/canary di production.

Untuk landing page statis ini, Cloudflare Pages Free seharusnya cukup: static asset requests gratis/tanpa batas, sampai 500 build per bulan (satu build bersamaan), 20.000 file per site, dan batas 25 MiB per file. Domain `pages.dev` disediakan; domain kustom perlu dimiliki/didaftarkan terpisah. Google Maps Platform dapat memerlukan billing dan memiliki biaya/kuota terpisah. Cek kembali harga dan batas resmi sebelum deploy karena dapat berubah.

### Arsitektur runtime

```mermaid
flowchart TD
    U[Browser pengunjung] --> H[HTML/CSS statis dari Astro]
    H --> C[Konten: menu, profil, jam, sejarah]
    H --> I[JS interaksi ringan]
    I --> W[WhatsApp wa.me: pesan terisi, pengguna meninjau dan mengirim]
    I -. lazy load .-> T[Three.js: hero dan proses]
    I -. saat kontak terlihat .-> G[Google Maps JavaScript API]
    B[Bun install dan build] --> A[Astro SSG]
    A --> D[dist/]
    D --> CF[Cloudflare Pages]
```

- Mode render: static/SSG; tidak ada endpoint server atau penyimpanan pesanan server-side.
- Semua teks utama, harga, dan tombol tetap ada di HTML awal. Three.js/GSAP tidak menjadi syarat render katalog.
- Gunakan `src/pages/index.astro` sebagai satu-satunya route. Header tanpa navigasi anchor; navigasi bagian halaman hanya ada di footer sesuai PRD.

## 2. Struktur folder proyek

Struktur target (tambahkan bertahap pada proyek yang ada):

```text
src/
├── assets/
│   ├── images/                 # foto lokal yang dioptimasi melalui Astro
│   └── fonts/                  # font WOFF2 berlisensi
├── components/
│   ├── layout/                 # SiteHeader.astro, SiteFooter.astro
│   ├── sections/               # Hero, Profile, Process, Menu, Timeline, Contact, OrderForm
│   ├── menu/                   # ProductCard.astro, ProductDialog.astro
│   ├── map/                    # StoreMap.astro + static fallback
│   └── effects/                # RollingPinCursor.astro
├── data/
│   ├── menu.ts
│   ├── store.ts
│   └── history.ts
├── lib/
│   ├── format-price.ts
│   ├── opening-hours.ts
│   ├── order-message.ts
│   └── validation.ts
├── scripts/
│   ├── hero-scene.ts
│   ├── process-scene.ts
│   ├── menu-dialog.ts
│   ├── order-form.ts
│   └── store-map.ts
├── styles/
│   ├── tokens.css
│   └── global.css
└── pages/
    └── index.astro
public/
├── models/                     # GLB runtime, jika tidak di-import sebagai asset Vite
├── images/                     # fallback/og image yang perlu URL stabil
└── favicon.svg
docs/
├── PRD.md
└── TSD.md
```

Pisahkan data dari komponen supaya developer dapat memperbarui menu/harga tanpa mengubah logika tampilan. Jangan membuat folder kategori menu atau route halaman produk.

## 3. Struktur data konten

Semua nilai yang belum diberikan pemilik wajib tetap berupa placeholder/null; jangan menampilkan data contoh sebagai fakta. `null` berarti belum dikonfirmasi, berbeda dari daftar kosong yang sudah dikonfirmasi kosong.

### Menu

Daftar awal sesuai PRD, tanpa kategori. Harga tetap `null` sampai diberikan pemilik.

```ts
export type MenuItem = {
  id: string;                   // slug stabil, mis. "pastel"
  name: string;
  priceIdr: number | null;      // integer rupiah atau null
  unitLabel: string | null;     // isi pemilik, contoh tampilan di PRD: per pcs
  image: string;                // foto produk
  description: string | null;
  ingredients: string[] | null; // hanya bahan resep terkonfirmasi
  allergens: string[] | null;   // hanya alergen terkonfirmasi
  available: boolean;           // status manual oleh developer, tanpa stok otomatis
};
```

Isi `menu.ts` dengan item: Pastel, Risol, Sosis Solo, Donat, Putu Ayu, Kue Lapis, Kue Lumpur, Lemper, Apem. Gunakan `priceIdr: null`, `description: null`, dan bahan/alergen `null` sampai datanya tersedia. UI menampilkan **“Harga menyusul”** untuk harga null dan keterangan bahwa info bahan/alergen belum dikonfirmasi; jangan mengarang bahan. `available: false` menonaktifkan pilihan dan tombol pesan. Nilai harga yang ada diformat konsisten dengan `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })` dan label satuan yang sudah dikonfirmasi.

### Info toko, jam buka, dan profil

```ts
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type StoreInfo = {
  name: "Rina's Bakery";
  ownerName: string | null;
  profileText: string | null;     // maksimum sekitar 80 kata
  ownerPhoto: string | null;
  whatsappE164: string | null;    // digit internasional, tanpa tanda + untuk wa.me
  phoneE164: string | null;
  address: string | null;
  socialLinks: { label: string; url: string }[]; // hanya akun yang diberikan
  codArea: 'Tulungagung';
  openingHours: Record<Weekday, { open: string; close: string } | null>;
  map: { lat: number | null; lng: number | null; mapId: string | null };
};
```

Jam menggunakan `HH:mm` zona `Asia/Jakarta`; `null` pada satu hari berarti toko tutup atau jam belum diberikan—bedakan status tersebut melalui field tambahan `isClosed` jika diperlukan agar UI tidak menyimpulkan jam yang belum diketahui sebagai tutup. Hari berjalan dihitung di zona `Asia/Jakarta`, bukan zona perangkat. Nomor, alamat, koordinat, akun sosial, nama pemilik, dan jam diisi placeholder sampai dikonfirmasi.

### Sejarah toko

```ts
export type HistoryItem = {
  id: string;
  year: number | 'Sekarang';
  title: string;
  description: string;           // 1–2 kalimat
  image: string;
};
export const history: HistoryItem[] = []; // isi 4–6 momen terverifikasi
```

Urutan kronologis; item akhir berlabel `Sekarang`. Tahun, foto, dan cerita tidak boleh direka.

## 4. Spesifikasi fitur per acceptance criteria

| Fitur / AC PRD | Spesifikasi teknis |
| --- | --- |
| Header — AC0.1–0.6 | Header fixed/sticky berisi logo (tautan `#top`) dan CTA WhatsApp saja. Transparan saat di hero; setelah melewati ambang scroll kecil, ubah opacity/warna latar dengan CSS transition, lalu reset saat kembali ke atas. Logo dan CTA wajib kontras dalam kedua state. Pada HP tidak tampilkan tautan section lain. CTA tidak aktif/diarahkan ke placeholder sampai nomor dikonfirmasi. |
| Hero pastel 3D — AC1.1–1.5 | HTML awal berisi nama toko, satu kalimat ajakan, CTA WhatsApp dan `Lihat Menu` menuju `#menu`, plus gambar fallback pastel lokal (`picture`/`img`) dengan ukuran dan rasio tetap. Model 3D hero adalah GLB yang memuat pastel dan bahan terpisah hanya setelah resep/aset disetujui pemilik. Three.js dimuat dinamis setelah idle/hero terlihat; transformasi mengikuti scroll/pointer terbatas, tidak mengambil alih scroll. Posisi teks berada pada layer aman, bukan di belakang objek. Jika WebGL/GLB gagal, tampilkan fallback tanpa layout shift. |
| Profil — AC2.1–2.3 | Section dua kolom desktop: teks kiri, potret bundar kanan. Nama pemilik/keunikan dari `store.ts`; batasi sekitar 80 kata. HP menumpuk foto dan teks, `object-position` dapat diatur untuk mencegah wajah terpotong. Alt foto menjelaskan subjek bila tersedia; dekoratif gunakan alt kosong. |
| Proses donat — AC3.1–3.5 | Empat state: (1) roti, (2) selai, (3) meses, (4) donat jadi; nomor, judul, dan kalimat pendek selalu tersedia sebagai HTML. Gunakan satu scene Three.js dan tukar visibilitas/transform object sesuai progress scroll, bukan memuat empat canvas. ScrollTrigger hanya mengamati progress; jangan pin halaman panjang atau memaksa jeda. Scroll balik memundurkan state; pengguna tetap dapat menggulir melewati section. Fallback menampilkan empat gambar/ilustrasi 2D. Tombol menuju anchor item Donat di menu (`#menu-donat`). |
| Menu — AC4.1–4.8 | Tampilkan semua item dalam satu grid/list tanpa kategori, pencarian, atau filter. Kartu menunjukkan foto, nama, harga/harga menyusul langsung; tilt ringan dengan CSS perspective/GSAP hanya pada hover/focus/touch, tidak memakai model 3D per kartu. Klik membuka elemen `<dialog>` full-viewport, dengan foto, nama, harga, deskripsi, bahan, dan alergen. Animasi kartu-ke-dialog singkat; tutup dengan tombol, Escape, atau Back di HP (history state/popstate), pulihkan fokus dan posisi scroll. `available: false` memiliki badge jelas dan CTA nonaktif; item itu tidak tersedia di pilihan form. Kedua CTA **Pesan via WhatsApp** di dialog menutup dialog, memperbarui history ke `#pesan`, menggulir ke form, dan mencentang produk aktif lewat event DOM tanpa me-reload halaman. Produk baru mendapat jumlah awal 1; produk yang sudah tercentang mempertahankan jumlah, produk lain, dan seluruh isian form. Perilaku berlaku juga setelah berpindah produk lewat rekomendasi. Dialog harus tetap dapat digunakan jika animasi mati. |
| Sejarah — AC5.1–5.5 | Render 4–6 momen, tahun, foto, dan 1–2 kalimat sebagai track horizontal native (`overflow-x: auto`, `scroll-snap-type`). Sediakan penanda tahun dan tombol panah berlabel/keyboard-operable serta petunjuk geser pada HP. Jangan tangkap wheel vertikal atau mengunci page scroll; setelah track terakhir, scroll vertikal normal ke kontak. Item terakhir `Sekarang`. |
| Kontak/peta — AC6.1–6.6 | Desktop: data kontak/jam kiri, peta kanan; HP: kontak dahulu lalu peta. Tampilkan alamat, WhatsApp, telepon, sosial, dan jam per hari hanya dari data terverifikasi; tandai hari ini menurut `Asia/Jakarta`. Tombol arah membuka URL Google Maps berdasarkan alamat/koordinat yang benar-benar diberikan; tombol telepon memakai `tel:`. Load Maps JS API saat section mendekati viewport, dengan custom map style/map ID dan Advanced Marker berlabel Rina’s Bakery. Bila key/koordinat belum ada atau API gagal, gunakan fallback bermerek dan tombol arah bila data tersedia—jangan render lokasi tebakan. |
| Form WhatsApp — AC7.1–7.5 | Form HTML semantik: nama; pilihan multi-produk dari daftar yang `available`; kuantitas integer minimal 1 per produk; tanggal/jam dibutuhkan; ambil sendiri/COD area Tulungagung; alamat wajib hanya saat COD; catatan opsional. Validasi native + pesan Indonesia yang dekat dengan field; jangan buka WhatsApp jika invalid. Pratinjau di textarea diperbarui real-time pada setiap perubahan isian meski form belum lengkap, hanya menampilkan field yang sudah terisi/valid (tanpa `undefined`, `NaN`, atau `Invalid Date`); tetap dapat diedit sebelum CTA **Kirim via WhatsApp**, dan suntingan dipertahankan sampai rincian berubah. CTA membuka `https://wa.me/<E164>?text=<encodeURIComponent>` di tab/chat hanya setelah form valid; tidak mengirim otomatis dan tampilkan bahwa pesanan sah setelah konfirmasi toko. Simpan draft di `sessionStorage` agar kembali dari WhatsApp memulihkan isian, hanya selama tab/sesi, tanpa server. Jangan menyimpan pesan/kontak ke analytics. Validasi tanggal/jam terhadap jam buka yang diketahui; jika jam toko belum diisi, tampilkan bahwa jadwal belum dapat diverifikasi, jangan mengarang aturan. |
| Footer — AC8.1–8.5 | Tampilkan pesan COD area Tulungagung, kalimat penutup dan CTA, nav Tentang/Menu/Cerita/Kontak menuju ID section, logo, ringkasan jam/alamat/sosial yang telah dikonfirmasi, dan hak cipta. Smooth scroll dinonaktifkan saat `prefers-reduced-motion: reduce`. |
| Pembatas gelombang — AC10.1–10.5 | Buat komponen presentasional `SectionDivider.astro` dengan SVG inline responsif; `path` mengisi warna latar section berikutnya. Tempatkan di tiap batas section utama, bukan header. Atur tinggi dengan `clamp()`, lebar 100%, tanpa overflow/overlap. Tandai `aria-hidden="true"` dan `focusable="false"`; tidak membutuhkan Three.js/animasi sehingga selalu tampil pada fallback dan reduced-motion. |

## 5. Pipeline dan batas aset 3D

### Proses produksi

1. Buat master di Blender (`.blend`), skala/origin konsisten, material PBR sederhana, apply transforms, hapus kamera/lampu/mesh tersembunyi yang tidak dipakai.
2. Ekspor glTF 2.0 **GLB**; gunakan model low-poly dengan siluet/bentuk pastel jelas. Pisahkan bahan yang perlu bergerak sebagai mesh/node terpisah.
3. Jalankan validasi dan optimasi lokal menggunakan `@gltf-transform/cli`: deduplikasi/flatten sesuai scene, meshopt untuk geometri/animasi, resize texture maksimal 1K, KTX2/Basis untuk texture map. Jangan mengompresi satu file berulang dengan lossy pipeline tanpa cek visual.
4. Uji GLB di perangkat Android kelas menengah dan iPhone; ukur transfer size, decode time, GPU memory, serta tampilan fallback.
5. Simpan master `.blend` di penyimpanan sumber kerja, bukan payload website. Commit file runtime GLB/tekstur terkompresi dan fallback yang memang digunakan.

### Target teknis aset

| Aset | Format dan batas |
| --- | --- |
| Runtime 3D | GLB glTF 2.0; meshopt, KTX2/Basis untuk tekstur. Satu jalur kompresi geometri yang kompatibel; hindari Draco + Meshopt sekaligus. |
| Ukuran unduh scene hero | Target ≤700 KB; hard budget 900 KB. Model/tekstur lazy-load, bukan bagian render-blocking awal. |
| Scene proses | Satu scene gabungan ≤800 KB; total unduh GLB hero + proses ≤1.5 MB. Gunakan ulang model/tekstur yang sama bila secara visual sesuai. |
| Poligon | Hero ≤30.000 triangle; scene proses ≤40.000 triangle aktif. Tidak membuat 9 model 3D produk untuk kartu katalog. |
| Tekstur | Maksimum 1024×1024 untuk hero/proses; 512×512 diprioritaskan untuk objek kecil. Batasi material dan draw call; gunakan atlas jika tidak menambah biaya memori. |
| Foto produk/profil/sejarah | AVIF/WebP responsif, foto hero fallback LCP ≤150 KB; foto katalog umumnya ≤100 KB per ukuran tampilan. Gunakan dimensi/resolusi yang sesuai layar. |
| Font/ikon | WOFF2 lokal, subset karakter Latin/Indonesia, maksimal dua bobot font; ikon sebagai SVG inline/lokal. |

### Daftar aset yang dibutuhkan

- Logo dan warna merek dari pemilik.
- Fallback foto/ilustrasi pastel untuk hero.
- GLB pastel dan bahan isiannya terpisah; jenis bahan menunggu resep asli dan persetujuan pemilik (AC1.2).
- Adegan donat: roti, selai, meses, hasil jadi (AC3.1); foto/ilustrasi fallback 2D untuk tiap tahap.
- Sembilan foto menu sesuai daftar PRD; bukan kategori dan bukan model 3D.
- Potret pemilik; 4–6 foto momen sejarah.
- SVG/vektor penggulung adonan untuk kursor custom.
- Open Graph/social share image statis.

## 6. Animasi dan interaksi hover/kursor

- Pakai `transform`/`opacity` agar animasi tidak mengubah layout; durasi interaksi umum 150–300 ms, easing konsisten.
- Hover/focus tombol: sedikit perubahan elevasi/warna; foto/kartu: tilt maksimal kecil (sekitar 3–5 derajat) dan shadow. Pada layar sentuh gunakan state active/tap, bukan hover yang menetap.
- GSAP/ScrollTrigger hanya untuk proses, hero, dan FLIP/open-close dialog; inisialisasi setelah client load dan teardown listener saat komponen dibuang.
- Respect `prefers-reduced-motion`: hilangkan parallax/tilt, durasi transisi, dan scrubbing; tetap tampilkan semua state/konten.
- Kursor desktop: elemen SVG penggulung adonan kecil dengan hotspot di bagian paling atas penggulung agar klik tepat sasaran dan tetap jelas; ikuti pointer memakai `requestAnimationFrame`, rotasi/scale kecil pada link/button. Gunakan hanya `pointer: fine`, sembunyikan di touch. Pertahankan penggulung di seluruh `#order-form`, termasuk kolom ketik, tanggal, jam dan tombol nonaktif. Pertahankan fokus, garis sisip dan seleksi teks bawaan. Di luar form pesanan, gunakan kursor bawaan pada kolom ketik. Jangan menutup label/teks; gunakan cursor native jika JS gagal.
- Aksi yang bisa ditekan tetap memiliki focus-visible yang terlihat; kursor dekoratif `aria-hidden` dan `pointer-events: none`.

## 7. Performa, responsif, aksesibilitas, SEO

### Performa dan perangkat lemah

- Kriteria PRD AC9.2: konten utama hero terlihat maksimal 3 detik pada koneksi seluler biasa. HTML hero, font fallback, CTA, dan poster harus tampil tanpa menunggu WebGL, Maps, atau GSAP.
- Hindari JavaScript hydration global. Bundle Three.js dipisah melalui `import()`; model diminta hanya saat hero/proses terlihat dan perangkat mendukung WebGL.
- Jangan lazy-load poster hero; tetapkan `width`/`height`, gunakan `fetchpriority="high"` hanya pada gambar LCP yang benar. Lazy-load foto di bawah fold dan peta.
- Jika `prefers-reduced-motion`, WebGL tidak tersedia, context loss, perangkat terdeteksi low-memory/low-core, atau frame rate tidak memadai, gunakan visual statis; foto, harga, bahan, dan CTA tetap lengkap (AC9.3).
- Hindari auto-rotate terus-menerus; pause saat tab tersembunyi/offscreen. Batasi pixel ratio renderer (mis. maksimal 1.5 pada mobile).
- Kompresi output Astro dan cache aset bernama-hash oleh CDN. Jangan menampilkan skeleton kosong untuk model.

### Responsif

- Mobile-first, cek lebar 320 px ke atas; breakpoint desain sekitar 768 px dan 1024 px, disesuaikan saat layout nyata dibuat.
- Hero menjaga area teks dan CTA terlihat tanpa overlap; desktop dua kolom boleh menjadi satu kolom di HP.
- Menu satu/dua kolom di ponsel sesuai lebar, lebih banyak kolom di desktop; informasi nama dan harga jangan tersembunyi di hover.
- Dialog produk dan form dapat discroll dalam viewport pendek; tombol utama mudah dijangkau ibu jari.
- Timeline dapat digeser horizontal dengan touch dan tetap dapat diakses dengan keyboard.

### Aksesibilitas

Target WCAG 2.2 AA: kontras teks, heading berurutan, landmark semantik, label setiap input, error terhubung dengan `aria-describedby`, status validasi diumumkan, target sentuh memadai, alt foto informatif, tombol berlabel, dan seluruh fungsi dapat dipakai keyboard. Dialog mengunci fokus dengan benar, Escape menutup, fokus kembali ke kartu asal. Tidak ada informasi yang hanya disampaikan lewat warna, animasi, hover, atau 3D. Hormati zoom browser dan reduced motion.

### SEO dasar

- Bahasa dokumen `id`, satu H1 berisi nama/usaha, title dan description lokal yang ditulis natural, canonical dari domain deployment, favicon, Open Graph/Twitter image.
- Buat JSON-LD `Bakery`/`LocalBusiness` hanya dari informasi toko yang sudah dikonfirmasi; jangan masukkan alamat, jam, nomor, harga, atau koordinat placeholder/null.
- Tambahkan `@astrojs/sitemap` `3.7.8` setelah domain production tersedia dan set `site` pada `astro.config.mjs`; `robots.txt` mengizinkan halaman publik. Satu halaman tetap memiliki link anchor semantik.

## 8. Keamanan, deployment, dan pengujian

### Keamanan dan privasi

- Halaman statis tidak menerima/menyimpan order di server. WhatsApp hanya dibuka setelah validasi lokal dan pengguna tetap meninjau lalu mengirim sendiri.
- Nomor WhatsApp, alamat COD, nama, dan catatan dapat masuk ke URL teks WhatsApp. Hindari analytics pihak ketiga yang menangkap query/isi form; beri tahu pengguna bahwa pengiriman beralih ke WhatsApp.
- Jangan masukkan konten pengguna melalui `innerHTML`; gunakan DOM/text binding dan validasi URL sosial menggunakan skema HTTPS.
- Google Maps browser key memang terlihat oleh klien: simpan sebagai `PUBLIC_GOOGLE_MAPS_API_KEY` pada environment build/hosting, batasi HTTP referrer ke domain localhost/deployment dan batasi API yang boleh dipakai ke Maps JavaScript API. Buat quota/billing alert di Google Cloud. API key bukan secret; jangan pernah memakai service-account key atau server credential di frontend. Simpan map ID sebagai config publik; jangan expose data selain yang diperlukan.
- Jika menambah Content Security Policy, allowlist hanya domain aset/peta yang dibutuhkan dan uji loader Google Maps; jangan melemahkan CSP dengan `unsafe-eval` tanpa alasan dan persetujuan teknis.

### Deployment

1. Commit `package.json` dan `bun.lock`; CI/developer menjalankan `bun install --frozen-lockfile`.
2. Build `bun run build`; artefak deploy adalah direktori `dist/`.
3. Hubungkan repository ke Cloudflare Pages dengan build command `bun run build`, output directory `dist`; pastikan versi Bun CI sesuai `packageManager`.
4. Isi variabel map key publik yang sudah dibatasi referrer di konfigurasi environment Cloudflare; isi domain production di `site` dan canonical/SEO.
5. Preview deployment untuk cek peta, link WhatsApp, gambar, dan fallback sebelum production.
6. Untuk perubahan harga/menu, update `src/data/menu.ts`, foto/aset terkait, jalankan test/build, lalu deploy statis. Tidak ada panel admin.

### Rencana pengujian

- **Data/unit:** harga null dan harga tersedia, format rupiah, item unavailable tidak dapat dipilih, formatter pesan WhatsApp, kuantitas minimum, validasi COD/alamat, validasi waktu/hari toko dan zona `Asia/Jakarta`.
- **Fungsional/browser:** logo kembali ke atas, header scroll state, tombol hero, proses maju/mundur tanpa scroll trap, anchor Donat, dialog tutup/Escape/Back dan pemulihan fokus/scroll, kedua CTA dialog menuju `#pesan` dengan produk tercentang dan isian lain tetap, preview parsial real-time dapat diedit, sesi kembali memulihkan form, link `wa.me` hanya terbuka setelah valid.
- **Maps:** koordinat/map ID valid, key tidak valid, API gagal/offline, fallback tanpa key, arah dan telepon dengan placeholder tidak aktif.
- **Responsive/accessibility:** viewport 320 px, ponsel umum, tablet/desktop; keyboard-only, screen reader smoke test, zoom, reduced motion, contrast, focus visibility; pastikan wave divider tidak overflow, menutupi konten, atau diumumkan screen reader.
- **Visual/performance:** fallback saat WebGL tidak ada/context lost, model dan foto gagal, device low-end; audit LCP dan ukuran transfer di simulasi mobile; verifikasi target hero 3 detik PRD.
- **Release gate:** `bun install --frozen-lockfile`, `bun run build`, dan Playwright E2E untuk alur kritis bila test suite sudah dibuat; lakukan pemeriksaan manual pada perangkat mobile sebelum deploy.

## 9. Urutan pengerjaan

1. Konfirmasi/isi konten yang belum ada dari pemilik: bahan dan alergen, harga, resep untuk adegan 3D, foto, profil, sejarah, alamat, nomor, sosial, jam, koordinat, dan ketentuan COD.
2. Siapkan token warna/typography, data TS bertipe, format harga, layout halaman statis, komponen `SectionDivider`, metadata SEO, serta fallback gambar; pastikan semua konten inti dan CTA berjalan tanpa JS.
3. Implementasikan header, hero statis, profil, menu katalog/dialog dan status availability; uji baca/pesan di HP.
4. Implementasikan form, validasi, preview pesan yang dapat diedit, deep link WhatsApp, dan pemulihan draft sesi.
5. Implementasikan kontak/jam/tombol telepon/arah; siapkan Google Cloud map ID dan API key terbatas; buat fallback sebelum integrasi peta.
6. Implementasikan lini masa horizontal dan adegan proses dengan scroll biasa, fallback gambar, reduced-motion path, dan tombol Donat.
7. Produksi serta optimasi model GLB; pasang Three.js/GSAP secara lazy dan aktifkan kursor custom desktop setelah uji usability.
8. Jalankan pengujian responsif, aksesibilitas, performa, SEO, dan keamanan; deploy preview lalu production ke Cloudflare Pages.

## Referensi versi dan API

- [Astro releases](https://docs.astro.build/en/upgrade-astro/) — Astro `7.5.3` saat dokumen disusun.
- [Three.js releases](https://github.com/mrdoob/three.js/releases) — `0.188.0`.
- [GSAP](https://www.npmjs.com/package/gsap) — `3.15.1`.
- [glTF Transform CLI](https://www.npmjs.com/package/@gltf-transform/cli) — `4.5.1`.
- [Playwright](https://www.npmjs.com/package/@playwright/test) — `1.66.1`.
- [Astro sitemap](https://www.npmjs.com/package/@astrojs/sitemap) — `3.7.8`.
- [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) dan [Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/) — batas Free/build serta harga request aset statis.
- [Google Maps Advanced Markers](https://developers.google.com/maps/documentation/javascript/advanced-markers/overview) — map ID wajib untuk Advanced Markers; key, billing, dan API harus disiapkan di Google Cloud.
