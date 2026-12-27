<script lang="ts">
  import type { Snippet } from 'svelte';
  import HeadRow from './HeadRow.svelte';

  let {
    title,
    first = false,
    controls,
    children,
  }: { title: string; first?: boolean; controls?: Snippet; children: Snippet } = $props();
</script>

<section class={['pb-10', !first && 'border-t border-line pt-5']}>
  <HeadRow {title} children={controls} />
  {@render children()}
</section>
