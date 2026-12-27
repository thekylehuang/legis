<script lang="ts">
  import type { Snippet } from 'svelte';

  let { label, note, children }: { label: string; note?: string; children: Snippet } = $props();
</script>

<!-- Label left, control right, at every width. On phones the note runs under both. -->
<div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 py-4 sm:gap-x-8">
  <p class="text-bright">{label}</p>
  <div class={['flex items-center gap-2', note && 'sm:row-span-2']}>{@render children()}</div>
  {#if note}
    <p
      class="max-w-[46ch] text-[0.9375rem] leading-normal text-quiet max-sm:col-span-2 max-sm:mt-2 sm:mt-0.5"
    >
      {note}
    </p>
  {/if}
</div>
