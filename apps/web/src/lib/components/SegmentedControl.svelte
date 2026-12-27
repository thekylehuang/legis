<script lang="ts" generics="T extends string">
  import type { Component } from 'svelte';

  let {
    value,
    options,
    label,
    onchange,
  }: {
    value: T;
    options: { value: T; label: string; icon?: Component }[];
    label: string;
    onchange: (value: T) => void;
  } = $props();
</script>

<div role="group" aria-label={label} class="ctl-group">
  {#each options as option (option.value)}
    <button
      type="button"
      aria-pressed={value === option.value}
      aria-label={option.label}
      data-tip={option.icon ? option.label : undefined}
      onclick={() => onchange(option.value)}
      class={['ctl', option.icon ? 'w-ctl' : 'px-pad']}
    >
      {#if option.icon}<option.icon />{:else}{option.label}{/if}
    </button>
  {/each}
</div>
