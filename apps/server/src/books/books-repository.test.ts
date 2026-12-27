import { Book, BookGenre, BookWithData, Device } from '@legis/common';
import { range } from 'ramda';
import { createAnnotation } from '../db/factories/annotation-factory';
import { createBookDevice } from '../db/factories/book-device-factory';
import { createBook, fakeBook } from '../db/factories/book-factory';
import { createDevice } from '../db/factories/device-factory';
import { createGenre } from '../db/factories/genre-factory';
import { createPageStat } from '../db/factories/page-stat-factory';
import { db } from '../knex';
import { BooksRepository } from './books-repository';

describe(BooksRepository, () => {
  describe('getAll', () => {
    it('returns an empty array when no books exist', async () => {
      const books = await BooksRepository.getAll();
      expect(books).toHaveLength(0);
    });

    it('returns all books', async () => {
      await createBook(db, { title: 'Test Book' });
      await createBook(db, { title: 'Test Book 2' });

      const books = await BooksRepository.getAll();

      expect(books).toHaveLength(2);
      expect(books[0].title).toBe('Test Book');
      expect(books[1].title).toBe('Test Book 2');
    });

    it('does not return soft deleted books', async () => {
      await createBook(db, { title: 'Test Book' });
      await createBook(db, { title: 'Test Book 2', soft_deleted: true });

      const books = await BooksRepository.getAll();
      expect(books).toHaveLength(1);
      expect(books[0].title).toBe('Test Book');
    });
  });

  describe('getById', () => {
    it('gets a book by id', async () => {
      const book = await createBook(db, { title: 'Test Book' });
      const foundBook = await BooksRepository.getById(book.id);

      expect(foundBook?.title).toEqual(book.title);
    });

    it('returns undefined for non-existent book', async () => {
      const foundBook = await BooksRepository.getById(999);
      expect(foundBook).toBeUndefined();
    });
  });

  describe('insert', () => {
    it('inserts a book', async () => {
      const book = fakeBook({ title: 'Test Book', authors: 'Test Author' });

      const [id] = await BooksRepository.insert(book);

      const insertedBook = await db<Book>('book').where({ id }).first();

      expect(insertedBook).toBeDefined();
      expect(insertedBook?.title).toEqual('Test Book');
      expect(insertedBook?.authors).toEqual('Test Author');
      expect(insertedBook?.md5).toEqual(book.md5);
    });
  });

  describe('update', () => {
    it('updates a book', async () => {
      const book = await createBook(db, { title: 'Test Book' });

      await BooksRepository.update(book.id, { title: 'Updated Book' });

      const foundBook = await db<Book>('book').where({ id: book.id }).first();

      expect(foundBook?.title).toEqual('Updated Book');
    });
  });

  describe('softDelete', () => {
    it('soft deletes a book', async () => {
      const book = await createBook(db, { title: 'Test Book' });

      const result = await BooksRepository.softDelete(book.id);

      expect(result).toEqual(1);

      const foundBook = await db<Book>('book').where({ id: book.id }).first();

      expect(foundBook?.soft_deleted).toBeTruthy();
    });

    it('returns 0 when a book is not found', async () => {
      const result = await BooksRepository.softDelete(999);
      expect(result).toBe(0);
    });
  });

  describe('searchByTitle', () => {
    it('returns books matching the title', async () => {
      await createBook(db, { title: 'Test Book' });
      await createBook(db, { title: 'Another Book' });
      await createBook(db, { title: 'Test Book 2' });
      await createBook(db, { title: 'Test Book 3' });

      const books = await BooksRepository.searchByTitle('Test Book');
      expect(books).toHaveLength(3);
      expect(books.map((book) => book.title)).toEqual(['Test Book', 'Test Book 2', 'Test Book 3']);
    });

    it('returns an empty array when no books match', async () => {
      await createBook(db, { title: 'Test Book' });
      await createBook(db, { title: 'Another Book' });
      await createBook(db, { title: 'Test Book 2' });
      await createBook(db, { title: 'Test Book 3' });

      const books = await BooksRepository.searchByTitle('Non-existent Book');
      expect(books).toHaveLength(0);
    });

    it('returns an empty array when no books exist', async () => {
      const books = await BooksRepository.searchByTitle('Test Book');
      expect(books).toHaveLength(0);
    });

    it('returns books with case-insensitive matches', async () => {
      await createBook(db, { title: 'Test Book' });
      await createBook(db, { title: 'Another Book' });
      await createBook(db, { title: 'Test Book 2' });
      await createBook(db, { title: 'TEST BOOK 3' });
      const books = await BooksRepository.searchByTitle('test book');

      expect(books).toHaveLength(3);
      expect(books.map((book) => book.title)).toEqual(['Test Book', 'Test Book 2', 'TEST BOOK 3']);
    });
  });

  describe('getBookDeviceData', () => {
    it('returns book device data', async () => {
      const book = await createBook(db, { title: 'Test Book' });
      const device = await createDevice(db, { model: 'Kindle' });

      await createBookDevice(db, book, device, { last_open: 3, notes: 10 });

      const result = await BooksRepository.getBookDevices(book.md5);

      expect(result).toHaveLength(1);
      expect(result[0].book_md5).toEqual(book.md5);
      expect(result[0].device_id).toEqual(device.id);
      expect(result[0].last_open).toEqual(3);
      expect(result[0].notes).toEqual(10);
    });

    it('returns an empty array when no book device data exists', async () => {
      const book = await createBook(db, { title: 'Test Book' });
      const result = await BooksRepository.getBookDevices(book.md5);
      expect(result).toHaveLength(0);
    });

    it('returns an empty array when no book exists', async () => {
      const result = await BooksRepository.getBookDevices('non-existent-book-md5');
      expect(result).toHaveLength(0);
    });

    it('returns an empty array when no device data exists', async () => {
      const book = await createBook(db, { title: 'Test Book' });
      const result = await BooksRepository.getBookDevices(book.md5);
      expect(result).toHaveLength(0);
    });
  });

  describe('getAllWithData', () => {
    let result: BookWithData[];
    let device1: Device;
    let device2: Device;
    let book1: Book;
    let book2: Book;

    beforeEach(async () => {
      book1 = await createBook(db, { title: 'Test Book 1', reference_pages: 100 });
      book2 = await createBook(db, { title: 'Test Book 2' });
      await createBook(db, { title: 'Test Book 3' });

      device1 = await createDevice(db, { model: 'Kindle' });
      device2 = await createDevice(db, { model: 'Kobo' });

      const genre1 = await createGenre(db, { name: 'Test Genre 1' });
      const genre2 = await createGenre(db, { name: 'Test Genre 2' });
      await db<BookGenre>('book_genre').insert([
        { book_md5: book1.md5, genre_id: genre1.id },
        { book_md5: book1.md5, genre_id: genre2.id },
        { book_md5: book2.md5, genre_id: genre1.id },
      ]);
    });

    it('returns all books', async () => {
      result = await BooksRepository.getAllWithData();
      expect(result).toHaveLength(3);
    });

    it('returns correct genres', async () => {
      result = await BooksRepository.getAllWithData();
      expect(result[0].genres).toEqual([
        expect.objectContaining({ name: 'Test Genre 1' }),
        expect.objectContaining({ name: 'Test Genre 2' }),
      ]);
      expect(result[1].genres).toEqual([expect.objectContaining({ name: 'Test Genre 1' })]);
      expect(result[2].genres).toEqual([]);
    });

    it('returns correct device data', async () => {
      await createBookDevice(db, book1, device1, {
        last_open: 3,
        notes: 10,
        highlights: 10,
        pages: 100,
        total_read_time: 1000,
        total_read_pages: 20,
      });

      await createBookDevice(db, book1, device2, {
        last_open: 10,
        notes: 20,
        highlights: 20,
        pages: 150,
        total_read_time: 300,
        total_read_pages: 40,
      });

      result = await BooksRepository.getAllWithData();

      expect(result[0].last_open).toEqual(10);

      expect(result[0].device_data).toHaveLength(2);
      expect(result[0].genres).toHaveLength(2);

      expect(result[0].total_read_time).toEqual(1300);

      expect(result[0].notes).toEqual(30);
      expect(result[0].highlights).toEqual(30);
    });

    it('returns empty array when no books exist', async () => {
      await db('book_genre').delete();
      await db('book').delete();

      result = await BooksRepository.getAllWithData();
      expect(result).toEqual([]);
    });

    it('returns stats, annotations, counts, and deleted counts grouped per book', async () => {
      const bookDevice1 = await createBookDevice(db, book1, device1);
      const bookDevice2 = await createBookDevice(db, book2, device2);

      await createPageStat(db, book1, bookDevice1, device1, {
        page: 1,
        total_pages: 100,
        start_time: 1700000100,
        duration: 60,
      });
      await createPageStat(db, book2, bookDevice2, device2, {
        page: 2,
        total_pages: 200,
        start_time: 1700000200,
        duration: 120,
      });

      const pos0 = { x: 10, y: 20, page: 1 };
      const pos1 = { x: 30, y: 40, page: 1 };

      const b1Older = await createAnnotation(db, book1, device1, 'highlight', {
        datetime: '2024-01-01T10:00:00.000Z',
        pos0: JSON.stringify(pos0),
        pos1: JSON.stringify(pos1),
      });
      const b1Newer = await createAnnotation(db, book1, device1, 'note', {
        datetime: '2024-01-02T10:00:00.000Z',
      });
      const b1Deleted = await createAnnotation(db, book1, device1, 'highlight', {
        datetime: '2024-01-03T10:00:00.000Z',
        deleted_at: '2024-01-04T10:00:00.000Z',
      });
      await createAnnotation(db, book2, device2, 'bookmark', {
        datetime: '2024-01-05T10:00:00.000Z',
      });

      result = await BooksRepository.getAllWithData();

      // book1
      expect(result[0].stats).toHaveLength(1);
      expect(result[0].stats[0].start_time).toEqual(1700000100 * 1000);
      expect(result[0].started_reading).toEqual(1700000100 * 1000);
      expect(result[0].annotations.map((a) => a.id)).toEqual([
        b1Deleted.id,
        b1Newer.id,
        b1Older.id,
      ]);
      expect(result[0].annotations[0].deleted).toBe(true);
      expect(result[0].annotations[1].deleted).toBe(false);
      expect(result[0].annotations[2].pos0).toEqual(pos0);
      expect(result[0].annotations[2].pos1).toEqual(pos1);
      expect(result[0].highlights_count).toEqual(1);
      expect(result[0].notes_count).toEqual(1);
      expect(result[0].bookmarks_count).toEqual(0);
      expect(result[0].deleted_count).toEqual(1);

      // book2
      expect(result[1].stats).toHaveLength(1);
      expect(result[1].stats[0].start_time).toEqual(1700000200 * 1000);
      expect(result[1].annotations).toHaveLength(1);
      expect(result[1].annotations[0].deleted).toBe(false);
      expect(result[1].annotations[0].pos0).toBeUndefined();
      expect(result[1].annotations[0].pos1).toBeUndefined();
      expect(result[1].highlights_count).toEqual(0);
      expect(result[1].notes_count).toEqual(0);
      expect(result[1].bookmarks_count).toEqual(1);
      expect(result[1].deleted_count).toEqual(0);

      // book3 (no stats or annotations)
      expect(result[2].stats).toEqual([]);
      expect(result[2].annotations).toEqual([]);
      expect(result[2].highlights_count).toEqual(0);
      expect(result[2].notes_count).toEqual(0);
      expect(result[2].bookmarks_count).toEqual(0);
      expect(result[2].deleted_count).toEqual(0);
    });

    describe('total read pages', () => {
      it('returns correct total read pages with a single device and page stats', async () => {
        const bookDevice1 = await createBookDevice(db, book1, device1);

        await Promise.all(
          range(0, 10).map((i) =>
            createPageStat(db, book1, bookDevice1, device1, { page: i + 1, total_pages: 50 })
          )
        );

        result = await BooksRepository.getAllWithData();

        expect(result[0].total_read_pages).toEqual(20);
      });

      it('returns correct total read pages with multiple devices and page stats', async () => {
        const bookDevice1 = await createBookDevice(db, book1, device1);
        const bookDevice2 = await createBookDevice(db, book1, device2);
        await Promise.all(
          range(0, 10).map((i) =>
            createPageStat(db, book1, bookDevice1, device1, { page: i + 1, total_pages: 50 })
          )
        );
        await Promise.all(
          range(0, 10).map((i) =>
            createPageStat(db, book1, bookDevice2, device2, { page: i + 1, total_pages: 70 })
          )
        );
        result = await BooksRepository.getAllWithData();
        expect(result[0].total_read_pages).toEqual(34);
      });

      describe('with no reference pages set', () => {
        beforeEach(async () => {
          await db<Book>('book').where({ id: book1.id }).update({ reference_pages: null });
        });

        it('returns correct total read pages with a single device and page stats', async () => {
          const bookDevice1 = await createBookDevice(db, book1, device1);

          await Promise.all(
            range(0, 10).map((i) =>
              createPageStat(db, book1, bookDevice1, device1, { page: i + 1, total_pages: 50 })
            )
          );

          result = await BooksRepository.getAllWithData();

          expect(result[0].total_read_pages).toEqual(10);
        });

        it('returns correct total read pages with multiple devices and page stats', async () => {
          const bookDevice1 = await createBookDevice(db, book1, device1);
          const bookDevice2 = await createBookDevice(db, book1, device2);

          await Promise.all(
            range(0, 10).map((i) =>
              createPageStat(db, book1, bookDevice1, device1, { page: i + 1, total_pages: 50 })
            )
          );

          await Promise.all(
            range(0, 10).map((i) =>
              createPageStat(db, book1, bookDevice2, device2, { page: i + 1, total_pages: 70 })
            )
          );

          result = await BooksRepository.getAllWithData();

          expect(result[0].total_read_pages).toEqual(20);
        });
      });
    });
  });

  describe('addGenre', () => {
    it('adds a genre to a book', async () => {
      const book = await createBook(db, { title: 'Test Book' });
      const genre = await createGenre(db, { name: 'Test Genre' });

      await BooksRepository.addGenre(book.md5, genre.name);

      const bookGenres = await db<BookGenre>('book_genre').where({ book_md5: book.md5 });

      expect(bookGenres).toHaveLength(1);
      expect(bookGenres[0].genre_id).toEqual(genre.id);
    });

    it('creates a new genre if it does not exist', async () => {
      expect(await db('genre').count('* as count')).toEqual([{ count: 0 }]);

      const book = await createBook(db, { title: 'Test Book' });
      const genreName = 'New Genre';

      await BooksRepository.addGenre(book.md5, genreName);

      const genre = await db('genre').where({ name: genreName }).first();

      expect(genre).toBeDefined();

      const bookGenres = await db<BookGenre>('book_genre').where({ book_md5: book.md5 });

      expect(bookGenres).toHaveLength(1);
      expect(bookGenres[0].genre_id).toEqual(genre.id);
    });
  });

  describe('setReferencePages', () => {
    it('updates the reference pages for a book', async () => {
      const book = await createBook(db, { title: 'Test Book' });

      await BooksRepository.setReferencePages(book.id, 101);

      const updatedBook = await db<Book>('book').where({ id: book.id }).first();

      expect(updatedBook?.reference_pages).toEqual(101);
    });

    it('returns 0 when a book is not found', async () => {
      expect(await BooksRepository.setReferencePages(999, 101)).toEqual(0);
    });
  });
});
