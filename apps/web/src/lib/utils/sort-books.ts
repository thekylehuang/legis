import type { BookWithData } from '@legis/common';
import type { LibrarySort } from '#lib/state/library-prefs.svelte';

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

export function sortBooks(books: BookWithData[], { key, direction }: LibrarySort): BookWithData[] {
  const sign = direction === 'asc' ? 1 : -1;
  return books.toSorted((a, b) => {
    const [x, y] = [a[key], b[key]] as (string | number | null | undefined)[];
    if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
    if (typeof x === 'string') return sign * collator.compare(x, String(y));
    return sign * (x - Number(y));
  });
}

/** Every word must appear somewhere in the title, author or series. */
export function matchBooks(books: BookWithData[], query: string): BookWithData[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return books;
  return books.filter((book) => {
    const text = `${book.title} ${book.authors} ${book.series}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
