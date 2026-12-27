import type { Book } from '@legis/common';
import { fetchFromAPI } from './client';

export const saveCover = (bookId: Book['id'], coverId: string) =>
  fetchFromAPI('open-library/cover', 'GET', { bookId, coverId, size: 'L' });

export const listCovers = (searchTerm: string, limit = 4) =>
  fetchFromAPI<string[]>('open-library/list-covers', 'GET', { searchTerm, limit });
