import type { StoreInfo, Weekday } from '../data/store';

export const weekdays: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const weekdayLabels: Record<Weekday, string> = {
  mon: 'Senin',
  tue: 'Selasa',
  wed: 'Rabu',
  thu: 'Kamis',
  fri: 'Jumat',
  sat: 'Sabtu',
  sun: 'Minggu',
};

const intlWeekday: Record<string, Weekday> = {
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
  Sun: 'sun',
};

export function getWeekdayInJakarta(date: Date = new Date()): Weekday {
  const short = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short' }).format(date);
  const day = intlWeekday[short];
  if (!day) throw new Error(`Unknown weekday from Intl: ${short}`);
  return day;
}

export type DaySchedule =
  | { state: 'open'; open: string; close: string }
  | { state: 'closed' }
  | { state: 'unknown' };

export type ScheduleSource = Pick<StoreInfo, 'openingHours' | 'closedDays'>;

export function getDaySchedule(store: ScheduleSource, day: Weekday): DaySchedule {
  const hours = store.openingHours[day];
  if (hours) return { state: 'open', open: hours.open, close: hours.close };
  if (store.closedDays.includes(day)) return { state: 'closed' };
  return { state: 'unknown' };
}

export function formatDaySchedule(schedule: DaySchedule): string {
  if (schedule.state === 'open') return `${schedule.open} - ${schedule.close}`;
  if (schedule.state === 'closed') return 'Tutup';
  return 'Menyusul';
}

export function formatTodaySchedule(schedule: DaySchedule): string {
  if (schedule.state === 'open') return `${schedule.open} - ${schedule.close} WIB`;
  if (schedule.state === 'closed') return 'Tutup hari ini';
  return 'Jam buka hari ini belum dikonfirmasi';
}
