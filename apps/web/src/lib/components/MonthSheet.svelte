<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';
  import { WEEKDAYS } from '#lib/utils/dates';

  /** `days` runs in whole weeks from a Monday; `day` draws one of them. */
  let { days, day }: { days: T[]; day: Snippet<[T]> } = $props();
</script>

<div class="frame">
  <div class="grid grid-cols-7">
    {#each WEEKDAYS as name (name)}
      <span class="border-b-line! py-1.5 meta max-sm:text-center sm:px-2.5">
        {name[0]}<span class="max-sm:hidden">{name.slice(1)}</span>
      </span>
    {/each}
    <!-- Keyed by position: stepping months refills the cells and never moves one. -->
    {#each days as item, slot (slot)}{@render day(item)}{/each}
  </div>
</div>
