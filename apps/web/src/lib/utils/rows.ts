/**
 * Keyboard movement over anything marked `data-row`. It moves real focus, to the row's link if it has one, so
 * Enter, the focus ring and screen readers all work with no state of our own to keep in step.
 */
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-row]')];

const focusRow = (row: HTMLElement | undefined) => (row?.querySelector('a') ?? row)?.focus();

export function moveRow(step: number) {
  const all = rows();
  const current = all.indexOf(document.activeElement?.closest('[data-row]') as HTMLElement);
  if (current >= 0) {
    focusRow(all[Math.min(all.length - 1, Math.max(0, current + step))]);
  } else {
    const header = document.querySelector('header')?.offsetHeight ?? 0;
    focusRow(all.find((row) => row.getBoundingClientRect().top >= header) ?? all[0]);
  }
}

/** For arrow keys, which should scroll the page unless a row already has focus. */
export function moveRowIfFocused(step: number) {
  if (!document.activeElement?.closest('[data-row]')) return false;
  moveRow(step);
}

export const focusEdgeRow = (edge: 'first' | 'last') =>
  focusRow(rows().at(edge === 'first' ? 0 : -1));

/** How many rows share the first line: 1 for a list, the column count for a grid. */
export function rowsPerLine() {
  const all = rows();
  return all.filter((row) => row.offsetTop === all[0].offsetTop).length || 1;
}

/** The row being pointed at, by focus or by mouse. */
export function currentRowId(): number | null {
  const row =
    document.activeElement?.closest<HTMLElement>('[data-row]') ??
    document.querySelector<HTMLElement>('[data-row]:hover');
  return row?.dataset.row ? Number(row.dataset.row) : null;
}
