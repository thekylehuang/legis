import { PageStat } from '@legis/common';
import { subDays, subMinutes } from 'date-fns';
import { Knex } from 'knex';
import { SEEDED_DEVICES } from './01_devices';
import { SEEDED_BOOKS } from './02_books';
import { createPageStat } from '../factories/page-stat-factory';
import { SEEDED_BOOK_DEVICES } from './03_book_devices';
import { db } from '../../knex';

export async function seed(knex: Knex): Promise<void> {
  await knex('page_stat').del();

  let promises: Promise<PageStat>[] = [];

  SEEDED_BOOKS.forEach((book) => {
    const bookDevice = SEEDED_BOOK_DEVICES.find((bd) => bd.book_md5 === book.md5);
    const device = SEEDED_DEVICES.find((d) => d.id === bookDevice?.device_id);

    if (!bookDevice || !device) {
      return;
    }

    const today = new Date();
    const startDate = subDays(today, Math.floor(Math.random() * 100));
    const readPages = Math.floor(Math.random() * bookDevice.pages);

    for (let i = 0; i < readPages; i++) {
      promises.push(
        createPageStat(db, book, bookDevice, device, {
          page: i,
          start_time: subMinutes(startDate, (readPages - i) * 30).valueOf() / 1000,
          duration: Math.floor(Math.random() * 100),
          total_pages: bookDevice.pages,
        })
      );
    }
  });

  const pageStats = await Promise.all(promises);
  console.log(`✓ Seeded ${pageStats.length} page statistics`);
}
