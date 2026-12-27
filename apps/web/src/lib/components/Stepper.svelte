<script lang="ts">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';

  type Side = { label: string; key?: string; disabled?: boolean };

  let {
    prev,
    next,
    onstep,
  }: { prev: Side; next: Side; onstep: (step: -1 | 1) => void } = $props();
</script>

<div class="ctl-group">
  {#each [prev, next] as side, index (index)}
    <button
      type="button"
      aria-label={side.label}
      data-tip={side.label}
      data-key={side.key}
      disabled={side.disabled}
      onclick={() => onstep(index === 0 ? -1 : 1)}
      class="ctl w-ctl"
    >
      {#if index === 0}<ChevronLeft />{:else}<ChevronRight />{/if}
    </button>
  {/each}
</div>
