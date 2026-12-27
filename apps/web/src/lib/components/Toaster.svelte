<script lang="ts">
  import { notifications } from '#lib/state/notifications.svelte';
</script>

<div
  role="status"
  class="pointer-events-none fixed inset-x-0 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+1.75rem)] z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6"
>
  {#each notifications.list as { id, text, subject, failed, action } (id)}
    <div
      class={[
        'pointer-events-auto flex max-w-full items-center rounded-ctl border bg-black',
        failed ? 'border-danger' : 'border-line-strong',
      ]}
    >
      <p class={['min-w-0 truncate px-pad py-2 font-mono text-meta', failed && 'text-danger']}>
        {text}
        {#if subject}<span class="ml-1 font-serif text-body text-bright">{subject}</span>{/if}
      </p>
      {#if action}
        <button
          type="button"
          onclick={() => {
            action.run();
            notifications.dismiss(id);
          }}
          class="ctl rounded-l-none border-l border-line-strong px-pad text-fg hover:text-bright"
        >
          {action.label}
        </button>
      {/if}
    </div>
  {/each}
</div>
