import type { Book, BookWithData } from '@legis/common';
import { API_URL, fetchFromAPI } from './client';

type Id = Book['id'];

/** Every book, hidden ones included, with its page events and annotations. */
export const getBooks = () => fetchFromAPI<BookWithData[]>('books', 'GET', { showHidden: true });

export const deleteBook = (id: Id) => fetchFromAPI(`books/${id}`, 'DELETE');

export const setBookHidden = (id: Id, hidden: boolean) =>
  fetchFromAPI(`books/${id}/hide`, 'PUT', { hidden });

export const setBookFinished = (id: Id, finished: boolean) =>
  fetchFromAPI(`books/${id}/finished`, 'PUT', { finished });

export const setReferencePages = (id: Id, pages: number) =>
  fetchFromAPI(`books/${id}/reference_pages`, 'PUT', { reference_pages: pages });

export async function uploadBookCover(id: Id, file: File) {
  const body = new FormData();
  body.append('file', file);
  const response = await fetch(`${API_URL}/books/${id}/cover`, { method: 'POST', body });
  if (!response.ok) throw new Error('Failed to upload cover');
}
