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
  map: { lat: number | null; lng: number | null; mapId: string | null; placeUrl: string | null };
};

// Nilai yang belum diberikan pemilik tetap null/kosong. Jangan mengarang data.
export const store: StoreInfo = {
  name: "Rina's Bakery",
  ownerName: null,
  profileText: null,
  ownerPhoto: null,
  whatsappE164: '6281331770225',
  phoneE164: null,
  address: 'Dsn. Bebekan, Ds. Balerejo, Kec. Kauman, Kab. Tulungagung',
  socialLinks: [
    {
      label: 'Instagram',
      url: 'https://www.instagram.com/rina.suryanti.58?avpt=MWE4ejVpMXdscWVzMQ==',
    },
    {
      label: 'Facebook',
      url: 'https://www.facebook.com/share/1ANorDXXeG/',
    },
  ],
  codArea: 'Tulungagung',
  openingHours: {
    mon: { open: '08:00', close: '16:00' },
    tue: { open: '08:00', close: '16:00' },
    wed: { open: '08:00', close: '16:00' },
    thu: { open: '08:00', close: '16:00' },
    fri: { open: '08:00', close: '16:00' },
    sat: { open: '08:00', close: '16:00' },
    sun: { open: '08:00', close: '16:00' },
  },
  closedDays: [],
  map: {
    lat: -8.0612821,
    lng: 111.8738753,
    mapId: null,
    placeUrl:
      'https://www.google.com/maps/place/Bu+RINA+%22Aneka+jajanan+dan+kue+basah%22/@-8.0614769,111.8738062,20z/data=!4m6!3m5!1s0x2e78e3fbd818f2cf:0xf7254e85a10c1ef6!8m2!3d-8.0612821!4d111.8738753!16s%2Fg%2F11s376pxj1',
  },
};
