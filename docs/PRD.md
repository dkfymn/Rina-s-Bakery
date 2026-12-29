# PRD — Landing Page 3D Rina’s Bakery

Disusun untuk Hisan · 23 Desember 2026

## 1. Ringkasan

Website satu halaman bervisual 3D untuk toko roti dan jajanan Rina’s Bakery di area Tulungagung. Website ini berperan sebagai **katalog yang mudah dibaca** dan **pengarah ke WhatsApp**. Pengunjung melihat produk, harga, dan bahan, lalu memesan lewat chat. Tidak ada keranjang belanja dan tidak ada pembayaran otomatis.

Seluruh konten toko (menu, harga, profil, jam buka, sejarah, dan kontak) ditulis langsung di file sumber oleh developer dan dibangun sebagai situs statis. Website tidak memakai database, CMS, atau backend untuk menyimpan pesanan; form hanya menyusun pesan di browser dan membuka WhatsApp untuk ditinjau serta dikirim pengunjung.

## 2. Tujuan produk

1. Pelanggan bisa menemukan nama varian, foto, dan harga dengan cepat.
2. Pelanggan bisa tahu bahan apa saja yang dipakai di tiap produk.
3. Pelanggan bisa memesan lewat WhatsApp tanpa bingung mengetik.
4. Toko terlihat terpercaya lewat profil pemilik, proses pembuatan, dan sejarahnya.
5. Pelanggan tahu lokasi, jam buka, dan layanan COD di area Tulungagung.

**Prinsip utama:** kalau animasi 3D berbenturan dengan kemudahan membaca atau memesan, kemudahan yang menang.

## 3. Target pengguna

Persona berikut masih asumsi dan perlu dicek ke pemilik toko.

| Persona | Kebutuhan | Kendala | Yang dibantu website |
| --- | --- | --- | --- |
| Bu Sari, 38 th, ibu rumah tangga, memesan untuk arisan atau pengajian | Harga jelas, bisa pesan banyak, bisa COD | Tidak suka alur belanja yang rumit, membuka lewat HP | Menu dengan harga, form pesanan, info COD |
| Dimas, 20 th, mahasiswa atau panitia acara | Membandingkan varian dan menghitung anggaran | Waktunya sedikit, budget terbatas | Kartu menu ringkas dan tombol pesan langsung |
| Mbak Rani, 29 th, orang tua yang peduli bahan makanan | Tahu bahan dan kemungkinan alergen | Ragu membeli kalau bahannya tidak jelas | Daftar bahan di detail menu |

**Pengguna pendukung:** pemilik toko, yang menerima pesanan di WhatsApp dan butuh isi pesan yang lengkap serta rapi.

## 4. Susunan halaman

| Urutan | Bagian | Isi utama |
| --- | --- | --- |
| 0 | Header | Logo dan tombol pesan, latar muncul saat digulir |
| 1 | Hero | Pastel 3D dengan bahan melayang |
| 2 | Profil toko | Cerita singkat dan foto bundar pemilik |
| 3 | Proses pembuatan donat | Tahapan 3D dari roti, selai, dan meses |
| 4 | Menu | Kartu 3D yang bisa dibuka layar penuh |
| 5 | Sejarah toko | Lini masa horizontal |
| 6 | Kontak dan lokasi | Info, jam buka, peta |
| 7 | Form pemesanan | Isian yang diteruskan ke WhatsApp |
| 8 | Footer (usulan) | Pesan COD, navigasi halaman, kontak ringkas, ajakan pesan |

## 5. Fitur, user story, dan acceptance criteria

### F0. Header

**User story:** Sebagai pengunjung, aku ingin tampilan atas yang bersih dan tetap bisa memesan kapan saja.

- AC0.1: Header hanya berisi logo dan tombol **Pesan via WhatsApp**, tanpa tautan ke bagian halaman.
- AC0.2: Di hero, header tidak punya latar sehingga menyatu dengan visual.
- AC0.3: Saat halaman digulir, latar header muncul perlahan dengan transisi yang mulus.
- AC0.4: Saat kembali ke paling atas, latar header memudar lagi.
- AC0.5: Logo dan tombol tetap terbaca, baik dengan latar maupun tanpa latar.
- AC0.6: Di HP, header tetap berisi logo dan tombol WhatsApp saja. Menekan logo membawa pengunjung kembali ke atas.

### F1. Hero: pastel melayang

