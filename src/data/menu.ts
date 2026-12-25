/**
 * Kontrak data menu bersama untuk Rina's Bakery (merujuk docs/TSD.md bagian 3).
 *
 * File ini dipakai oleh:
 * - Katalog & detail produk (`src/components/Menu.astro`, Issue #5)
 * - Form pemesanan WhatsApp (Issue #8) lewat helper `getAvailableMenuItems`
 *
 * Catatan penting:
 * - Jangan mengisi harga, deskripsi, bahan, alergen, atau foto rekaan.
 * - Nilai `null` atau string kosong berarti data belum dikonfirmasi pemilik toko.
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
  /** Daftar bahan resep asli terkonfirmasi, atau `null` jika belum ada. */
  ingredients: string[] | null;
  /** Daftar alergen terkonfirmasi (telur, susu, gluten, kacang, dll.), atau `null` jika belum ada. */
  allergens: string[] | null;
  /** Status ketersediaan manual oleh developer (tanpa stok otomatis). */
  available: boolean;
};

/** Daftar 9 produk awal sesuai PRD tanpa kategori. */
export const MENU_ITEMS: readonly MenuItem[] = [
  {
    id: 'pastel',
    name: 'Pastel',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
    available: true,
  },
  {
    id: 'risol',
    name: 'Risol',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
    available: true,
  },
  {
    id: 'sosis-solo',
    name: 'Sosis Solo',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
    available: true,
  },
  {
    id: 'donat',
    name: 'Donat',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
    available: true,
  },
  {
    id: 'putu-ayu',
    name: 'Putu Ayu',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
    available: true,
  },
  {
    id: 'kue-lapis',
    name: 'Kue Lapis',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
    available: true,
  },
  {
    id: 'kue-lumpur',
    name: 'Kue Lumpur',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
    available: true,
  },
  {
    id: 'lemper',
    name: 'Lemper',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
    available: true,
  },
  {
    id: 'apem',
    name: 'Apem',
    priceIdr: null,
    unitLabel: null,
    image: '',
    description: null,
    ingredients: null,
    allergens: null,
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
