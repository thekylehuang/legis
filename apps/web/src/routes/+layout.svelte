<script lang="ts">
  import '../app.css';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { Moon, Search, Settings, Sun } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import Button from '#lib/components/Button.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Kbd from '#lib/components/Kbd.svelte';
  import KeysHelp from '#lib/components/KeysHelp.svelte';
  import Palette from '#lib/components/Palette.svelte';
  import Sidebar from '#lib/components/Sidebar.svelte';
  import TabBar from '#lib/components/TabBar.svelte';
  import Tips from '#lib/components/Tips.svelte';
  import Toaster from '#lib/components/Toaster.svelte';
  import { library } from '#lib/state/library.svelte';
  import { overlay } from '#lib/state/overlay.svelte';
  import { handleShortcut, useShortcuts } from '#lib/state/shortcuts.svelte';
  import { uiPrefs } from '#lib/state/ui-prefs.svelte';

  let { children }: { children: Snippet } = $props();

  void library.refresh();

  const needsLibrary = $derived(/^\/(books|calendar|stats|syncs)/.test(page.url.pathname));
  const wide = new MediaQuery('min-width: 48em');
  const openPalette = () => (overlay.open = 'palette');

  useShortcuts('Anywhere', [
    { keys: ['mod+k', '/'], label: 'Search everything', run: openPalette },
    { keys: 'g b', label: 'Books', run: () => goto('/books') },
    { keys: 'g c', label: 'Calendar', run: () => goto('/calendar') },
    { keys: 'g s', label: 'Stats', run: () => goto('/stats') },
    { keys: 'g p', label: 'Progress syncs', run: () => goto('/syncs') },
    { keys: 'g e', label: 'Settings', run: () => goto('/settings') },
    { keys: 'g a', label: 'About', run: () => goto('/about') },
    { keys: 'd', label: 'Light or dark', run: uiPrefs.toggleTheme },
    { keys: 'r', label: 'Reload library', run: library.refresh },
    { keys: '?', label: 'This list', run: () => (overlay.open = 'keys') },
  ]);
</script>

<svelte:window onkeydown={handleShortcut} />
<svelte:document
  onvisibilitychange={() => document.visibilityState === 'visible' && library.refreshIfStale()}
/>

<header
  class="sticky top-0 z-30 border-b border-line bg-black pt-[env(safe-area-inset-top)] pr-3 pl-gutter sm:px-5"
>
  <div
    class="flex h-[calc(var(--spacing-header)-1px)] items-center sm:grid sm:grid-cols-[1fr_minmax(0,22rem)_1fr]"
  >
    <a
      href="/books"
      aria-label="Legis, home"
      class="mr-auto flex h-full items-center text-[1.4375rem] leading-none font-medium tracking-[0.02em] text-bright"
    >
      LEGIS.
    </a>

    <button
      type="button"
      onclick={openPalette}
      aria-label="Search"
      class="ctl text-quiet hover:text-bright max-sm:w-ctl sm:justify-start sm:gap-2.5 sm:border sm:border-line sm:pr-1.5 sm:pl-pad sm:hover:border-line-strong"
    >
      <Search />
      <span class="mr-auto max-sm:hidden">Search</span>
      <span class="max-sm:hidden pointer-coarse:hidden"><Kbd keys="mod+k" /></span>
    </button>

    <div class="flex items-center justify-end gap-1 -mr-1 sm:-mr-2">
      <Button
        variant="subtle"
        icon
        aria-label={uiPrefs.isDark ? 'Switch to light' : 'Switch to dark'}
        data-tip={uiPrefs.isDark ? 'Switch to light' : 'Switch to dark'}
        data-key="d"
        onclick={uiPrefs.toggleTheme}
      >
        {#if uiPrefs.isDark}
          <Sun />
        {:else}
          <Moon />
        {/if}
      </Button>

      <a
        href="/settings"
        aria-label="Settings"
        data-tip="Settings"
        data-key="g e"
        class="ctl w-ctl text-quiet hover:text-bright"
      >
        {#if uiPrefs.hasAvatar}
          <img
            src={uiPrefs.avatarUrl}
            alt=""
            class="size-7 rounded-ctl border border-line-strong object-cover"
            onerror={() => (uiPrefs.hasAvatar = false)}
          />
        {:else}
          <Settings />
        {/if}
      </a>
    </div>
  </div>
</header>

<div class="sm:flex">
  {#if wide.current}<Sidebar />{/if}
  <main
    class="min-w-0 flex-1 px-gutter pt-6 pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+3rem)] sm:pt-7 sm:pb-12"
  >
    <div class="mx-auto max-w-[1080px]">
      {#if !needsLibrary || library.status === 'ready'}
        {@render children()}
      {:else if library.status === 'error'}
        <EmptyState
          title="Can’t reach the Legis server"
          description="Check that it is running and that this device is on the same network."
        >
          <Button onclick={library.refresh}>Try again</Button>
        </EmptyState>
      {:else}
        <!-- Said only if the wait is long enough to notice. -->
        <p class="animate-[late_0s_600ms_both] meta">Opening your library…</p>
      {/if}
    </div>
  </main>
</div>

{#if !wide.current}<TabBar />{/if}
<Palette />
<KeysHelp />
<Tips />
<Toaster />
