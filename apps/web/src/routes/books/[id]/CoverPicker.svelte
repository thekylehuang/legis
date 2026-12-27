<script lang="ts">
  import type { BookWithData } from '@legis/common';
  import { uploadBookCover } from '#lib/api/books';
  import { listCovers, saveCover } from '#lib/api/open-library';
  import Button from '#lib/components/Button.svelte';
  import { library } from '#lib/state/library.svelte';
  import { known } from '#lib/utils/book-progress';

  let { book, onpicked }: { book: BookWithData; onpicked: () => void } = $props();

  const imageOf = (id: string, size: 'M' | 'L') =>
    `https://covers.openlibrary.org/b/id/${id}-${size}.jpg`;

  // Starting from the title alone finds more: edition notes in brackets only narrow the search.
  // svelte-ignore state_referenced_locally
  let query = $state(
    `${book.title.replace(/[:(].*$/, '').trim()} ${known(book.authors) ?? ''}`.trim()
  );
  let fileInput: HTMLInputElement;
  let results = $state<Promise<string[]>>(new Promise(() => {}));

  const search = () => (results = listCovers(query));
  search();

  function pick(id: string) {
    void library.setCover(book.id, imageOf(id, 'M'), () => saveCover(book.id, id));
    onpicked();
  }

  function upload(file: File | undefined) {
    if (!file?.type.startsWith('image/')) return;
    void library.setCover(book.id, URL.createObjectURL(file), () => uploadBookCover(book.id, file));
    onpicked();
  }
</script>

<svelte:window onpaste={(event) => upload(event.clipboardData?.files[0])} />

<div class="mb-5 flex flex-wrap items-center gap-2">
  <form
    class="flex min-w-0 flex-1 gap-2 max-sm:basis-full"
    onsubmit={(event) => {
      event.preventDefault();
      search();
    }}
  >
    <input
      type="search"
      aria-label="Search Open Library"
      bind:value={query}
      enterkeyhint="search"
      class="field flex-1"
    />
    <Button type="submit">Search</Button>
  </form>
  <input
    bind:this={fileInput}
    type="file"
    accept=".png,.jpg,.jpeg,.gif"
    hidden
    onchange={(event) => upload(event.currentTarget.files?.[0])}
  />
  <Button onclick={() => fileInput.click()} class="max-sm:w-full">Upload or paste an image</Button>
</div>

{#await results}
  <p class="min-h-40 meta">Searching Open Library…</p>
{:then ids}
  {#if ids.length === 0}
    <p class="min-h-40 meta">No covers found. Try fewer words.</p>
  {:else}
    <div class="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-3">
      {#each ids as id (id)}
        <button type="button" aria-label="Use this cover" onclick={() => pick(id)}>
          <img
            src={imageOf(id, 'M')}
            alt=""
            loading="lazy"
            class="aspect-2/3 w-full rounded-mark border border-line bg-raised object-cover hover:border-bright"
          />
        </button>
      {/each}
    </div>
  {/if}
{:catch}
  <p class="min-h-40 meta">Open Library didn’t answer. Try again, or upload an image instead.</p>
{/await}
