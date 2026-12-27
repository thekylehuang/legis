import type { Annotation, BookWithData, PageStat } from '@legis/common';
import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfToday,
  startOfWeek,
} from 'date-fns';
import { pageSpan, pagesRead } from '#lib/utils/book-progress';
import { WEEK } from '#lib/utils/dates';
import { level, levelCuts } from '#lib/utils/heat';

/** A pause longer than this starts a new session. */
const SESSION_GAP_MS = 20 * 60 * 1000;

export type DayBook = {
  book: BookWithData;
  seconds: number;
  pages: number;
  /** Pages covered that day, and how far into the book the day ended. */
  span: ReturnType<typeof pageSpan>;
};

export type Session = { start: number; end: number; seconds: number };

export type DayRecord = {
  key: number;
  seconds: number;
  pages: number;
  shade: number;
  books: DayBook[];
  sessions: Session[];
  annotations: { mark: Annotation; time: number }[];
};

export type PeriodBook = { book: BookWithData; seconds: number; pages: number; days: number };

export type Period = {
  seconds: number;
  pages: number;
  days: number;
  streak: number;
  books: PeriodBook[];
};

export type Days = Map<number, DayRecord>;

const sumSeconds = (stats: PageStat[]) => stats.reduce((sum, stat) => sum + stat.duration, 0);

function sessionsOf(stats: PageStat[]): Session[] {
  const sessions: Session[] = [];
  for (const stat of stats.toSorted((a, b) => a.start_time - b.start_time)) {
    const end = stat.start_time + stat.duration * 1000;
    const current = sessions.at(-1);
    if (current && stat.start_time - current.end <= SESSION_GAP_MS) {
      current.end = Math.max(current.end, end);
      current.seconds += stat.duration;
    } else {
      sessions.push({ start: stat.start_time, end, seconds: stat.duration });
    }
  }
  return sessions;
}

/**
 * Everything known about each day something was read or marked, keyed by local midnight. For a filtered
 * view, `scale` is the full set of days, so a green square means the same with the filter on.
 */
export function buildDays(books: BookWithData[], scale?: Days): Days {
  const byDay = new Map<number, Map<BookWithData, PageStat[]>>();
  const marks = new Map<number, DayRecord['annotations']>();

  for (const book of books) {
    for (const stat of book.stats) {
      const key = startOfDay(stat.start_time).getTime();
      const day = byDay.get(key) ?? new Map<BookWithData, PageStat[]>();
      byDay.set(key, day);
      const stats = day.get(book);
      if (stats) stats.push(stat);
      else day.set(book, [stat]);
    }
    for (const mark of book.annotations) {
      if (mark.deleted || mark.deleted_at) continue;
      // KOReader stores local time as "2026-12-03 14:19:57".
      const time = new Date(mark.datetime.replace(' ', 'T')).getTime();
      if (Number.isNaN(time)) continue;
      const key = startOfDay(time).getTime();
      marks.set(key, [...(marks.get(key) ?? []), { mark, time }]);
    }
  }

  const days: Days = new Map();
  for (const key of new Set([...byDay.keys(), ...marks.keys()])) {
    const entries = [...(byDay.get(key) ?? [])]
      .map(([book, stats]) => ({
        book,
        seconds: sumSeconds(stats),
        pages: Math.max(1, Math.round(pagesRead(book, stats))),
        span: pageSpan(book, stats),
      }))
      .sort((a, b) => b.seconds - a.seconds);
    days.set(key, {
      key,
      seconds: entries.reduce((sum, entry) => sum + entry.seconds, 0),
      pages: entries.reduce((sum, entry) => sum + entry.pages, 0),
      shade: 0,
      books: entries,
      sessions: sessionsOf([...(byDay.get(key)?.values() ?? [])].flat()),
      annotations: (marks.get(key) ?? []).sort((a, b) => a.time - b.time),
    });
  }

  const cuts = levelCuts([...(scale ?? days).values()].map((day) => day.seconds));
  for (const day of days.values()) day.shade = level(day.seconds, cuts);
  return days;
}

/** Midnights of the days with reading in them, earliest first. */
export const readingDays = (days: Days) =>
  [...days.values()]
    .filter((day) => day.seconds > 0)
    .map((day) => day.key)
    .sort((a, b) => a - b);

function longestStreak(keys: number[]): number {
  let longest = 0;
  let current = 0;
  let expected = 0;
  for (const key of keys) {
    current = key === expected ? current + 1 : 1;
    longest = Math.max(longest, current);
    expected = addDays(key, 1).getTime();
  }
  return longest;
}

function summarize(days: Days, start: Date, end: Date): Period {
  const books = new Map<number, PeriodBook>();
  const inside = readingDays(days).filter((key) => key >= +start && key <= +end);
  let seconds = 0;
  let pages = 0;
  for (const key of inside) {
    const day = days.get(key)!;
    seconds += day.seconds;
    pages += day.pages;
    for (const entry of day.books) {
      const total = books.get(entry.book.id) ?? { book: entry.book, seconds: 0, pages: 0, days: 0 };
      total.seconds += entry.seconds;
      total.pages += entry.pages;
      total.days += 1;
      books.set(entry.book.id, total);
    }
  }
  return {
    seconds,
    pages,
    days: inside.length,
    streak: longestStreak(inside),
    books: [...books.values()].sort((a, b) => b.seconds - a.seconds),
  };
}

export const summarizeMonth = (days: Days, year: number, month: number) =>
  summarize(days, new Date(year, month, 1), endOfMonth(new Date(year, month, 1)));

export const summarizeYear = (days: Days, year: number) =>
  summarize(days, new Date(year, 0, 1), new Date(year, 11, 31));

/** Always 42 days, so the grid keeps its height from month to month. */
export function monthGrid(year: number, month: number): Date[] {
  const start = startOfWeek(new Date(year, month, 1), WEEK);
  return eachDayOfInterval({ start, end: addDays(start, 41) });
}

/** Where to land in a month: today if there was reading today, else its last reading day. */
export function defaultDay(days: Days, year: number, month: number): Date {
  const first = startOfMonth(new Date(year, month, 1));
  const today = startOfToday();
  const last = readingDays(days)
    .filter((key) => isSameMonth(key, first))
    .at(-1);
  if (last) return new Date(last);
  return isSameMonth(today, first) ? today : first;
}

export function adjacentReadingDays(keys: number[], from: number) {
  return { prev: keys.findLast((key) => key < from), next: keys.find((key) => key > from) };
}
