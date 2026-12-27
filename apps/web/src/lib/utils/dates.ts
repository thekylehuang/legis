import { differenceInCalendarDays, format, isThisYear } from 'date-fns';

export const WEEK = { weekStartsOn: 1 } as const;
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** The one way Legis writes an amount of reading: `<1m`, `12m`, `65h 7m`. */
export function duration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0m';
  if (seconds < 60) return '<1m';
  const total = Math.round(seconds / 60);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (!hours) return `${minutes}m`;
  return minutes ? `${hours.toLocaleString()}h ${minutes}m` : `${hours.toLocaleString()}h`;
}

/** The same, for places too narrow for minutes on top of hours: `9h 12m`, but `15h`. */
export const shortDuration = (seconds: number) =>
  seconds >= 36_000 ? `${Math.round(seconds / 3600).toLocaleString()}h` : duration(seconds);

/** Seconds spent per page: `57s`, `1m 2s`. */
export function pace(seconds: number, pages: number): string {
  if (seconds <= 0 || pages <= 0) return '–';
  const each = Math.round(seconds / pages);
  if (each < 60) return `${each}s`;
  return each % 60 ? `${Math.floor(each / 60)}m ${each % 60}s` : `${each / 60}m`;
}

/** `Today`, `Yesterday`, `25 Dec`, `25 Dec 2024`. */
export function shortDate(time: number): string {
  if (!time) return 'Never';
  const ago = differenceInCalendarDays(new Date(), time);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  return format(time, isThisYear(time) ? 'd MMM' : 'd MMM yyyy');
}

export function clockRange(start: number, end: number): string {
  const [from, to] = [format(start, 'HH:mm'), format(end, 'HH:mm')];
  return from === to ? from : `${from}–${to}`;
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString()} ${count === 1 ? one : many}`;
