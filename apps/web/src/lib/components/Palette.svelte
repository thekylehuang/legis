<script lang="ts">
  import { goto } from '$app/navigation';
  import { library } from '#lib/state/library.svelte';
  import { libraryPrefs } from '#lib/state/library-prefs.svelte';
  import { overlay } from '#lib/state/overlay.svelte';
  import { uiPrefs } from '#lib/state/ui-prefs.svelte';
  import { authorOf } from '#lib/utils/book-progress';
  import { matchBooks, sortBooks } from '#lib/utils/sort-books';
  import Cover from './Cover.svelte';
  import Kbd from './Kbd.svelte';
  import type { BookWithData } from '@legis/common';

  type Item = {
    id: string;
    label: string;
    note?: string;
    keys?: string;
    book?: BookWithData;
    run: () => unknown;
  };

  let dialog: HTMLDialogElement;
  let list: HTMLElement | undefined = $state();
  let query = $state('');
  let active = $state(0);

  const pages: Item[] = [
    { id: 'books', label: 'Books', keys: 'g b', run: () => goto('/books') },
    { id: 'calendar', label: 'Calendar', keys: 'g c', run: () => goto('/calendar') },
    { id: 'stats', label: 'Stats', keys: 'g s', run: () => goto('/stats') },
    { id: 'syncs', label: 'Progress syncs', keys: 'g p', run: () => goto('/syncs') },
    { id: 'settings', label: 'Settings', keys: 'g e', run: () => goto('/settings') },
    { id: 'about', label: 'About Legis', keys: 'g a', run: () => goto('/about') },
  ];

  const actions: Item[] = [
    { id: 'theme', label: 'Switch between light and dark', keys: 'd', run: uiPrefs.toggleTheme },
    { id: 'reload', label: 'Reload library', keys: 'r', run: library.refresh },
    {
      id: 'hidden',
      label: 'Show or hide hidden books',
      run: () => {
        libraryPrefs.showHidden = !libraryPrefs.showHidden;
        return goto('/books');
      },
    },
    { id: 'keys', label: 'Keyboard shortcuts', keys: '?', run: () => (overlay.open = 'keys') },
  ];

  const bookItem = (book: BookWithData): Item => ({
    id: `book-${book.id}`,
    label: book.title,
    note: authorOf(book),
    book,
    run: () => goto(`/books/${book.id}`),
  });

  function passages(text: string): Item[] {
    if (text.length < 3) return [];
    return library.books
      .flatMap((book) =>
        book.annotations
          .filter((mark) => !mark.deleted && `${mark.text} ${mark.note}`.toLowerCase().includes(text))
          .map((mark) => ({
            id: `mark-${mark.id}`,
            label: `“${mark.text ?? mark.note}”`,
            note: book.title,
            run: () =>
              goto(`/books/${book.id}?tab=annotations&search=${encodeURIComponent(text)}`),
          }))
      )
      .slice(0, 5);
  }

  const items = $derived.by(() => {
    if (overlay.open !== 'palette') return [];
    const text = query.trim().toLowerCase();
    const recent = sortBooks(library.books, { key: 'last_open', direction: 'desc' });
    const books = matchBooks(recent, text).slice(0, text ? 8 : 5);
    // On a phone the tab bar already leads to the pages, so commands wait to be asked for.
    const offered = text || !matchMedia('(pointer: coarse)').matches ? [...pages, ...actions] : [];
    const commands = offered.filter((item) =>
      item.label.toLowerCase().includes(text)
    );
    return [...books.map(bookItem), ...passages(text), ...commands];
  });

  $effect(() => {
    if (overlay.open === 'palette') {
      query = '';
      active = 0;
      dialog.showModal();
    } else {
      dialog.close();
    }
  });

  function choose(item: Item | undefined) {
    if (!item) return;
    overlay.open = null;
    item.run();
  }

  function onkeydown(event: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      active = (active + step + items.length) % Math.max(1, items.length);
      list?.children[active]?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      choose(items[active]);
    } else if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
      overlay.open = null;
    } else {
      return;
    }
    event.preventDefault();
  }
</script>

<dialog
  bind:this={dialog}
  aria-label="Search and commands"
  onclose={() => overlay.open === 'palette' && (overlay.open = null)}
  onclick={(event) => event.target === dialog && (overlay.open = null)}
  class="mx-auto mt-0 max-h-[70dvh] w-full max-w-none flex-col rounded-panel border border-line-strong bg-black text-fg backdrop:bg-black/70 open:flex max-sm:border-x-0 max-sm:rounded-t-none max-sm:border-t-0 sm:mt-[14dvh] sm:max-w-xl"
>
  <input
    bind:value={query}
    oninput={() => (active = 0)}
    {onkeydown}
    role="combobox"
    aria-expanded="true"
    aria-controls="palette-items"
    aria-activedescendant={items[active]?.id}
    aria-label="Search books, passages and commands"
    placeholder="Search books, passages, commands"
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    enterkeyhint="go"
    class="h-12 w-full shrink-0 border-b border-line px-4 font-mono text-meta text-bright outline-none"
  />
  <div
    bind:this={list}
    id="palette-items"
    role="listbox"
    aria-label="Results"
    class="overflow-y-auto overscroll-contain py-1"
  >
    {#each items as item, index (item.id)}
      <button
        type="button"
        id={item.id}
        role="option"
        aria-selected={index === active}
        tabindex="-1"
        onpointermove={() => (active = index)}
        onclick={() => choose(item)}
        class="flex h-10 w-full items-center gap-3 px-4 text-left aria-selected:bg-raised pointer-coarse:h-12"
      >
        {#if item.book}
          <Cover book={item.book} class="h-7 border-0" />
          <span class="truncate text-bright">{item.label}</span>
        {:else if item.note}
          <span class="truncate text-bright italic">{item.label}</span>
        {:else}
          <span class="truncate font-mono text-meta">{item.label}</span>
        {/if}
        <span class="ml-auto max-w-[45%] shrink-0 truncate pointer-coarse:text-micro meta">
          {#if item.note}{item.note}{:else if item.keys}<span class="pointer-coarse:hidden"><Kbd keys={item.keys} /></span>{/if}
        </span>
      </button>
    {:else}
      <p class="px-4 py-3 meta">Nothing matches “{query}”.</p>
    {/each}
  </div>
</dialog>
