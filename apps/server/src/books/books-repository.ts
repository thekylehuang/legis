import {
  Annotation,
  BookGenre,
  BookWithData,
  Book,
  BookDevice,
  Genre,
  PageStat,
} from '@legis/common';
import { Knex } from 'knex';
import { sum } from 'ramda';
import { GenreRepository } from '../genres/genre-repository';
import { db } from '../knex';
import { BooksService } from './books-service';

export class BooksRepository {
  static async getAll(): Promise<Book[]> {
    return db<Book>('book').select('*').where({ soft_deleted: false });
  }

  static async getById(id: number): Promise<Book | undefined> {
    return db<Book>('book').where({ id }).first();
  }

  static async insert(book: Partial<Book>): Promise<number[]> {
    return db<Book>('book').insert(book);
  }

  static async update(id: number, book: Partial<Book>): Promise<number> {
    return db<Book>('book').where({ id }).update(book);
  }

  static async softDelete(id: number, soft_deleted = true): Promise<number> {
    return db<Book>('book').where({ id }).update({ soft_deleted });
  }

  static async setFinished(id: number, finished: boolean): Promise<number> {
    return db<Book>('book').where({ id }).update({ finished });
  }

  static async syncFinished(md5: Book['md5'], finished: boolean, trx: Knex = db) {
    const book = await trx<Book>('book').where({ md5 }).first();
    if (!book) return;

    const previous = book.koreader_finished == null ? null : Boolean(book.koreader_finished);
    if (previous === finished) return;

    const changes: Partial<Book> = { koreader_finished: finished };
    if (finished || previous !== null) changes.finished = finished;

    await trx<Book>('book').where({ md5 }).update(changes);
  }

  static async delete(book: Book) {
    await db.transaction(async (trx) => {
      await trx<BookDevice>('book_device').where({ book_md5: book.md5 }).delete();

      await trx<BookGenre>('book_genre').where({ book_md5: book.md5 }).delete();

      await trx<Book>('book').where({ id: book.id }).delete();
    });
  }

  static async searchByTitle(title: string): Promise<Book[]> {
    return db<Book>('book').where('title', 'like', `%${title}%`);
  }

  static async getBookDevices(md5: Book['md5']): Promise<BookDevice[]> {
    return db<BookDevice>('book_device').where({ book_md5: md5 });
  }

  static async getAllWithData(returnDeleted: boolean = false): Promise<BookWithData[]> {
    const books = await db('book')
      .select(
        'book.*',
        db.raw(`(
          SELECT json_group_array(
            json_object('id', genre.id, 'name', genre.name)
          )
          FROM book_genre
          JOIN genre ON genre.id = book_genre.genre_id
          WHERE book_genre.book_md5 = book.md5
        ) as genres`),
        db.raw(`(
          SELECT json_group_array(
            json_object(
              'id', bd.id,
              'device_id', bd.device_id,
              'last_open', bd.last_open,
              'notes', bd.notes,
              'highlights', bd.highlights,
              'pages', bd.pages,
              'total_read_time', bd.total_read_time,
              'total_read_pages', bd.total_read_pages
            )
          )
          FROM book_device bd
          WHERE bd.book_md5 = book.md5
        ) as book_devices`)
      )
      .where(returnDeleted ? {} : { 'book.soft_deleted': false });

    if (books.length === 0) {
      return [];
    }

    const bookMd5s = books.map((book) => book.md5);

    const [rawStats, rawAnnotations] = await Promise.all([
      db<PageStat>('page_stat').whereIn('book_md5', bookMd5s),
      db<Annotation>('annotation').whereIn('book_md5', bookMd5s).orderBy('datetime', 'desc'),
    ]);

    const statsByBook = new Map<string, PageStat[]>();
    for (const stat of rawStats) {
      const normalizedStat = { ...stat, start_time: stat.start_time * 1000 };
      const list = statsByBook.get(stat.book_md5);
      if (list) {
        list.push(normalizedStat);
      } else {
        statsByBook.set(stat.book_md5, [normalizedStat]);
      }
    }

    const annotationsByBook = new Map<string, Annotation[]>();
    const countsByBook = new Map<
      string,
      { highlight: number; note: number; bookmark: number; deleted: number }
    >();

    for (const a of rawAnnotations) {
      const deleted = Boolean(a.deleted_at);
      const parsed: Annotation = {
        ...a,
        pos0: a.pos0 ? JSON.parse(a.pos0 as string) : undefined,
        pos1: a.pos1 ? JSON.parse(a.pos1 as string) : undefined,
        deleted,
      };

      const list = annotationsByBook.get(a.book_md5);
      if (list) {
        list.push(parsed);
      } else {
        annotationsByBook.set(a.book_md5, [parsed]);
      }

      let counts = countsByBook.get(a.book_md5);
      if (!counts) {
        counts = { highlight: 0, note: 0, bookmark: 0, deleted: 0 };
        countsByBook.set(a.book_md5, counts);
      }

      if (deleted) {
        counts.deleted += 1;
      } else {
        counts[a.annotation_type] += 1;
      }
    }

    return books.map((book): BookWithData => {
      const stats = statsByBook.get(book.md5) ?? [];
      const annotations = annotationsByBook.get(book.md5) ?? [];
      const counts = countsByBook.get(book.md5) ?? {
        highlight: 0,
        note: 0,
        bookmark: 0,
        deleted: 0,
      };

      const genres = JSON.parse(book.genres) as Genre[];
      const bookDevices = JSON.parse(book.book_devices) as BookDevice[];

      const totalPages = BooksService.getTotalPages(book, bookDevices);
      const lastOpen = BooksService.getLastOpen(bookDevices);
      const totalReadTime = BooksService.getTotalReadTime(bookDevices);
      const totalReadPages = BooksService.getTotalReadPages(book, stats);
      const uniqueReadPages = BooksService.getUniqueReadPages(book, stats);
      const started_reading = BooksService.getStartedReading(stats);
      const read_per_day = BooksService.getReadPerDay(stats);

      const { genres: _raw_genres, book_devices: _book_devices, ...book_props } = book;

      return {
        ...book_props,
        genres: genres,
        device_data: bookDevices,
        total_pages: totalPages,
        total_read_pages: totalReadPages,
        unique_read_pages: uniqueReadPages,
        total_read_time: totalReadTime,
        last_open: lastOpen,
        highlights: sum(bookDevices.map((device) => device.highlights)),
        notes: sum(bookDevices.map((device) => device.notes)),
        read_per_day,
        started_reading,
        annotations,
        highlights_count: counts.highlight,
        notes_count: counts.note,
        bookmarks_count: counts.bookmark,
        deleted_count: counts.deleted,
        stats,
      };
    });
  }

  static async addGenre(md5: Book['md5'], genreName: string) {
    const genre = await GenreRepository.findOrCreate({ name: genreName });
    return db<BookGenre>('book_genre').insert({ book_md5: md5, genre_id: genre.id });
  }

  static async setReferencePages(id: number, referencePages: number | null) {
    return db<Book>('book').where({ id }).update({ reference_pages: referencePages });
  }
}
