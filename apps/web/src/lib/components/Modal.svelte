<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import Button from './Button.svelte';

  let {
    open = $bindable(false),
    title,
    class: className = 'sm:max-w-lg',
    children,
  }: { open?: boolean; title: string; class?: ClassValue; children: Snippet } = $props();

  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open) dialog.showModal();
    else dialog.close();
  });
</script>

<!-- A sheet from the bottom edge on phones, a centred box above that. -->
<dialog
  bind:this={dialog}
  aria-label={title}
  onclose={() => (open = false)}
  onclick={(event) => event.target === dialog && (open = false)}
  class={[
    'mt-auto max-h-[85dvh] w-full max-w-none overscroll-contain rounded-panel border border-line-strong bg-black text-fg backdrop:bg-black/70 max-sm:border-x-0 max-sm:rounded-b-none max-sm:border-b-0 sm:m-auto',
    className,
  ]}
>
  {#if open}
    <div
      class="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-black py-2 pr-2 pl-5"
    >
      <h2 class="heading">{title}</h2>
      <Button variant="subtle" icon aria-label="Close" onclick={() => (open = false)}>
        <X />
      </Button>
    </div>
    <div class="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{@render children()}</div>
  {/if}
</dialog>
