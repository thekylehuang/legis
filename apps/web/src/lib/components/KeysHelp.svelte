<script lang="ts">
  import { overlay } from '#lib/state/overlay.svelte';
  import { activeShortcuts } from '#lib/state/shortcuts.svelte';
  import Kbd from './Kbd.svelte';
  import Modal from './Modal.svelte';
</script>

<Modal
  title="Keyboard shortcuts"
  class="sm:max-w-2xl"
  bind:open={() => overlay.open === 'keys', (open) => !open && (overlay.open = null)}
>
  <div class="gap-10 sm:columns-2">
    {#each activeShortcuts().toReversed() as group (group.title)}
      <section class="mb-6 break-inside-avoid">
        <h3 class="mb-1 text-bright">{group.title}</h3>
        <dl>
          {#each group.shortcuts as { keys, label } (label)}
            <div class="flex items-center justify-between gap-4 border-t border-rule py-1.5">
              <dt class="font-mono text-meta">{label}</dt>
              <dd class="flex gap-2">
                {#each [keys].flat() as key (key)}<Kbd keys={key} />{/each}
              </dd>
            </div>
          {/each}
        </dl>
      </section>
    {/each}
  </div>
</Modal>
