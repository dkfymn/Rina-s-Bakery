/**
 * Kontrak data menu bersama untuk Rina's Bakery (merujuk docs/TSD.md bagian 3).
 *
 * File ini dipakai oleh:
 * - Katalog & detail produk (`src/components/Menu.astro`, Issue #5)
 * - Form pemesanan WhatsApp (Issue #8) lewat helper `getAvailableMenuItems`
 *
 * Catatan penting:
 * - Harga per pcs sudah diisi sesuai konfirmasi.
 * - Deskripsi, bahan, dan alergen bersumber dari resep umum Indonesia dan dapat disesuaikan tim jika resep toko berubah.
 * - Tidak ada kategori menu sesuai PRD.
 */

export type MenuItem = {
  /** Slug stabil untuk anchor HTML `#menu-<id>`, misalnya `"donat"` -> `#menu-donat`. */
  id: string;
  /** Nama varian produk yang ditampilkan di kartu, dialog, dan form. */
  name: string;
  /** Harga bulat dalam rupiah, atau `null` jika harga belum dikonfirmasi. */
  priceIdr: number | null;
  /** Label satuan terkonfirmasi (contoh: `"per pcs"`), atau `null` jika belum ada. */
  unitLabel: string | null;
  /** Path/URL foto produk terkonfirmasi. String kosong menampilkan placeholder jujur. */
  image: string;
  /** Deskripsi singkat produk, atau `null` jika belum dikonfirmasi. */
  description: string | null;
  /** Daftar bahan produk, atau `null` jika belum ada. */
  ingredients: string[] | null;
  /** Daftar alergen terkait bahan (telur, susu, gluten, kacang, dll.), atau `null` jika belum ada. */
  allergens: string[] | null;
  /** Status ketersediaan manual oleh developer (tanpa stok otomatis). */
  available: boolean;
};

/** Daftar 9 produk awal sesuai PRD tanpa kategori. */
export const MENU_ITEMS: readonly MenuItem[] = [
  {
    id: 'pastel',
    name: 'Pastel',
    priceIdr: 2500,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Pastel goreng berkulit renyah bergelombang dengan isian tumisan wortel, kentang, dan potongan telur rebus yang gurih.',
    ingredients: [
      'Tepung terigu',
      'Margarin',
      'Telur',
      'Wortel',
      'Kentang',
      'Daun bawang dan seledri',
      'Bawang merah dan bawang putih',
      'Garam, gula, dan lada',
    ],
    allergens: ['Gluten (tepung terigu)', 'Telur'],
    available: true,
  },
  {
    id: 'risol',
    name: 'Risol',
    priceIdr: 2500,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Risoles berbalut tepung panir garing keemasan dengan kulit tipis dan isian ragout ayam, wortel, serta kentang yang lembut.',
    ingredients: [
      'Tepung terigu',
      'Tepung tapioka',
      'Tepung panir',
      'Telur',
      'Daging ayam',
      'Wortel dan kentang',
      'Susu cair',
      'Margarin',
      'Bawang putih dan bawang bombay',
      'Seledri, garam, gula, dan lada',
    ],
    allergens: ['Gluten (tepung terigu dan panir)', 'Telur', 'Susu'],
    available: true,
  },
  {
    id: 'sosis-solo',
    name: 'Sosis Solo',
    priceIdr: 2500,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Gulungan kulit dadar telur tipis lembut berisi suwiran daging ayam berbumbu rempah gurih manis khas Solo.',
    ingredients: [
      'Tepung terigu',
      'Telur',
      'Daging ayam suwir',
      'Santan kelapa',
      'Bawang merah dan bawang putih',
      'Ketumbar dan kemiri',
      'Daun jeruk, daun salam, dan serai',
      'Garam dan gula merah',
    ],
    allergens: ['Gluten (tepung terigu)', 'Telur', 'Kelapa (santan)', 'Kemiri'],
    available: true,
  },
  {
    id: 'donat',
    name: 'Donat',
    priceIdr: 2500,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Donat kampung empuk bergaya klasik dengan olesan lembut dan taburan meses cokelat manis di atasnya.',
    ingredients: [
      'Tepung terigu',
      'Ragi instan',
      'Telur',
      'Susu cair',
      'Gula pasir',
      'Margarin',
      'Garam',
      'Meses cokelat',
    ],
    allergens: ['Gluten (tepung terigu)', 'Telur', 'Susu'],
    available: true,
  },
  {
    id: 'putu-ayu',
    name: 'Putu Ayu',
    priceIdr: 2500,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Kue kukus lembut beraroma pandan hijau dengan lapisan kelapa parut gurih di bagian atasnya.',
    ingredients: [
      'Tepung terigu',
      'Telur',
      'Gula pasir',
      'Santan kelapa',
      'Kelapa parut',
      'Pengembang kue (SP/TBM)',
      'Pasta pandan',
      'Vanili dan garam',
    ],
    allergens: ['Gluten (tepung terigu)', 'Telur', 'Kelapa'],
    available: true,
  },
  {
    id: 'kue-lapis',
    name: 'Kue Lapis',
    priceIdr: 2500,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Kue lapis kukus tradisional berlapis warna lembut dengan tekstur kenyal, manis, dan gurih santan.',
    ingredients: [
      'Tepung beras',
      'Tepung tapioka',
      'Santan kelapa',
      'Gula pasir',
      'Daun pandan',
      'Vanili dan garam',
      'Pewarna makanan',
    ],
    allergens: ['Kelapa (santan)'],
    available: true,
  },
  {
    id: 'kue-lumpur',
    name: 'Kue Lumpur',
    priceIdr: 2000,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Kue basah panggang lembut dari kentang kukus dan santan dengan rasa manis gurih serta taburan kismis di tengahnya.',
    ingredients: [
      'Kentang kukus',
      'Tepung terigu',
      'Telur',
      'Gula pasir',
      'Santan kelapa',
      'Margarin',
      'Kismis',
      'Vanili dan garam',
    ],
    allergens: ['Gluten (tepung terigu)', 'Telur', 'Kelapa (santan)'],
    available: true,
  },
  {
    id: 'lemper',
    name: 'Lemper',
    priceIdr: 2500,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Jajanan ketan pulen gurih santan berisi suwiran ayam berbumbu rempah, dibungkus rapi dengan daun pisang.',
    ingredients: [
      'Beras ketan',
      'Santan kelapa',
      'Daging ayam suwir',
      'Bawang merah dan bawang putih',
      'Ketumbar dan kemiri',
      'Daun salam, daun jeruk, dan serai',
      'Garam, gula, dan merica',
      'Daun pisang (pembungkus)',
    ],
    allergens: ['Kelapa (santan)', 'Kemiri'],
    available: true,
  },
  {
    id: 'apem',
    name: 'Apem',
    priceIdr: 2500,
    unitLabel: 'per pcs',
    image: '',
    description:
      'Kue apem kukus empuk berpori halus dari tepung beras, santan, dan tape singkong dengan rasa manis legit.',
    ingredients: [
      'Tepung beras',
      'Tepung terigu atau tapioka',
      'Tape singkong',
      'Santan kelapa',
      'Gula pasir',
      'Ragi instan',
      'Daun pandan',
      'Vanili dan garam',
    ],
    allergens: ['Gluten (bila memakai tepung terigu)', 'Kelapa (santan)'],
    available: true,
  },
];

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const E164_DIGITS_PATTERN = /^[1-9]\d{7,14}$/;

