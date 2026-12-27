<script lang="ts" generics="T extends string">
  import { ChevronDown } from '@lucide/svelte';
  import type { ClassValue } from 'svelte/elements';

  let {
    value,
    options,
    label,
    class: className,
    onchange,
  }: {
    value: T;
    options: { value: T; label: string }[];
    label: string;
    class?: ClassValue;
    onchange: (value: T) => void;
  } = $props();
</script>

<!-- A real select: type-ahead, arrow keys and the phone's own picker come with it. -->
<span class={['relative inline-flex', className]}>
  <select
    aria-label={label}
    {value}
    onchange={(event) => onchange(event.currentTarget.value as T)}
    class="field w-full pr-9"
  >
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
  <ChevronDown
    size={14}
    class="pointer-events-none absolute top-1/2 right-(--spacing-pad) -translate-y-1/2 text-quiet"
  />
</span>
