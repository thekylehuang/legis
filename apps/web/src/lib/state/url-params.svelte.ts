import { page } from '$app/state';

let revision = $state(0);

/** The current query string, reactive to both navigation and `setSearchParams`. */
export function searchParams(): URLSearchParams {
  void revision;
  void page.url;
  return new URLSearchParams(window.location.search);
}

/** Edits the query string in place, without a navigation or a history entry. */
export function setSearchParams(patch: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(patch)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(window.history.state, '', url);
  revision += 1;
}
