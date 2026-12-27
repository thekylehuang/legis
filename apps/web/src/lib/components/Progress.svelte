<script lang="ts">
  import type { ClassValue } from 'svelte/elements';

  let { value, class: className }: { value: number; class?: ClassValue } = $props();
</script>

<!-- Decorative: the percentage is always written next to it. -->
<span aria-hidden="true" class={['block h-0.5 bg-line', className]}>
  <span class="block h-full bg-fg" style:width="{value}%"></span>
</span>
