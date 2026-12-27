<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    description,
    children,
  }: { title: string; description?: string; children?: Snippet } = $props();
</script>

<div class="flex max-w-[52ch] flex-col items-start gap-2 my-2">
  <h2 class="heading">{title}</h2>
  {#if description}<p class="text-quiet">{description}</p>{/if}
  {#if children}<div class="mt-3 flex gap-2">{@render children()}</div>{/if}
</div>
