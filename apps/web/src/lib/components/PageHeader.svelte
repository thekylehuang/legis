<script lang="ts">
  import type { Snippet } from 'svelte';
  import HeadRow from './HeadRow.svelte';
  import Title from './Title.svelte';

  let { title, note, children }: { title: string; note?: string; children?: Snippet } = $props();
</script>

<Title text={title} />
<HeadRow {title} level={1}>
  {#if note}<p class="meta">{note}</p>{/if}
  {@render children?.()}
</HeadRow>
