import type { Book, BookWithData, PageStat } from '@legis/common';
import { startOfDay } from 'date-fns';

/** KOReader writes "N/A" where a book has no author or series. */
export const known = (value: string | null | undefined) =>
  value && value !== 'N/A' ? value : null;

export const authorOf = (book: Book) =>
  known(book.authors)?.replaceAll('\n', ', ') ?? 'Unknown author';

export const totalPagesOf = (book: BookWithData) =>
  book.reference_pages || Math.max(0, ...book.device_data.map((device) => device.pages || 0));

/**
 * KOReader numbers pages by screen, so changing the font size renumbers the book. This puts a page
 * recorded under any past layout on the book's present scale.
 */
const onScale = (stat: PageStat, total: number, page = stat.page) =>
  stat.total_pages && total ? (page * total) / stat.total_pages : page;

const percentOf = (page: number, total: number) =>
  total > 0 ? Math.min(100, Math.round((page / total) * 100)) : 0;

export function getBookProgress(book: BookWithData) {
  const totalPages = totalPagesOf(book);
  const latest = book.stats.reduce((max, stat) => Math.max(max, stat.start_time), 0);
  const day = startOfDay(latest).getTime();
  const currentPage = Math.round(
    book.stats.reduce(
      (max, stat) => (stat.start_time >= day ? Math.max(max, onScale(stat, totalPages)) : max),
      0
    )
  );
  return { currentPage, totalPages, percent: percentOf(currentPage, totalPages) };
}

/** Pages turned, which counts a page again if it was read again. */
export const pagesRead = (book: Book | undefined, stats: PageStat[]) =>
  stats.reduce(
    (sum, stat) =>
      sum +
      (book?.reference_pages && stat.total_pages ? book.reference_pages / stat.total_pages : 1),
    0
  );

/** Seconds to the end, at the speed the book has gone so far. */
export function timeLeft(book: BookWithData): number {
  const { currentPage, totalPages } = getBookProgress(book);
  if (book.finished || !totalPages) return 0;
  let seconds = 0;
  let booksWorth = 0;
  for (const stat of book.stats) {
    seconds += stat.duration;
    booksWorth += stat.total_pages ? 1 / stat.total_pages : 0;
  }
  return booksWorth ? (seconds / booksWorth) * Math.max(0, 1 - currentPage / totalPages) : 0;
}

/** First and last page touched in `stats`, and how far through the book that reached. */
export function pageSpan(book: BookWithData, stats: PageStat[]) {
  const total = totalPagesOf(book);
  let first = Infinity;
  let last = 0;
  for (const stat of stats) {
    first = Math.min(first, onScale(stat, total, stat.page - 1) + 1);
    last = Math.max(last, onScale(stat, total));
  }
  return {
    first: Math.max(1, Math.round(first)),
    last: Math.max(1, Math.round(last)),
    percent: percentOf(last, total),
  };
}