/** Mengambil hanya produk yang berstatus tersedia (`available: true`) untuk pilihan form pesanan. */
export function getAvailableMenuItems(
  items: readonly MenuItem[] = MENU_ITEMS,
): MenuItem[] {
  return items.filter((item) => item.available);
}

/**
 * Memformat harga rupiah sesuai PRD AC9.5 (contoh: `Rp3.000 per pcs`).
 * Mengembalikan `"Harga menyusul"` apabila harga belum tersedia atau tidak valid.
 */
export function formatMenuPrice(
  priceIdr: number | null,
  unitLabel: string | null = null,
): string {
  if (priceIdr === null || !Number.isFinite(priceIdr) || priceIdr < 0) {
    return 'Harga menyusul';
  }

  const normalizedRupiah = rupiahFormatter
    .format(Math.round(priceIdr))
    .replace(/^Rp\s+/, 'Rp');
  const trimmedUnit = unitLabel?.trim();

  return trimmedUnit ? `${normalizedRupiah} ${trimmedUnit}` : normalizedRupiah;
}

/** Menyusun teks pesan WhatsApp per produk sesuai PRD AC4.5. */
export function buildProductOrderText(productName: string): string {
  return `Halo, saya mau pesan ${productName}. Jumlahnya: `;
}

/** Mengecek format nomor WhatsApp E.164 tanpa tanda `+` (sesuai standar `wa.me`). */
export function isValidWhatsAppE164(value: string | null): value is string {
  return typeof value === 'string' && E164_DIGITS_PATTERN.test(value);
}

/**
 * Menghasilkan URL `wa.me` untuk satu produk.
 * Mengembalikan `null` bila produk tidak tersedia atau nomor WhatsApp belum valid.
 */
export function buildMenuWhatsAppUrl(
  item: Pick<MenuItem, 'name' | 'available'>,
  whatsappE164: string | null,
): string | null {
  if (!item.available || !isValidWhatsAppE164(whatsappE164)) {
    return null;
  }

  const text = encodeURIComponent(buildProductOrderText(item.name));
  return `https://wa.me/${whatsappE164}?text=${text}`;
}
