<script lang="ts">
  import { ArrowDown, ArrowUp } from '@lucide/svelte';
  import type { BookWithData } from '@legis/common';
  import Cover from '#lib/components/Cover.svelte';
  import FinishedMark from '#lib/components/FinishedMark.svelte';
  import Progress from '#lib/components/Progress.svelte';
  import { libraryPrefs, type LibrarySort } from '#lib/state/library-prefs.svelte';
  import { authorOf, getBookProgress } from '#lib/utils/book-progress';
  import { duration, plural, shortDate } from '#lib/utils/dates';

  let { books }: { books: BookWithData[] } = $props();

  const rows = $derived(books.map((book) => ({ book, ...getBookProgress(book) })));

  const columns =
    'sm:grid-cols-[40px_minmax(0,1fr)_150px_76px_96px_var(--spacing-ctl)] lg:grid-cols-[40px_minmax(0,1fr)_200px_88px_104px_var(--spacing-ctl)] gap-x-4 sm:gap-x-5';

  function sort(key: LibrarySort['key']) {
    if (libraryPrefs.sort.key === key) libraryPrefs.flipSort();
    else libraryPrefs.sortBy(key);
  }
</script>

{#snippet sorter(key: LibrarySort['key'], label: string, className: string)}
  {const active = $derived(libraryPrefs.sort.key === key)}
  <button
    type="button"
    aria-pressed={active}
    onclick={() => sort(key)}
    class={['relative meta whitespace-nowrap hover:text-bright aria-pressed:text-fg', className]}
  >
    {label}
    {#if active}
      <span class="absolute top-1/2 ml-1 -translate-y-1/2">
        {#if libraryPrefs.sort.direction === 'asc'}<ArrowUp size={12} />{:else}<ArrowDown
            size={12}
          />{/if}
      </span>
    {/if}
  </button>
{/snippet}

<div class={['grid items-center border-t border-line py-2 max-sm:hidden', columns]}>
  {@render sorter('title', 'Title', 'col-span-2 justify-self-start')}
  <span class="meta">Progress</span>
  {@render sorter('total_read_time', 'Read time', 'justify-self-end')}
  {@render sorter('last_open', 'Last opened', 'justify-self-end')}
</div>

<ul class="border-t border-line">
  {#each rows as { book, currentPage, totalPages, percent } (book.id)}
    <li
      data-row={book.id}
      class={[
        'group relative grid grid-cols-[44px_minmax(0,1fr)_auto] items-center border-b border-rule py-3 [contain-intrinsic-size:auto_60px] [content-visibility:auto] focus-within:bg-raised/60 hover:bg-raised/60',
        columns,
      ]}
    >
      <Cover
        {book}
        class={[
          'w-full',
          book.soft_deleted && 'opacity-40 grayscale',
        ]}
      />

      <div class="min-w-0">
        <a
          href="/books/{book.id}"
          class="line-clamp-2 stretched leading-snug text-bright outline-none focus-visible:after:outline focus-visible:after:-outline-offset-1 focus-visible:after:outline-bright"
        >
          {book.title}
        </a>
        <p class="truncate meta">
          {authorOf(book)}
          {#if book.annotations.length > 0}
            <span class="ml-3 max-md:hidden">{plural(book.annotations.length, 'annotation')}</span>
          {/if}
          {#if book.soft_deleted}<span class="ml-3 text-fg">Hidden</span>{/if}
        </p>
      </div>

      <!-- Only what is still being read gets a bar, so it is the row you see first. -->
      {#if book.finished}
        <span class="meta max-sm:hidden">{plural(totalPages, 'page')}</span>
      {:else}
        <div class="max-sm:w-14">
          <p class="flex justify-between meta max-sm:justify-end">
            <span class="text-fg">{percent}%</span>
            <span class="max-sm:hidden">{currentPage}/{totalPages}</span>
          </p>
          <Progress value={percent} class="mt-1" />
        </div>
      {/if}

      <span class="text-right text-fg meta max-sm:hidden">
        {duration(book.total_read_time)}
      </span>
      <time class="text-right whitespace-nowrap meta max-sm:hidden">
        {shortDate(book.last_open * 1000)}
      </time>

      <span
        class={[
          'flex justify-end max-sm:pointer-events-none max-sm:-mr-3',
          !book.finished && 'max-sm:hidden',
        ]}
      >
        <FinishedMark {book} />
      </span>
    </li>
  {/each}
</ul>