Referensi: [bar-topas.ch](https://bar-topas.ch/)

**User story:** Sebagai pengunjung baru, aku ingin langsung tahu ini toko apa dan merasa tergoda dengan produknya.

- AC1.1: Satu pastel 3D menjadi fokus utama, dikelilingi bahan isiannya yang berceceran di udara.
- AC1.2: Bahan yang tampil sesuai dengan resep asli toko.
- AC1.3: Nama toko, satu kalimat ajakan, tombol **Pesan via WhatsApp**, dan tombol **Lihat Menu** terlihat tanpa menggulir.
- AC1.4: Bahan bergerak halus saat halaman digulir atau disentuh, tanpa menutupi teks dan tombol.
- AC1.5: Kalau visual 3D belum siap, gambar diam pastel tampil lebih dulu sehingga layar tidak pernah kosong.

### F2. Profil toko

Referensi: [kesbeke.onform.studio](https://kesbeke.onform.studio/)

**User story:** Sebagai calon pembeli, aku ingin mengenal siapa di balik toko ini supaya lebih percaya.

- AC2.1: Teks profil berada di kiri dan foto bundar pemilik di kanan.
- AC2.2: Profil berisi nama pemilik, keunikan toko, dan maksimal sekitar 80 kata.
- AC2.3: Di HP, foto dan teks tersusun atas-bawah tanpa terpotong.

### F3. Proses pembuatan donat

Referensi: [bar-topas.ch](https://bar-topas.ch/)

**User story:** Sebagai pengunjung, aku ingin melihat cara produk dibuat supaya yakin dengan bahannya.

- AC3.1: Proses tampil bertahap: roti, lalu selai, lalu taburan meses, lalu hasil jadi.
- AC3.2: Setiap tahap punya nomor, judul pendek, dan satu kalimat penjelasan.
- AC3.3: Tahapan maju mengikuti guliran dan mundur saat digulir balik.
- AC3.4: Pengunjung bisa melewati bagian ini hanya dengan terus menggulir, tanpa harus menunggu animasi selesai.
- AC3.5: Di akhir proses ada tombol menuju Donat di bagian menu.

### F4. Menu dengan kartu 3D

Referensi: [kesbeke.onform.studio](https://kesbeke.onform.studio/)

**User story:**

- Sebagai pembeli, aku ingin melihat foto, nama varian, dan harga sekaligus supaya cepat memilih.
- Sebagai pembeli yang peduli bahan, aku ingin membuka detail produk untuk melihat komposisinya.
- Sebagai pembeli, aku ingin memesan produk yang sedang kulihat tanpa mengetik namanya.

Acceptance criteria:

- AC4.1: Setiap kartu menampilkan foto besar, nama varian, dan harga tanpa perlu ditekan.
- AC4.2: Kartu memberi efek 3D (miring atau terangkat) saat disorot atau disentuh.
- AC4.3: Menekan kartu membukanya menjadi layar penuh dengan animasi yang mulus dan tanpa kedipan.
- AC4.4: Tampilan layar penuh berisi foto, nama, harga, deskripsi singkat, daftar bahan, dan info alergen (misalnya telur, susu, gluten, kacang).
- AC4.5: Tombol besar **Pesan via WhatsApp** di detail produk menutup dialog dan mengarahkan pengunjung ke form pemesanan `#pesan` di halaman yang sama, tanpa langsung membuka WhatsApp atau tab baru. Produk yang sedang dibuka otomatis tercentang dengan jumlah awal 1; jika produk itu sudah tercentang, jumlah sebelumnya dipertahankan. Produk lain dan seluruh isian form sebelumnya tidak berubah. Perilaku ini juga berlaku setelah pengunjung berpindah produk lewat rekomendasi di dalam dialog.
- AC4.6: Detail bisa ditutup lewat tombol tutup atau tombol kembali di HP, lalu pengunjung kembali ke posisi menu sebelumnya.
- AC4.7: Produk yang sedang tidak tersedia diberi label yang jelas, tombol pesannya nonaktif, dan tidak bisa dipilih di form.
- AC4.8: Gaya tampilan mengikuti referensi: foto produk menonjol, nama berukuran besar, dan keterangan singkat yang ceria.

**Daftar menu**

| Produk | Harga |
| --- | --- |
| Pastel | Menyusul |
| Risol | Menyusul |
| Sosis Solo | Menyusul |
| Donat | Menyusul |
| Putu Ayu | Menyusul |
| Kue Lapis | Menyusul |
| Kue Lumpur | Menyusul |
| Lemper | Menyusul |
| Apem | Menyusul |

### F5. Sejarah toko

Referensi: [kesbeke.onform.studio](https://kesbeke.onform.studio/)

**User story:** Sebagai pengunjung, aku ingin mengikuti perjalanan toko secara singkat dan menarik.

- AC5.1: Sejarah tampil sebagai lini masa yang bergeser horizontal, berisi 4 sampai 6 momen.
- AC5.2: Setiap momen punya tahun, foto, dan satu sampai dua kalimat.
- AC5.3: Di HP, lini masa bisa digeser dengan jari dan ada petunjuk bahwa bisa digeser.
- AC5.4: Setelah momen terakhir, guliran berlanjut normal ke bagian kontak. Pengunjung tidak boleh merasa terjebak.
- AC5.5: Seperti referensi, ada deretan penanda tahun dan tombol panah. Lini masa berakhir di momen “Sekarang”.

### F6. Kontak dan lokasi

Referensi: [bar-topas.ch](https://bar-topas.ch/)

**User story:** Sebagai pembeli, aku ingin tahu alamat dan jam buka supaya bisa datang atau memesan di waktu yang tepat.

- AC6.1: Di kiri tampil alamat, nomor WhatsApp, telepon, media sosial, dan jadwal buka per hari.
- AC6.2: Di kanan tampil Google Maps dengan tampilan yang diselaraskan dengan warna merek, dengan penanda besar Rina’s Bakery seperti gaya referensi.
- AC6.3: Ada tombol **Petunjuk Arah** yang membuka Google Maps.
- AC6.4: Ada tombol **Telepon Kami** yang langsung memanggil nomor toko di HP.
- AC6.5: Di HP, info tampil di atas dan peta di bawah.
- AC6.6: Jadwal hari ini ditandai agar pengunjung langsung tahu jam buka hari itu.

### F7. Form pemesanan ke WhatsApp

**User story:** Sebagai pembeli, aku ingin mengisi form singkat supaya pesananku terkirim lengkap lewat WhatsApp.

| Isian | Wajib | Catatan |
| --- | --- | --- |
| Nama | Ya |  |
| Produk atau varian | Ya | Dipilih dari daftar menu yang tersedia, bisa lebih dari satu |
| Jumlah per produk | Ya | Minimal 1 |
| Tanggal dan jam dibutuhkan | Ya | Mengikuti jam buka toko |
| Cara terima | Ya | Ambil sendiri atau COD area Tulungagung |
| Alamat | Ya, jika COD | Muncul hanya saat COD dipilih |
| Catatan | Tidak | Misalnya permintaan khusus |

- AC7.1: Isian wajib yang kosong diberi pesan yang jelas, dan WhatsApp belum dibuka.
- AC7.2: Setelah form lengkap, tombol **Kirim via WhatsApp** membuka chat toko dengan pesan yang sudah tersusun rapi.
- AC7.3: Pratinjau pesan langsung diperbarui secara real-time saat pengunjung memilih produk atau mengubah isian—termasuk jumlah, nama, tanggal, jam, cara terima, alamat, dan catatan—meski form belum lengkap. Pratinjau hanya menampilkan informasi yang sudah diisi tanpa nilai rekaan. Pengunjung masih bisa membaca dan mengubah pesan sebelum mengirimnya, dan validasi tetap wajib sebelum membuka WhatsApp.
- AC7.4: Ada keterangan bahwa pesanan baru dianggap masuk setelah dikonfirmasi toko lewat chat.
- AC7.5: Kalau pengunjung kembali ke website, isian form masih ada.

Contoh pesan:

> Halo Rina’s Bakery, saya mau pesan:\
Nama: Sari\
Pesanan: Pastel 20, Donat 10\
Dibutuhkan: Sabtu, 9 Januari, pukul 09.00\
Cara terima: COD\
Alamat: (alamat lengkap)\
Catatan: tolong sertakan cabai

Jumlah di contoh ini hanya ilustrasi.

### F8. Footer (usulan)

**User story:** Sebagai pengunjung yang sudah sampai bawah, aku ingin diingatkan cara memesan tanpa menggulir ke atas.

- AC8.1: Ada pesan menonjol: **“Menerima COD untuk area Tulungagung”**.
- AC8.2: Ada kalimat penutup, misalnya “Lagi pengin yang anget? Chat kami, yuk”, beserta tombol **Pesan via WhatsApp**.
- AC8.3: Navigasi **Tentang, Menu, Cerita, Kontak** berada di footer. Menekannya menggulir halaman dengan mulus ke bagian tersebut.
- AC8.4: Berisi logo, jam buka ringkas, alamat, dan media sosial.
- AC8.5: Ada tulisan hak cipta Rina’s Bakery.

### F9. Pembatas bergelombang antarbagian

Referensi visual: [bar-topas.ch](https://bar-topas.ch/). Gunakan sebagai inspirasi bentuk pembatas, bukan menyalin desain secara persis.

**User story:** Sebagai pengunjung, aku ingin perpindahan antarbagian terasa lembut dan konsisten dengan gaya visual toko.

- AC10.1: Setiap batas antarbagian utama—hero, profil, proses, menu, sejarah, kontak, form, dan footer—memiliki pembatas bergelombang yang menyatu dengan warna latar bagian berikutnya.
- AC10.2: Bentuk gelombang responsif di desktop dan HP, tidak menyebabkan scroll horizontal, menutupi konten, atau mengurangi ruang baca/tap.
- AC10.3: Pembatas tetap tampil sebagai elemen dekoratif statis saat 3D/animasi dimatikan atau gagal.
- AC10.4: Pembatas dekoratif tidak dibacakan screen reader dan tidak mengambil fokus keyboard.
- AC10.5: Kontras warna isi bagian tetap memenuhi keterbacaan; pembatas tidak menggantikan batas/label yang menyampaikan informasi.

### Berlaku untuk seluruh halaman

- AC9.1: Semua fitur nyaman dipakai di HP, karena diperkirakan sebagian besar pengunjung memakai HP.
- AC9.2: Konten utama hero sudah terlihat dalam 3 detik pada koneksi seluler biasa.
- AC9.3: Di HP yang kurang kuat, visual 3D boleh disederhanakan, tetapi foto, harga, bahan, dan tombol pesan tetap lengkap.
- AC9.4: Teks berbahasa Indonesia, mudah dibaca, dan kontras dengan latarnya.
- AC9.5: Harga ditulis konsisten, misalnya Rp3.000 per pcs.
- AC9.6: Animasi hover diperbanyak, terutama pada tombol, tautan, kartu, dan foto. Tidak wajib ada di semua elemen.
- AC9.7: Di HP, elemen penting memberi respons serupa saat disentuh.
- AC9.8: Animasi hover singkat dan halus, tanpa menggeser tata letak atau mengganggu keterbacaan.
- AC9.9: Di komputer, kursor diganti dengan kursor custom berbentuk penggulung adonan.
- AC9.10: Kursor bereaksi (misalnya berputar) saat berada di atas elemen yang bisa ditekan.
- AC9.11: Ujung penunjuk kursor tetap jelas, ukurannya tidak menutupi teks atau tombol.
- AC9.12: Di desktop, kursor penggulung tetap terlihat di seluruh form pesanan, termasuk saat mengetik. Garis sisip dan seleksi teks tetap berfungsi. Di HP, kursor custom tidak tampil.

## 6. Di luar cakupan (out of scope)

- Keranjang belanja dan checkout
- Pembayaran otomatis atau online
- Pendaftaran akun dan login pelanggan
- Pelacakan status pesanan
- Stok yang berubah secara otomatis
- Perhitungan ongkir otomatis
- Pengantaran di luar area Tulungagung
- Halaman admin untuk mengubah menu (perubahan dilakukan oleh pembuat website)
- Ulasan pelanggan, blog, program poin, dan promo otomatis
- Versi bahasa selain Indonesia

## 7. Konten yang perlu disiapkan

**Dari pemilik toko:**

- Logo dan warna merek
- Daftar menu, harga, bahan, dan alergen tiap produk
- Foto produk yang terang dan konsisten
- Foto pemilik dan cerita singkat toko
- Momen sejarah beserta tahun dan fotonya
- Alamat, nomor WhatsApp, media sosial, dan jam buka
- Ketentuan COD: ongkos kirim, jika ada

**Aset 3D:**

- Pastel utuh dan bahan isiannya secara terpisah
- Roti, selai, meses, dan donat jadi untuk adegan proses
- Tampilan kartu menu
- Penggulung adonan untuk kursor custom
