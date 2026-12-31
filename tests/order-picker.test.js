import { expect, test } from 'bun:test';
import {
  formatDateLabel,
  formatTimeLabel,
  getTimeSlots,
  isValidIsoDate,
  monthDays,
  normalizeTimeInput,
  weekdayKeyForIso,
} from '../src/lib/order-picker';
import { todayInJakarta } from '../src/lib/order-message';

test('month grid starts on Monday and validates ISO dates', () => {
  const { blanks, days } = monthDays(2027, 0);
  expect(blanks).toBe(4);
  expect(days).toHaveLength(31);
  expect(days[0]).toEqual({ iso: '2027-01-01', day: 1 });
  expect(weekdayKeyForIso('2027-01-01')).toBe('fri');
  expect(isValidIsoDate('2027-01-01')).toBe(true);
  expect(isValidIsoDate('2027-02-30')).toBe(false);
  expect(isValidIsoDate('')).toBe(false);
});

test('date and time labels are human-readable', () => {
  expect(formatDateLabel('2027-01-06')).toContain('6 Januari 2027');
  expect(formatDateLabel('')).toBe('Pilih tanggal');
  expect(formatTimeLabel('09:05')).toBe('09.05 WIB');
  expect(formatTimeLabel('')).toBe('Pilih jam');
});

test('custom time input accepts flexible hour/minute formats', () => {
  expect(normalizeTimeInput('9:05')).toBe('09:05');
  expect(normalizeTimeInput('09.30')).toBe('09:30');
  expect(normalizeTimeInput(' 8:00 ')).toBe('08:00');
  expect(normalizeTimeInput('0930')).toBe('09:30');
  expect(normalizeTimeInput('24:00')).toBeNull();
  expect(normalizeTimeInput('09:60')).toBeNull();
  expect(normalizeTimeInput('09:5')).toBeNull();
  expect(normalizeTimeInput('abc')).toBeNull();
  expect(normalizeTimeInput('')).toBeNull();
});

test('time slots follow opening hours and disable past times today', () => {
  const now = new Date('2027-01-06T02:00:00Z');
  const today = todayInJakarta(now);
  const slots = getTimeSlots(today, '08:00', '16:00', now);
  expect(slots).toHaveLength(17);
  expect(slots[0]).toMatchObject({ value: '08:00', disabled: true });
  expect(slots.find((slot) => slot.value === '09:00')).toMatchObject({ disabled: false });
  expect(slots.at(-1)).toMatchObject({ value: '16:00', disabled: false });

  const otherDay = getTimeSlots('2027-01-07', '08:00', '16:00', now);
  expect(otherDay[0]).toMatchObject({ value: '08:00', disabled: false });

  const unknownHours = getTimeSlots('2027-01-07', '', '', now);
  expect(unknownHours).toHaveLength(48);
  expect(getTimeSlots('', '08:00', '16:00', now)).toEqual([]);
});
