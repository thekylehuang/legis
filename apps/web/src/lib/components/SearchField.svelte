<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { ClassValue } from 'svelte/elements';
  import { moveRow } from '#lib/utils/rows';
  import Kbd from './Kbd.svelte';

  let {
    value = $bindable(),
    label,
    class: className,
  }: { value: string; label: string; class?: ClassValue } = $props();

  let input: HTMLInputElement;

  export const focus = () => input.select();

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      if (value) value = '';
      else input.blur();
    } else if (event.key === 'ArrowDown' || event.key === 'Enter') {
      event.preventDefault();
      input.blur();
      moveRow(1);
    }
  }
</script>

<div class={['group relative flex items-center', className]}>
  <input
    bind:this={input}
    bind:value
    {onkeydown}
    type="search"
    placeholder={label}
    aria-label={label}
    enterkeyhint="search"
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    class="h-ctl w-full appearance-none rounded-none border-b border-line-strong pr-8 font-mono text-meta text-fg hover:border-quiet focus:border-fg focus:outline-none"
  />
  {#if value}
    <button
      type="button"
      aria-label="Clear search"
      onclick={() => {
        value = '';
        input.focus();
      }}
      class="absolute ctl w-ctl right-0 -mr-3 text-quiet hover:text-bright"
    >
      <X />
    </button>
  {:else}
    <span class="pointer-events-none absolute right-0 group-focus-within:hidden pointer-coarse:hidden">
      <Kbd keys="/" />
    </span>
  {/if}
</div>
