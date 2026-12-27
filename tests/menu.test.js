import { expect, test } from 'bun:test';
import {
  MENU_ITEMS,
  buildMenuWhatsAppUrl,
  buildProductOrderText,
  formatMenuPrice,
  getAvailableMenuItems,
  isValidWhatsAppE164,
} from '../src/data/menu';

test('MENU_ITEMS contains 9 unique products without category field', () => {
  expect(MENU_ITEMS).toHaveLength(9);

  const ids = MENU_ITEMS.map((item) => item.id);
  expect(new Set(ids).size).toBe(9);

  for (const item of MENU_ITEMS) {
    expect(item.id.trim().length).toBeGreaterThan(0);
    expect('category' in item).toBe(false);
  }
});

test('formatMenuPrice handles missing, invalid, and confirmed prices', () => {
  expect(formatMenuPrice(null)).toBe('Harga menyusul');
  expect(formatMenuPrice(Number.NaN)).toBe('Harga menyusul');
  expect(formatMenuPrice(-100)).toBe('Harga menyusul');
  expect(formatMenuPrice(2500, 'per pcs')).toBe('Rp2.500 per pcs');
  expect(formatMenuPrice(2000, null)).toBe('Rp2.000');
  expect(formatMenuPrice(3000, '  per pcs  ')).toBe('Rp3.000 per pcs');
});

test('getAvailableMenuItems only keeps available items', () => {
  const sample = [
    { ...MENU_ITEMS[0], available: true },
    { ...MENU_ITEMS[1], available: false },
    { ...MENU_ITEMS[2], available: true },
  ];

  const available = getAvailableMenuItems(sample);
  expect(available.map((item) => item.id)).toEqual([
    MENU_ITEMS[0].id,
    MENU_ITEMS[2].id,
  ]);
});

test('buildProductOrderText matches PRD AC4.5 format', () => {
  expect(buildProductOrderText('Pastel')).toBe(
    'Halo, saya mau pesan Pastel. Jumlahnya: ',
  );
});

test('isValidWhatsAppE164 and buildMenuWhatsAppUrl validate number and availability', () => {
  expect(isValidWhatsAppE164(null)).toBe(false);
  expect(isValidWhatsAppE164('')).toBe(false);
  expect(isValidWhatsAppE164('+628123456789')).toBe(false);
  expect(isValidWhatsAppE164('08123456789')).toBe(false);
  expect(isValidWhatsAppE164('123')).toBe(false);
  expect(isValidWhatsAppE164('6281331770225')).toBe(true);

  expect(
    buildMenuWhatsAppUrl({ name: 'Pastel', available: false }, '6281331770225'),
  ).toBeNull();
  expect(
    buildMenuWhatsAppUrl({ name: 'Pastel', available: true }, '08123456789'),
  ).toBeNull();
  expect(
    buildMenuWhatsAppUrl({ name: 'Pastel', available: true }, '6281331770225'),
  ).toBe(
    'https://wa.me/6281331770225?text=Halo%2C%20saya%20mau%20pesan%20Pastel.%20Jumlahnya%3A%20',
  );
});
