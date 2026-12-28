/**
 * Konten lini masa sejarah Rina's Bakery (F5, AC5.1–5.5).
 *
 * Urutan kronologis. Momen terakhir memakai `year: 'Sekarang'` sesuai TSD.
 * Cerita berasal dari materi pemilik yang diberikan untuk Issue #6.
 * Foto momen berasal dari file WhatsApp pemilik yang sudah dikonversi ke WebP.
 */

export type HistoryItem = {
  id: string;
  year: number | 'Sekarang';
  title: string;
  description: string;
  image: string;
  images: string[];
};

export const history: HistoryItem[] = [
  {
    id: '2011',
    year: 2011,
    title: 'Awal Berdiri dari Toko Donat',
    description:
      'Perjalanan Rina’s Bakery dimulai pada tahun 2011 dari sebuah toko donat. Dari sajian sederhana inilah langkah pertama kami di dunia kuliner bermula, sekaligus menjadi pijakan untuk terus belajar dan berkembang.',
    image: 'history-2011-toko.webp',
    images: [
      'history-2011-toko.webp',
      'history-2011-donat.webp',
      'history-2011-produksi.webp',
    ],
  },
  {
    id: '2019',
    year: 2019,
    title: 'Pilihan Menu Makin Beragam',
    description:
      'Seiring berjalannya waktu, etalase yang semula hanya diisi donat perlahan diramaikan oleh aneka jajanan, seperti putu ayu, kue lapis, apem, kue lumpur, dan masih banyak lagi. Dengan pilihan yang lebih lengkap, pelanggan kini bisa menemukan jajanan yang sesuai dengan selera dan kebutuhan mereka.',
    image: 'history-2019-kue-putih.webp',
    images: [
      'history-2019-kue-putih.webp',
      'history-2019-kue-hijau.webp',
      'history-2019-gorengan.webp',
    ],
  },
  {
    id: '2021',
    year: 2021,
    title: 'Tumbuh Lewat Promosi Digital',
    description:
      'Memasuki masa pascapandemi, kami mulai aktif memperkenalkan produk secara digital melalui Facebook dan Instagram, lalu berlanjut ke layanan pemesanan lewat WhatsApp. Dalam 5 tahun terakhir, minat pelanggan meningkat karena kami lebih mudah dijangkau dan pelanggan semakin praktis saat ingin memesan.',
    image: 'history-2021-kemasan.webp',
    images: ['history-2021-kemasan.webp'],
  },
  {
    id: '2026',
    year: 'Sekarang',
    title: '15 Tahun Melayani Tulungagung',
    description:
      'Sejak 2011 hingga hari ini, sudah sekitar 15 tahun Rina’s Bakery menemani masyarakat Tulungagung, baik untuk kebutuhan sehari-hari maupun berbagai acara. Kini tersedia 9 jajanan pilihan yang informasinya dapat dicek dengan mudah lewat HP; silakan pilih jajanan yang diinginkan, lalu pesan melalui WhatsApp.',
    image: 'history-2026-nampan.webp',
    images: ['history-2026-nampan.webp', 'history-2026-piring.webp'],
  },
];
