<script lang="ts">
  import type { BookWithData } from '@legis/common';
  import Cover from '#lib/components/Cover.svelte';
  import FinishedMark from '#lib/components/FinishedMark.svelte';
  import Progress from '#lib/components/Progress.svelte';
  import { authorOf, getBookProgress } from '#lib/utils/book-progress';

  let { books }: { books: BookWithData[] } = $props();

  const items = $derived(books.map((book) => ({ book, percent: getBookProgress(book).percent })));
</script>

<ul
  class="grid grid-cols-[repeat(auto-fill,minmax(144px,1fr))] gap-x-5 gap-y-6 border-t border-line pt-5"
>
  {#each items as { book, percent } (book.id)}
    <li data-row={book.id} class="group relative">
      <Cover
        {book}
        class={[
          'w-full group-hover:border-line-strong',
          book.soft_deleted && 'opacity-40 grayscale',
        ]}
      />
      <Progress value={percent} class={['mt-1.5 mb-2', book.finished && 'invisible']} />
      <div class="flex items-start justify-between gap-1">
        <a
          href="/books/{book.id}"
          class="line-clamp-2 stretched leading-snug text-bright outline-none focus-visible:after:-inset-1.5 focus-visible:after:outline focus-visible:after:outline-bright"
        >
          {book.title}
        </a>
        <span
          class={[
            '-my-1 -mr-2 flex max-sm:pointer-events-none max-sm:-my-2',
            !book.finished && 'max-sm:hidden',
          ]}
        >
          <FinishedMark {book} />
        </span>
      </div>
      <p class="mt-0.5 flex justify-between gap-2 meta">
        <span class="truncate">{authorOf(book)}</span>
        {#if book.soft_deleted}
          <span class="text-fg">Hidden</span>
        {:else if !book.finished}
          <span class="text-fg">{percent}%</span>
        {/if}
      </p>
    </li>
  {/each}
</ul>
