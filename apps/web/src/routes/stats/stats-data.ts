import type { Book, PageStat } from '@legis/common';
import { format, startOfDay } from 'date-fns';
import { pagesRead } from '#lib/utils/book-progress';
import { WEEKDAYS } from '#lib/utils/dates';

export type Bar = { label: string; seconds: number; title?: string };

export function summarize(events: PageStat[], books: Book[]) {
  const byMd5 = new Map(books.map((book) => [book.md5, book]));
  const perDay = new Map<number, { seconds: number; pages: number }>();
  const weekdays = WEEKDAYS.map(() => 0);
  let seconds = 0;
  let pages = 0;

  for (const event of events) {
    const read = pagesRead(byMd5.get(event.book_md5), [event]);
    const key = startOfDay(event.start_time).getTime();
    const day = perDay.get(key) ?? { seconds: 0, pages: 0 };
    day.seconds += event.duration;
    day.pages += read;
    perDay.set(key, day);
    weekdays[(new Date(event.start_time).getDay() + 6) % 7] += event.duration;
    seconds += event.duration;
    pages += read;
  }

  const days = [...perDay.values()];
  return {
    perDay,
    seconds,
    pages: Math.round(pages),
    longestDay: Math.max(0, ...days.map((day) => day.seconds)),
    mostPages: Math.round(Math.max(0, ...days.map((day) => day.pages))),
    weekdays: weekdays.map((value, index): Bar => ({ label: WEEKDAYS[index], seconds: value })),
    months: monthBars(perDay),
  };
}

/** One bar per month from the first to the last, quiet months included so gaps stay visible. */
function monthBars(perDay: Map<number, { seconds: number }>): Bar[] {
  const totals = new Map<string, number>();
  for (const [key, day] of perDay) {
    const month = format(key, 'yyyy-MM');
    totals.set(month, (totals.get(month) ?? 0) + day.seconds);
  }
  const keys = [...perDay.keys()];
  if (keys.length === 0) return [];
  const last = new Date(Math.max(...keys));
  const first = new Date(Math.min(...keys));
  const bars: Bar[] = [];
  for (
    let month = new Date(first.getFullYear(), first.getMonth(), 1);
    month <= last;
    month = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  ) {
    bars.push({
      label: format(month, bars.length === 0 || month.getMonth() === 0 ? 'MMM ’yy' : 'MMM'),
      title: format(month, 'MMMM yyyy'),
      seconds: totals.get(format(month, 'yyyy-MM')) ?? 0,
    });
  }
  return bars;
}
