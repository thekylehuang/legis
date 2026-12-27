<script lang="ts">
  import { ListFilter } from '@lucide/svelte';
  import Button from '#lib/components/Button.svelte';
  import Cover from '#lib/components/Cover.svelte';
  import { duration, plural } from '#lib/utils/dates';
  import type { PeriodBook } from './calendar-data';

  let {
    heading,
    books,
    filterId,
    onfilter,
  }: {
    heading: string;
    books: PeriodBook[];
    filterId: number | null;
    onfilter: (id: number | null) => void;
  } = $props();
</script>

{#if books.length > 0}
  <section class="mt-10">
    <h2 class="mb-3 heading">{heading}</h2>
    <ul class="grid grid-cols-1 gap-x-6 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
      {#each books as { book, seconds, pages, days } (book.id)}
        {const filtering = $derived(filterId === book.id)}
        <li
          class={[
            'relative flex items-center gap-3 border-b border-rule py-3',
            filterId !== null && !filtering && 'opacity-50',
          ]}
        >
          <Cover {book} class="h-14" />
          <div class="min-w-0 flex-1">
            <a href="/books/{book.id}" class="block stretched truncate booklink">{book.title}</a>
            <p class="flex gap-x-4 meta">
              <span class="text-fg">{duration(seconds)}</span>
              <span>{plural(days, 'day')}</span>
              <span class="max-sm:hidden">{plural(pages, 'page')}</span>
            </p>
          </div>
          {#if books.length > 1}
            <Button
              variant={filtering ? 'filled' : 'subtle'}
              icon
              aria-pressed={filtering}
              aria-label="Show only {book.title}"
              data-tip={filtering ? 'Show all books' : 'Show only this book'}
              onclick={() => onfilter(filtering ? null : book.id)}
              class="z-1 max-sm:hidden"
            >
              <ListFilter />
            </Button>
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
