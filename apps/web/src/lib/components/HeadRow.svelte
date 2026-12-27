<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, level = 2, children }: { title: string; level?: 1 | 2; children?: Snippet } = $props();
</script>

<!-- A heading with its controls. Measurements go under what they measure, never under the heading. -->
<div class="mb-4 flex min-h-ctl flex-wrap items-center justify-between gap-x-4 gap-y-3">
  <svelte:element this={`h${level}`} class={level === 1 ? 'title' : 'heading'}>{title}</svelte:element>
  {@render children?.()}
</div>
