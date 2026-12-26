import { expect, test } from 'bun:test';
import {
  formatDaySchedule,
  formatTodaySchedule,
  getDaySchedule,
  getWeekdayInJakarta,
  weekdays,
} from '../src/lib/opening-hours';

const emptyHours = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null };

test('weekday follows Asia/Jakarta time, not UTC', () => {
  // 2026-01-01 16:59 UTC = Kamis 23:59 WIB
  expect(getWeekdayInJakarta(new Date('2026-01-01T16:59:00Z'))).toBe('thu');
  // 2026-01-01 18:30 UTC = Jumat 01:30 WIB
  expect(getWeekdayInJakarta(new Date('2026-01-01T18:30:00Z'))).toBe('fri');
});

test('all seven weekdays are covered in order', () => {
  expect(weekdays).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
});

test('open, closed, and unknown days stay distinct', () => {
  const source = {
    openingHours: { ...emptyHours, mon: { open: '07:00', close: '15:00' } },
    closedDays: ['tue'],
  };

  expect(getDaySchedule(source, 'mon')).toEqual({ state: 'open', open: '07:00', close: '15:00' });
  expect(getDaySchedule(source, 'tue')).toEqual({ state: 'closed' });
  expect(getDaySchedule(source, 'wed')).toEqual({ state: 'unknown' });

  expect(formatDaySchedule(getDaySchedule(source, 'mon'))).toBe('07:00 - 15:00');
  expect(formatDaySchedule(getDaySchedule(source, 'tue'))).toBe('Tutup');
  expect(formatDaySchedule(getDaySchedule(source, 'wed'))).toBe('Menyusul');

  expect(formatTodaySchedule(getDaySchedule(source, 'mon'))).toBe('07:00 - 15:00 WIB');
  expect(formatTodaySchedule(getDaySchedule(source, 'tue'))).toBe('Tutup hari ini');
  expect(formatTodaySchedule(getDaySchedule(source, 'wed'))).toBe('Jam buka hari ini belum dikonfirmasi');
});

test('unconfigured store never implies closed', () => {
  const source = { openingHours: emptyHours, closedDays: [] };
  for (const day of weekdays) {
    expect(getDaySchedule(source, day)).toEqual({ state: 'unknown' });
  }
});
