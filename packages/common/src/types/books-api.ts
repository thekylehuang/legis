import { Annotation } from './annotation.js';
import { Book } from './book.js';
import { BookDevice } from './book-device.js';
import { Genre } from './genre.js';
import { PageStat } from './page-stat.js';

type Stats = {
  last_open: number;
  total_read_time: number;
  total_pages: number;
  total_read_pages: number;
  unique_read_pages: number;
  notes: number;
  highlights: number;
  read_per_day: Record<string, number>;
  started_reading: number;
  highlights_count: number;
  notes_count: number;
  bookmarks_count: number;
  deleted_count: number;
};

type RelatedEntities = {
  stats: PageStat[];
  device_data: BookDevice[];
  genres: Genre[];
  annotations: Annotation[];
};

export type BookWithData = Book & Stats & RelatedEntities;
