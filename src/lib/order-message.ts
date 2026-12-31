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

export type OrderProduct = {
  name: string;
  quantity: number;
  priceIdr?: number | null;
};

export function orderTotal(
  products: readonly { quantity: number; priceIdr?: number | null }[],
): number | null {
  if (products.length === 0) return null;
  let total = 0;
  for (const product of products) {
    const price = product.priceIdr;
    if (
      typeof price !== 'number' ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isSafeInteger(product.quantity) ||
      product.quantity < 1
    ) {
      return null;
    }
    total += Math.round(price) * product.quantity;
  }
  return total;
}

export type Order = {
  name: string;
  products: OrderProduct[];
  day: Date;
  time: string;
  method: 'pickup' | 'cod';
  address: string;
  notes: string;
};

/**
 * Order dengan bagian yang belum diisi ditandai null/absent.
 * `orderMessageFrom` hanya menampilkan informasi yang sudah ada,
 * sehingga pratinjau langsung bisa diperbarui tanpa menunggu form valid.
 */
export type OrderDraft = {
  name: string;
  products: OrderProduct[];
  day: Date | null;
  time: string | null;
  method: 'pickup' | 'cod' | null;
  address: string;
  notes: string;
};

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function orderMessageFrom(order: OrderDraft): string {
  const lines = ['Halo Rina’s Bakery, saya mau pesan:'];
  if (order.name.trim()) {
    lines.push(`Nama: ${order.name.trim()}`);
  }
  const products = order.products.filter(
    ({ name, quantity }) =>
      name.trim().length > 0 &&
      Number.isSafeInteger(quantity) &&
      quantity >= 1,
  );
  if (products.length > 0) {
    const items = products.map(({ name, quantity }) => `${name.trim()} ${quantity}`).join(', ');
    lines.push(`Pesanan: ${items}`);
  }
  const day =
    order.day && Number.isFinite(order.day.getTime()) ? order.day : null;
  const time = order.time && TIME_PATTERN.test(order.time) ? order.time : null;
  if (day || time) {
    const parts = [
      ...(day ? [displayDate.format(day)] : []),
      ...(time ? [`pukul ${time.replace(':', '.')} WIB`] : []),
    ];
    lines.push(`Dibutuhkan: ${parts.join(', ')}`);
  }
  if (order.method) {
    lines.push(`Cara terima: ${order.method === 'cod' ? 'COD' : 'Ambil sendiri'}`);
  }
  if (order.method === 'cod' && order.address.trim()) {
    lines.push(`Alamat: ${order.address.trim()}`);
  }
  if (order.notes.trim()) {
    lines.push(`Catatan: ${order.notes.trim()}`);
  }
  return lines.join('\n');
}

export function orderMessage(order: Order) {
  return orderMessageFrom({
    name: order.name,
    products: order.products,
    day: order.day,
    time: order.time,
    method: order.method,
    address: order.method === 'cod' ? order.address : '',
    notes: order.notes,
  });
}

export function orderUrl(number: string | null, message: string) {
  const chat = whatsappUrl(number);
  return chat && message.trim() ? `${chat}?text=${encodeURIComponent(message)}` : null;
}
