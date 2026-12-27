<script lang="ts">
  import type { Book } from '@legis/common';
  import type { ClassValue } from 'svelte/elements';
  import { library } from '#lib/state/library.svelte';

  let {
    book,
    eager = false,
    class: className,
  }: { book: Book; eager?: boolean; class?: ClassValue } = $props();

  const src = $derived(library.coverUrl(book.id));
  let failed = $state('');
</script>

<!-- The title is always printed beside a cover, so the image itself stays silent. -->
<img
  src={failed === src ? '/book-placeholder.svg' : src}
  alt=""
  loading={eager ? 'eager' : 'lazy'}
  decoding="async"
  onerror={() => (failed = src)}
  class={['aspect-2/3 rounded-mark border border-line bg-raised object-cover', className]}
/>
