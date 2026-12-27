import { Annotation, Book, Device } from '@legis/common';
import { subDays, subHours } from 'date-fns';
import { Knex } from 'knex';
import { db } from '../../knex';
import { createAnnotation } from '../factories/annotation-factory';
import { SEEDED_BOOKS } from './02_books';
import { SEEDED_DEVICES } from './01_devices';

function generateAnnotationsForBook(book: Book, device: Device): Promise<Annotation>[] {
  const promises: Promise<Annotation>[] = [];
  const today = new Date();

  const totalPages = book.reference_pages ?? 300;
  const readProgress = Math.random() * 0.8 + 0.2;
  const maxPage = Math.floor(totalPages * readProgress);

  const usedCombinations = new Set<string>();

  const getUniqueDateTime = (pageno: number, daysAgo: number): string => {
    let datetime = subDays(today, daysAgo).toISOString();
    let key = `${pageno}-${datetime}`;
    let attempts = 0;

    while (usedCombinations.has(key) && attempts < 100) {
      datetime = subHours(new Date(datetime), Math.floor(Math.random() * 24) + 1).toISOString();
      key = `${pageno}-${datetime}`;
      attempts++;
    }

    usedCombinations.add(key);
    return datetime;
  };

  const numHighlights = Math.floor(Math.random() * 11) + 5;
  for (let i = 0; i < numHighlights; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const pageno = Math.floor(Math.random() * maxPage) + 1;
    const datetime = getUniqueDateTime(pageno, daysAgo);

    promises.push(
      createAnnotation(db, book, device, 'highlight', {
        pageno,
        page_ref: String(pageno),
        datetime,
        datetime_updated: subDays(new Date(datetime), -1).toISOString(),
        chapter: `Chapter ${Math.floor(pageno / 20) + 1}`,
        total_pages: totalPages,
        drawer: ['lighten', 'underscore', 'invert'][Math.floor(Math.random() * 3)] as any,
        color: ['red', 'orange', 'yellow', 'green', 'olive', 'cyan', 'blue', 'purple', 'gray'][
          Math.floor(Math.random() * 4)
        ] as any,
      })
    );
  }

  const numNotes = Math.floor(Math.random() * 4) + 2;
  for (let i = 0; i < numNotes; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const pageno = Math.floor(Math.random() * maxPage) + 1;
    const datetime = getUniqueDateTime(pageno, daysAgo);

    promises.push(
      createAnnotation(db, book, device, 'note', {
        pageno,
        page_ref: String(pageno),
        datetime,
        datetime_updated: subDays(new Date(datetime), -1).toISOString(),
        chapter: `Chapter ${Math.floor(pageno / 20) + 1}`,
        total_pages: totalPages,
        color: ['yellow', 'red', 'blue', 'green'][Math.floor(Math.random() * 4)] as any,
      })
    );
  }

  const numBookmarks = Math.floor(Math.random() * 6) + 3;
  for (let i = 0; i < numBookmarks; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const pageno = Math.floor(Math.random() * maxPage) + 1;
    const datetime = getUniqueDateTime(pageno, daysAgo);

    promises.push(
      createAnnotation(db, book, device, 'bookmark', {
        pageno,
        page_ref: String(pageno),
        datetime,
        datetime_updated: subDays(new Date(datetime), -1).toISOString(),
        chapter: `Chapter ${Math.floor(pageno / 20) + 1}`,
        total_pages: totalPages,
      })
    );
  }

  return promises;
}

export let SEEDED_ANNOTATIONS: Annotation[] = [];

export async function seed(knex: Knex): Promise<void> {
  await knex('annotation').del();

  const promises: Promise<Annotation>[] = [];

  SEEDED_BOOKS.forEach((book) => {
    const device = SEEDED_DEVICES[Math.floor(Math.random() * SEEDED_DEVICES.length)];
    promises.push(...generateAnnotationsForBook(book, device));
  });

  SEEDED_ANNOTATIONS = await Promise.all(promises);

  console.log(`✓ Seeded ${SEEDED_ANNOTATIONS.length} annotations`);
}
