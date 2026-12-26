export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type DayHours = { open: string; close: string } | null;

export type StoreInfo = {
  name: "Rina's Bakery";
  ownerName: string | null;
  profileText: string | null; // maksimum sekitar 80 kata
  ownerPhoto: string | null;
  whatsappE164: string | null; // digit internasional, tanpa tanda + untuk wa.me
  phoneE164: string | null;
  address: string | null;
  socialLinks: { label: string; url: string }[]; // hanya akun yang diberikan
  codArea: 'Tulungagung';
  openingHours: Record<Weekday, DayHours>;
  closedDays: Weekday[]; // hari yang sudah dikonfirmasi tutup; null tanpa entri ini berarti belum diketahui
  map: { lat: number | null; lng: number | null; mapId: string | null };
};

// Nilai yang belum diberikan pemilik tetap null/kosong. Jangan mengarang data.
export const store: StoreInfo = {
  name: "Rina's Bakery",
  ownerName: null,
  profileText: null,
  ownerPhoto: null,
  whatsappE164: null,
  phoneE164: null,
  address: null,
  socialLinks: [],
  codArea: 'Tulungagung',
  openingHours: {
    mon: null,
    tue: null,
    wed: null,
    thu: null,
    fri: null,
    sat: null,
    sun: null,
  },
  closedDays: [],
  map: { lat: null, lng: null, mapId: null },
};
