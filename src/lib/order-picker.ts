import type { Weekday } from '../data/store';
import { TIME_PATTERN, todayInJakarta } from './order-message';

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const WEEKDAY_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

const weekdayKeys: readonly Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00+07:00`);
  return Number.isFinite(date.getTime()) && todayInJakarta(date) === value;
}

export function weekdayKeyForIso(value: string): Weekday {
  const [year, month, day] = value.split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return 'sun';
  }
  return weekdayKeys[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? 'sun';
}

export function monthDays(year: number, monthIndex: number) {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const blanks = (first.getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const days = Array.from({ length: total }, (_, index) => {
    const day = index + 1;
    const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { iso, day };
  });
  return { blanks, days };
}

const dateLabelFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function formatDateLabel(value: string): string {
  if (!isValidIsoDate(value)) return 'Pilih tanggal';
  return dateLabelFormatter.format(new Date(`${value}T12:00:00+07:00`));
}

export function formatTimeLabel(value: string): string {
  return TIME_PATTERN.test(value) ? `${value.replace(':', '.')} WIB` : 'Pilih jam';
}

export function normalizeTimeInput(value: string): string | null {
  const raw = value.trim().replace('.', ':');
  let hours: number;
  let minutes: number;
  const withSeparator = /^(\d{1,2}):(\d{2})$/.exec(raw);
  if (withSeparator) {
    hours = Number(withSeparator[1]);
    minutes = Number(withSeparator[2]);
  } else {
    const compact = /^(\d{2})(\d{2})$/.exec(raw);
    if (!compact) return null;
    hours = Number(compact[1]);
    minutes = Number(compact[2]);
  }
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export type TimeSlot = { value: string; label: string; disabled: boolean };

const toMinutes = (value: string): number | null => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

const toHHMM = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function getTimeSlots(
  date: string,
  minTime: string,
  maxTime: string,
  now = new Date(),
): TimeSlot[] {
  if (!isValidIsoDate(date)) return [];
  const start = toMinutes(minTime) ?? 0;
  const rawEnd = toMinutes(maxTime);
  const end = rawEnd !== null && rawEnd >= start ? rawEnd : 23 * 60 + 30;
  const values: string[] = [];
  for (let minutes = start; minutes <= end; minutes += 30) {
    values.push(toHHMM(minutes));
  }
  if (rawEnd !== null && rawEnd >= start && !values.includes(toHHMM(rawEnd))) {
    values.push(toHHMM(rawEnd));
  }
  const today = todayInJakarta(now);
  return values.map((value) => ({
    value,
    label: value.replace(':', '.'),
    disabled: date < today || new Date(`${date}T${value}:00+07:00`) < now,
  }));
}
