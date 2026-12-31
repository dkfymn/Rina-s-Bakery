import { expect, test } from 'bun:test';
import {
  checkSchedule, orderMessage, orderMessageFrom, orderTotal, orderUrl, todayInJakarta, validQuantity,
} from '../src/lib/order-message';

// Test fixtures only. Friday has no published schedule.
const schedule = {
  openingHours: { wed: { open: '08:00', close: '16:00' }, thu: null, fri: null },
  closedDays: ['thu'],
};
const now = new Date('2027-01-05T17:05:00Z');
const day = '2027-01-06';

test('uses Jakarta calendar and hours including both endpoints', () => {
  expect(todayInJakarta(now)).toBe(day);
  for (const time of ['08:00', '16:00']) {
    expect(checkSchedule(schedule, day, time, now)).toMatchObject({ dateError: '', timeError: '' });
  }
  for (const time of ['', '07:59', '16:01', '24:00', '09:60']) {
    expect(checkSchedule(schedule, day, time, now).timeError).toBeTruthy();
  }
});

test('time picker follows the chosen day and clears limits without confirmed hours', () => {
  const source = { ...schedule, openingHours: { ...schedule.openingHours, wed: { open: '09:30', close: '14:15' } } };
  expect(checkSchedule(source, day, '', now)).toMatchObject({ minTime: '09:30', maxTime: '14:15' });
  for (const date of ['', '2027-01-05', '2027-01-07', '2027-01-08']) {
    expect(checkSchedule(source, date, '', now)).toMatchObject({ minTime: '', maxTime: '' });
  }
});

test('blocks invalid dates, past slots and closed days but warns for unknown hours', () => {
  for (const date of ['', '2027-02-30', '2027-01-05', '2027-01-07']) {
    expect(checkSchedule(schedule, date, '09:00', now).dateError).toBeTruthy();
  }
  expect(checkSchedule(schedule, day, '09:00', new Date('2027-01-06T02:01Z')).timeError).toBeTruthy();
  expect(checkSchedule(schedule, '2027-01-08', '07:00', now)).toMatchObject({
    dateError: '', timeError: '', hint: expect.stringContaining('belum diketahui'),
  });
});

test('requires positive whole quantities', () => {
  for (const value of ['', '0', '-2', '0.5', '1e2', 'NaN', '9007199254740992']) {
    expect(validQuantity(value)).toBe(false);
  }
  expect(validQuantity('1')).toBe(true);
  expect(validQuantity('20')).toBe(true);
});

const order = {
  name: ' Sari ', products: [{ name: 'Pastel', quantity: 20 }, { name: 'Donat', quantity: 10 }],
  day: new Date('2027-01-09T00:00:00+07:00'), time: '09:00', method: 'cod',
  address: ' Alamat uji ', notes: ' Sertakan cabai ',
};

test('formats all products, Jakarta date, COD address and optional notes', () => {
  expect(orderMessage(order)).toBe([
    'Halo Rina’s Bakery, saya mau pesan:',
    'Nama: Sari',
    'Pesanan: Pastel 20, Donat 10',
    'Dibutuhkan: Sabtu, 9 Januari 2027, pukul 09.00 WIB',
    'Cara terima: COD',
    'Alamat: Alamat uji',
    'Catatan: Sertakan cabai',
  ].join('\n'));
});

test('estimated total helper sums known prices without adding it to the message preview', () => {
  const priced = {
    ...order,
    products: [
      { name: 'Pastel', quantity: 20, priceIdr: 2500 },
      { name: 'Donat', quantity: 10, priceIdr: 2000 },
    ],
  };
  const message = orderMessage(priced);
  expect(message).toContain('Pesanan: Pastel 20, Donat 10');
  expect(message).not.toContain('Estimasi total');
  expect(orderTotal([{ quantity: 20, priceIdr: 2500 }, { quantity: 10, priceIdr: 2000 }])).toBe(70000);
  expect(orderTotal([{ quantity: 1, priceIdr: null }])).toBeNull();
  expect(orderTotal([{ quantity: 1, priceIdr: 2500 }, { quantity: 2 }])).toBeNull();
  expect(orderTotal([])).toBeNull();
  expect(orderMessageFrom({
    ...emptyDraft,
    products: [{ name: 'Pastel', quantity: 2, priceIdr: 2500 }],
  })).not.toContain('Estimasi total');
});

