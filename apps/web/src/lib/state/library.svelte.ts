import type { BookWithData } from '@legis/common';
import {
  deleteBook,
  getBooks,
  setBookFinished,
  setBookHidden,
  setReferencePages,
} from '#lib/api/books';
import { API_URL } from '#lib/api/client';
import { notifications } from './notifications.svelte';

type Id = BookWithData['id'];

const COVERS_KEY = 'legis-cover-versions';
const STALE_AFTER = 15_000;

function readCoverVersions(): Record<Id, number> {
  try {
    return JSON.parse(localStorage.getItem(COVERS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

/**
 * The whole library, held in memory. Pages read from here, so moving between them never waits
 * on the network. Edits land here first and go to the server after; if the server refuses, the
 * edit is taken back and a notice says so.
 */
class Library {
  all = $state.raw<BookWithData[]>([]);
  status = $state<'loading' | 'ready' | 'error'>('loading');
  query = $state('');

  /** Books that count: everything except hidden ones. */
  books = $derived(this.all.filter((book) => !book.soft_deleted));
  events = $derived(this.books.flatMap((book) => book.stats));

  #coverVersions = $state<Record<Id, number>>(readCoverVersions());
  #coverPreviews = $state<Record<Id, string>>({});

  #loadedAt = 0;
  #loading: Promise<void> | null = null;
  #edits = 0;
  #pending = 0;
  #latestEdit = new Map<Id, number>();
  #queues = new Map<Id, Promise<unknown>>();

  get(id: Id) {
    return this.all.find((book) => book.id === id);
  }

  refresh = () => (this.#loading ??= this.#load().finally(() => (this.#loading = null)));

  refreshIfStale = () => {
    if (Date.now() - this.#loadedAt > STALE_AFTER) void this.refresh();
  };

  async #load() {
    const editsBefore = this.#edits;
    const settled = this.#pending === 0;
    try {
      const books = await getBooks();
      // A response that raced an edit may predate it, so it must not overwrite it.
      if (!settled || editsBefore !== this.#edits) return;
      this.all = books;
      this.status = 'ready';
      this.#loadedAt = Date.now();
    } catch {
      if (this.status !== 'ready') this.status = 'error';
    }
  }

  setFinished(id: Id, finished: boolean) {
    return this.#edit(id, { finished }, () => setBookFinished(id, finished), 'Couldn’t update');
  }

  setReferencePages(id: Id, pages: number) {
    const patch = { reference_pages: pages || null };
    return this.#edit(id, patch, () => setReferencePages(id, pages), 'Couldn’t save pages for');
  }

  setHidden(id: Id, hidden: boolean) {
    const verb = hidden ? 'hide' : 'show';
    const patch = { soft_deleted: hidden };
    return this.#edit(id, patch, () => setBookHidden(id, hidden), `Couldn’t ${verb}`);
  }

  async delete(id: Id) {
    const book = this.get(id);
    if (!book) return;
    this.all = this.all.filter((other) => other.id !== id);
    await this.#send(
      id,
      () => deleteBook(id),
      () => {
        this.all = [...this.all, book];
        notifications.error('Couldn’t delete', book.title);
      }
    );
  }

  coverUrl(id: Id) {
    return (
      this.#coverPreviews[id] ?? `${API_URL}/books/${id}/cover?v=${this.#coverVersions[id] ?? 0}`
    );
  }

  /** Shows `preview` at once, everywhere the cover appears, while `request` runs. */
  async setCover(id: Id, preview: string, request: () => Promise<unknown>) {
    this.#coverPreviews[id] = preview;
    try {
      await request();
      this.#coverVersions[id] = Date.now();
      localStorage.setItem(COVERS_KEY, JSON.stringify(this.#coverVersions));
    } catch {
      notifications.error('Couldn’t change the cover of', this.get(id)?.title ?? 'this book');
    } finally {
      delete this.#coverPreviews[id];
      if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    }
  }

  async #edit(
    id: Id,
    patch: Partial<BookWithData>,
    request: () => Promise<unknown>,
    failure: string
  ) {
    const book = this.get(id);
    if (!book) return;
    const undo = Object.fromEntries(
      Object.keys(patch).map((key) => [key, book[key as keyof BookWithData]])
    );
    this.#patch(id, patch);
    const edit = this.#edits + 1;
    this.#latestEdit.set(id, edit);
    await this.#send(id, request, () => {
      if (this.#latestEdit.get(id) === edit) this.#patch(id, undo);
      notifications.error(failure, book.title);
    });
  }

  #patch(id: Id, patch: Partial<BookWithData>) {
    this.all = this.all.map((book) => (book.id === id ? { ...book, ...patch } : book));
  }

  /** Requests for one book go out in order, so the last click is what the server keeps. */
  async #send(id: Id, request: () => Promise<unknown>, onfail: () => void) {
    this.#edits += 1;
    this.#pending += 1;
    const run = (this.#queues.get(id) ?? Promise.resolve()).then(request);
    this.#queues.set(
      id,
      run.catch(() => {})
    );
    try {
      await run;
    } catch {
      onfail();
    } finally {
      this.#pending -= 1;
    }
  }
}

export const library = new Library();
