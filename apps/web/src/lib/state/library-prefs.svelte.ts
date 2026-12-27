import type { BookWithData } from '@legis/common';

export type LibraryView = 'table' | 'cards';
export type LibrarySort = { key: keyof BookWithData; direction: 'asc' | 'desc' };

export const SORT_OPTIONS: { label: string; value: keyof BookWithData }[] = [
  { label: 'Last opened', value: 'last_open' },
  { label: 'Title', value: 'title' },
  { label: 'Author', value: 'authors' },
  { label: 'Read time', value: 'total_read_time' },
  { label: 'Added', value: 'id' },
];

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private windows may refuse storage; the choice then lasts for this visit.
  }
}

class LibraryPrefs {
  #view = $state(read<LibraryView>('legis-books-view', 'table'));
  #showHidden = $state(read('legis-hidden-books', false));
  #sort = $state.raw(
    read<LibrarySort>('legis-books-sort', { key: 'last_open', direction: 'desc' })
  );

  get view() {
    return this.#view;
  }
  set view(view: LibraryView) {
    this.#view = view;
    write('legis-books-view', view);
  }

  get showHidden() {
    return this.#showHidden;
  }
  set showHidden(showHidden: boolean) {
    this.#showHidden = showHidden;
    write('legis-hidden-books', showHidden);
  }

  get sort() {
    return this.#sort;
  }
  set sort(sort: LibrarySort) {
    this.#sort = sort;
    write('legis-books-sort', sort);
  }

  /** Text reads best A to Z; numbers and dates, largest and latest first. */
  sortBy(key: LibrarySort['key']) {
    const direction = key === 'title' || key === 'authors' ? 'asc' : 'desc';
    this.sort = { key, direction };
  }

  flipSort = () => {
    this.sort = { ...this.#sort, direction: this.#sort.direction === 'asc' ? 'desc' : 'asc' };
  };
}

export const libraryPrefs = new LibraryPrefs();