test('pickup omits old COD address and empty notes', () => {
  const message = orderMessage({ ...order, method: 'pickup', notes: '  ' });
  expect(message.endsWith('Cara terima: Ambil sendiri')).toBe(true);
  expect(message).not.toContain(order.address.trim());
  expect(message).not.toContain('Catatan');
});

test('encodes the edited preview as a single WhatsApp parameter, only for valid numbers', () => {
  const message = 'Tes & #1?\n+ cabai 🌶';
  const url = new URL(orderUrl('628123456789', message));
  expect(url.origin + url.pathname).toBe('https://wa.me/628123456789');
  expect([...url.searchParams]).toEqual([['text', message]]);
  expect(orderUrl(null, message)).toBeNull();
  expect(orderUrl('123', message)).toBeNull();
  expect(orderUrl('628123456789', ' ')).toBeNull();
});

const emptyDraft = {
  name: '',
  products: [],
  day: null,
  time: null,
  method: null,
  address: '',
  notes: '',
};

test('live preview shows selected product with quantity before form is complete', () => {
  expect(orderMessageFrom({
    ...emptyDraft,
    products: [{ name: 'Pastel', quantity: 1 }],
  })).toBe([
    'Halo Rina’s Bakery, saya mau pesan:',
    'Pesanan: Pastel 1',
  ].join('\n'));

  expect(orderMessageFrom({
    ...emptyDraft,
    products: [{ name: 'Pastel', quantity: 5 }, { name: 'Donat', quantity: 3 }],
  })).toBe([
    'Halo Rina’s Bakery, saya mau pesan:',
    'Pesanan: Pastel 5, Donat 3',
  ].join('\n'));
});

test('live preview updates filled fields only and ignores invalid values', () => {
  const partial = orderMessageFrom({
    ...emptyDraft,
    name: ' Sari ',
    products: [
      { name: 'Pastel', quantity: 5 },
      { name: 'Donat', quantity: Number.NaN },
      { name: 'Risol', quantity: 0 },
    ],
    day: new Date('2027-01-09T00:00:00+07:00'),
    time: '09:00',
    method: 'cod',
    address: ' Alamat uji ',
    notes: ' Sertakan cabai ',
  });
  expect(partial).toBe([
    'Halo Rina’s Bakery, saya mau pesan:',
    'Nama: Sari',
    'Pesanan: Pastel 5',
    'Dibutuhkan: Sabtu, 9 Januari 2027, pukul 09.00 WIB',
    'Cara terima: COD',
    'Alamat: Alamat uji',
    'Catatan: Sertakan cabai',
  ].join('\n'));

  const dateOnly = orderMessageFrom({
    ...emptyDraft,
    day: new Date('2027-01-09T00:00:00+07:00'),
  });
  expect(dateOnly).toContain('Dibutuhkan: Sabtu, 9 Januari 2027');

  const timeOnly = orderMessageFrom({ ...emptyDraft, time: '14:30' });
  expect(timeOnly).toContain('Dibutuhkan: pukul 14.30 WIB');

  const invalid = orderMessageFrom({
    ...emptyDraft,
    day: new Date('invalid'),
    time: '25:99',
    method: 'pickup',
    address: 'Alamat lama',
  });
  expect(invalid).toBe([
    'Halo Rina’s Bakery, saya mau pesan:',
    'Cara terima: Ambil sendiri',
  ].join('\n'));
  expect(invalid).not.toMatch(/NaN|Invalid Date|undefined|Alamat/);
});
