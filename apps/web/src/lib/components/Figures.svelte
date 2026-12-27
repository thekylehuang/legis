<script lang="ts">
  /* A line of measurements: numbers in full ink, words in quiet. `extra` ones skip phones. */
  import type { ClassValue } from 'svelte/elements';

  let {
    items,
    class: className,
  }: {
    items: (readonly [value: string | number, label: string, extra?: 'extra'])[];
    class?: ClassValue;
  } = $props();
</script>

<p class={['flex flex-wrap gap-x-5 gap-y-0.5 meta', className]}>
  {#each items as [value, label, extra] (label)}
    <span class={['whitespace-nowrap', extra && 'max-sm:hidden']}>
      <span class="text-fg">{value}</span>
      {label}
    </span>
  {/each}
</p>
