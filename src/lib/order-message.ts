import { whatsappUrl } from './contact-links';
import { getDaySchedule, getWeekdayInJakarta, type ScheduleSource } from './opening-hours';

const jakartaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });
const displayDate = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

export function todayInJakarta(now = new Date()) {
  return jakartaDate.format(now);
}

export function checkSchedule(source: ScheduleSource, date: string, time: string, now = new Date()) {
  // The date and time controls contain shop-local values, regardless of the device's zone.
  const day = new Date(`${date}T00:00:00+07:00`);
  let dateError = '';
  let timeError = '';
  let hint = '';
  let minTime = '';
  let maxTime = '';
  if (!Number.isFinite(day.getTime()) || todayInJakarta(day) !== date) {
    dateError = 'Pilih tanggal yang valid.';
  } else if (date < todayInJakarta(now)) {
    dateError = 'Pilih hari ini atau tanggal berikutnya.';
  } else {
    const schedule = getDaySchedule(source, getWeekdayInJakarta(day));
    if (schedule.state === 'closed') {
      dateError = 'Toko tutup pada hari itu. Pilih tanggal lain.';
    } else if (schedule.state === 'unknown') {
      hint = 'Jam buka belum diketahui. Konfirmasi jadwal lewat WhatsApp.';
    } else {
      minTime = schedule.open;
      maxTime = schedule.close;
      hint = `Jam buka ${minTime}–${maxTime} WIB`;
      if (time < minTime || time > maxTime) {
        timeError = `Pilih jam antara ${minTime} dan ${maxTime} WIB.`;
      }
    }
  }

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    timeError = 'Isi jam yang dibutuhkan.';
  } else if (!dateError && new Date(`${date}T${time}:00+07:00`) < now) {
    timeError = 'Pilih waktu yang belum lewat.';
  }
  return { dateError, timeError, hint, day, minTime, maxTime };
}

export function validQuantity(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) >= 1;
}

type Order = {
  name: string;
  products: { name: string; quantity: number }[];
  day: Date;
  time: string;
  method: 'pickup' | 'cod';
  address: string;
  notes: string;
};

export function orderMessage(order: Order) {
  const items = order.products.map(({ name, quantity }) => `${name} ${quantity}`).join(', ');
  return [
    'Halo Rina’s Bakery, saya mau pesan:',
    `Nama: ${order.name.trim()}`,
    `Pesanan: ${items}`,
    `Dibutuhkan: ${displayDate.format(order.day)}, pukul ${order.time.replace(':', '.')} WIB`,
    `Cara terima: ${order.method === 'cod' ? 'COD' : 'Ambil sendiri'}`,
    ...(order.method === 'cod' ? [`Alamat: ${order.address.trim()}`] : []),
    ...(order.notes.trim() ? [`Catatan: ${order.notes.trim()}`] : []),
  ].join('\n');
}

export function orderUrl(number: string | null, message: string) {
  const chat = whatsappUrl(number);
  return chat && message.trim() ? `${chat}?text=${encodeURIComponent(message)}` : null;
}
