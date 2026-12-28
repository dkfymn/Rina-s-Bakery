import { expect, test } from 'bun:test';
import {
  MENU_ITEMS,
  formatMenuPrice,
  getAvailableMenuItems,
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

test('unavailable items stay excluded from order form choices', () => {
  const sample = MENU_ITEMS.map((item, index) => ({
    ...item,
    available: index === 3 ? false : item.available,
  }));
  const available = getAvailableMenuItems(sample);
  expect(available).toHaveLength(8);
  expect(available.some((item) => item.id === MENU_ITEMS[3].id)).toBe(false);
});
