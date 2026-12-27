import {
  Book,
  BookDevice,
  Device,
  KoReaderAnnotation,
  KoReaderBook,
  KoReaderPageStat,
  PageStat,
} from '@legis/common';
import Database, { Database as DatabaseType } from 'better-sqlite3';
import { AnnotationsRepository } from '../annotations/annotations-repository';
import { db } from '../knex';

export class UploadService {
  private static UNKNOWN_DEVICE_ID = 'manual-upload';

  static openStatisticsDbFile(uploadedFilePath: string) {
    const db = new Database(uploadedFilePath, { readonly: true });
    const bookIds = db.prepare('SELECT id FROM book').all();

    if (!bookIds.length) {
      throw new Error('No books found in the uploaded file');
    }

    return db;
  }

  static extractDataFromStatisticsDb(db: DatabaseType) {
    const newBooks = db.prepare('SELECT * FROM book').all() as KoReaderBook[];
    const dbPageStats = db.prepare('SELECT * FROM page_stat_data').all() as KoReaderPageStat[];

    const newPageStats: PageStat[] = dbPageStats.map(({ id_book, ...stat }) => ({
      book_md5: newBooks.find((book) => book.id === id_book)!.md5,
      device_id: this.UNKNOWN_DEVICE_ID,
      ...stat,
    }));

    return { newBooks, newPageStats };
  }

  static uploadStatisticData(
    booksToImport: KoReaderBook[],
    newPageStats: PageStat[],
    annotationsByBook?: Record<string, KoReaderAnnotation[]>,
    deviceIdOverride?: string
  ) {
    return db.transaction(async (trx) => {
      const safePageStats = (Array.isArray(newPageStats) ? newPageStats : []).filter(
        (s) =>
          s != null &&
          typeof s === 'object' &&
          Number.isFinite(s.duration) &&
          s.duration > 0 &&
          Number.isFinite(s.total_pages) &&
          s.total_pages > 0
      );
      const newBooks: Partial<Book>[] = booksToImport.map((book) => ({
        id: book.id,
        md5: book.md5,
        title: book.title,
        authors: book.authors,
        series: book.series,
        language: book.language,
      }));

      await Promise.all(
        newBooks.map(({ id: _id, ...book }) =>
          trx<Book>('book').insert(book).onConflict('md5').ignore()
        )
      );

      const firstValidStat = safePageStats.find((s) => s.device_id);
      const deviceId = firstValidStat?.device_id ?? deviceIdOverride ?? this.UNKNOWN_DEVICE_ID;

      const hasUnknownDevices = deviceId === this.UNKNOWN_DEVICE_ID;

      if (hasUnknownDevices) {
        let unknownDevice = await trx<Device>('device')
          .where({ id: this.UNKNOWN_DEVICE_ID })
          .first();

        if (!unknownDevice) {
          console.log('Creating unknown device');
          await trx<Device>('device').insert({
            id: this.UNKNOWN_DEVICE_ID,
            model: 'Manual Upload',
          });
        }
      }

      const newBookDevices: Omit<BookDevice, 'id'>[] = booksToImport.map((book) => ({
        device_id: deviceId,
        book_md5: book.md5,
        last_open: book.last_open,
        pages: book.pages,
        notes: book.notes,
        highlights: book.highlights,
        total_read_pages: book.total_read_pages ?? 0,
        total_read_time: book.total_read_time ?? 0,
      }));

      await Promise.all(
        newBookDevices.map((bookDevice) => {
          const { total_read_time, total_read_pages } = bookDevice;

          const fieldsToMerge: (keyof BookDevice)[] = ['pages', 'notes', 'highlights'];

          const last_open = bookDevice.last_open;
          if (Number.isFinite(last_open) && last_open > 0) {
            fieldsToMerge.push('last_open');
          }

          if (total_read_time !== undefined && total_read_time > 0) {
            fieldsToMerge.push('total_read_time');
          }
          if (total_read_pages !== undefined && total_read_pages > 0) {
            fieldsToMerge.push('total_read_pages');
          }

          return trx<BookDevice>('book_device')
            .insert(bookDevice)
            .onConflict(['book_md5', 'device_id'])
            .merge(fieldsToMerge);
        })
      );

      if (safePageStats.length > 0) {
        await Promise.all(
          safePageStats.map((pageStat) =>
            trx<PageStat>('page_stat')
              .insert(pageStat)
              .onConflict(['device_id', 'book_md5', 'page', 'start_time'])
              .merge(['duration', 'total_pages'])
          )
        );
      }

      if (annotationsByBook) {
        await Promise.all(
          Object.entries(annotationsByBook).map(([bookMd5, annotations]) =>
            AnnotationsRepository.bulkInsert(bookMd5, deviceId, annotations, trx)
          )
        );

        await Promise.all(
          Object.entries(annotationsByBook).map(([bookMd5, annotations]) =>
            this.detectAndMarkDeletedAnnotations(bookMd5, deviceId, annotations, trx)
          )
        );
      }

      await trx.commit();
    });
  }

  private static async detectAndMarkDeletedAnnotations(
    bookMd5: string,
    deviceId: string,
    syncedAnnotations: KoReaderAnnotation[],
    trx: any
  ): Promise<void> {
    const existingAnnotations = await trx('annotation')
      .where({ book_md5: bookMd5, device_id: deviceId })
      .whereNull('deleted_at')
      .select('page_ref', 'datetime');

    const syncedIdentifiers = new Set(syncedAnnotations.map((a) => `${a.page}|${a.datetime}`));

    const deletedAnnotations = existingAnnotations.filter(
      (a: { page_ref: string; datetime: string }) =>
        !syncedIdentifiers.has(`${a.page_ref}|${a.datetime}`)
    );

    if (deletedAnnotations.length > 0) {
      await AnnotationsRepository.markManyAsDeleted(bookMd5, deviceId, deletedAnnotations, trx);

      console.log(`Marked ${deletedAnnotations.length} annotations as deleted for book ${bookMd5}`);
    }
  }
}
