<script lang="ts">
  import { activeNav, NAV } from '#lib/state/nav.svelte';
  import { overlay } from '#lib/state/overlay.svelte';
  import Kbd from './Kbd.svelte';
</script>

<nav
  aria-label="Main"
  data-sveltekit-preload-code="eager"
  class="group sticky top-header flex h-[calc(100dvh-var(--spacing-header))] w-48 shrink-0 flex-col gap-px border-r border-line p-3"
>
  {#each NAV as item, index (item.href)}
    <a
      href={item.href}
      aria-current={index === activeNav() ? 'page' : undefined}
      class="ctl justify-start border border-transparent px-pad text-quiet hover:text-bright aria-[current=page]:border-line-strong aria-[current=page]:bg-raised aria-[current=page]:text-bright"
    >
      <item.icon />
      {item.label}
      <span
        class="ml-auto opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:hidden"
      >
        <Kbd keys={item.keys} />
      </span>
    </a>
  {/each}

  <button
    type="button"
    onclick={() => (overlay.open = 'keys')}
    class="mt-auto ctl justify-between px-pad text-quiet hover:text-bright pointer-coarse:hidden"
  >
    shortcuts
    <Kbd keys="?" />
  </button>
</nav>
