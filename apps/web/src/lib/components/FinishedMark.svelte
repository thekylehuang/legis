<script lang="ts">
  import { Check } from '@lucide/svelte';
  import type { Book } from '@legis/common';
  import { library } from '#lib/state/library.svelte';

  let { book }: { book: Book } = $props();

  const label = $derived(book.finished ? 'Mark as unfinished' : 'Mark as finished');
</script>

<!-- Finished shows its tick always. Unfinished offers one when the row is pointed at, or on touch. -->
<button
  type="button"
  aria-pressed={Boolean(book.finished)}
  aria-label="{label}: {book.title}"
  data-tip={label}
  data-key="f"
  onclick={() => library.setFinished(book.id, !book.finished)}
  class="ctl z-10 w-ctl text-quiet group-focus-within:opacity-100 group-hover:opacity-100 hover:text-bright aria-pressed:text-green aria-pressed:opacity-100 pointer-fine:opacity-0 pointer-coarse:opacity-50"
>
  <Check strokeWidth={2} />
</button>
