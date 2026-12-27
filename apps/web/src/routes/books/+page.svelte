<script lang="ts">
  import { afterNavigate, goto } from '$app/navigation';
  import { ArrowDown, ArrowUp, LayoutGrid, Rows3 } from '@lucide/svelte';
  import Button from '#lib/components/Button.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SearchField from '#lib/components/SearchField.svelte';
  import SegmentedControl from '#lib/components/SegmentedControl.svelte';
  import Select from '#lib/components/Select.svelte';
  import { library } from '#lib/state/library.svelte';
  import { libraryPrefs, SORT_OPTIONS, type LibraryView } from '#lib/state/library-prefs.svelte';
  import { useShortcuts } from '#lib/state/shortcuts.svelte';
  import { plural } from '#lib/utils/dates';
  import {
    currentRowId,
    focusEdgeRow,
    moveRow,
    moveRowIfFocused,
    rowsPerLine,
  } from '#lib/utils/rows';
  import { matchBooks, sortBooks } from '#lib/utils/sort-books';
  import BooksCards from './BooksCards.svelte';
  import BooksTable from './BooksTable.svelte';

  let search: SearchField | undefined = $state();

  const shelf = $derived(libraryPrefs.showHidden ? library.all : library.books);
  const visible = $derived(sortBooks(matchBooks(shelf, library.query), libraryPrefs.sort));
  const hiddenCount = $derived(library.all.length - library.books.length);
  const note = $derived.by(() => {
    if (library.query) return `${visible.length} of ${plural(shelf.length, 'book')}`;
    const finished = shelf.filter((book) => book.finished).length;
    return `${plural(shelf.length, 'book')}, ${finished} finished`;
  });

  const views: { value: LibraryView; label: string; icon: typeof Rows3 }[] = [
    { value: 'table', label: 'List', icon: Rows3 },
    { value: 'cards', label: 'Covers', icon: LayoutGrid },
  ];

  function toggleFinished() {
    const book = library.get(currentRowId() ?? -1);
    if (!book) return false;
    void library.setFinished(book.id, !book.finished);
  }

  useShortcuts('Books', [
    { keys: '/', label: 'Search books', run: () => search?.focus() },
    { keys: 'j', label: 'Next book', run: () => moveRow(1) },
    { keys: 'k', label: 'Previous book', run: () => moveRow(-1) },
    {
      keys: ['ArrowDown', 'ArrowUp'],
      label: 'Move by row',
      run: ({ key }) => moveRowIfFocused(key === 'ArrowDown' ? rowsPerLine() : -rowsPerLine()),
    },
    {
      keys: ['ArrowLeft', 'ArrowRight'],
      label: 'Move by cover',
      run: ({ key }) => moveRowIfFocused(key === 'ArrowRight' ? 1 : -1),
    },
    { keys: 'g g', label: 'First book', run: () => focusEdgeRow('first') },
    { keys: 'G', label: 'Last book', run: () => focusEdgeRow('last') },
    { keys: 'Enter', label: 'Open book', run: () => false },
    { keys: 'f', label: 'Finished or not', run: toggleFinished },
    {
      keys: 'v',
      label: 'List or covers',
      run: () => (libraryPrefs.view = libraryPrefs.view === 'table' ? 'cards' : 'table'),
    },
    { keys: 's', label: 'Reverse the order', run: libraryPrefs.flipSort },
  ]);

  // Coming back from a book, pick up at the row you left from.
  afterNavigate(({ from }) => {
    const id = from?.params?.id;
    if (id) {
      document
        .querySelector<HTMLElement>(`[data-row="${id}"] a`)
        ?.focus({ preventScroll: true });
    }
  });
</script>

{#if library.all.length === 0}
  <PageHeader title="Books" />
  <EmptyState
    title="No books yet"
    description="Install the KOReader plugin and sync once. Your books, highlights and reading time will show up here."
  >
    <Button variant="filled" onclick={() => goto('/about')}>Connect KOReader</Button>
  </EmptyState>
{:else}
  <PageHeader title="Books" {note} />

  <div class="mb-4 flex flex-wrap items-center gap-x-2 gap-y-3">
    <SearchField
      bind:this={search}
      bind:value={library.query}
      label="Title, author, series"
      class="sm:mr-auto sm:w-72 max-sm:w-full"
    />
    <Select
      label="Sort by"
      value={libraryPrefs.sort.key}
      options={SORT_OPTIONS}
      onchange={(key) => libraryPrefs.sortBy(key)}
      class="max-sm:flex-1 sm:w-40"
    />
    <Button
      icon
      aria-label="Reverse the order"
      class="max-sm:hidden"
      data-tip={libraryPrefs.sort.direction === 'asc' ? 'Ascending' : 'Descending'}
      data-key="s"
      onclick={libraryPrefs.flipSort}
    >
      {#if libraryPrefs.sort.direction === 'asc'}<ArrowUp />{:else}<ArrowDown
        />{/if}
    </Button>
    <SegmentedControl
      label="View"
      value={libraryPrefs.view}
      options={views}
      onchange={(view) => (libraryPrefs.view = view)}
    />
  </div>

  {#if visible.length === 0 && library.query}
    <EmptyState title="No book matches “{library.query}”">
      <Button onclick={() => (library.query = '')}>Clear search</Button>
    </EmptyState>
  {:else if libraryPrefs.view === 'table'}
    <BooksTable books={visible} />
  {:else}
    <BooksCards books={visible} />
  {/if}

  {#if hiddenCount > 0 && !library.query}
    <Button
      variant="subtle"
      class="mt-3 -ml-3"
      onclick={() => (libraryPrefs.showHidden = !libraryPrefs.showHidden)}
    >
      {libraryPrefs.showHidden ? 'Put away' : 'Show'}
      {plural(hiddenCount, 'hidden book')}
    </Button>
  {/if}
{/if}
