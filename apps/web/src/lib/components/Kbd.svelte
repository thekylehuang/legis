<script lang="ts">
  import {
    ArrowBigUp,
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    Command,
    CornerDownLeft,
  } from '@lucide/svelte';
  import { isMac } from '#lib/state/shortcuts.svelte';

  let { keys }: { keys: string } = $props();

  // IBM Plex Mono, as shares of its size: every letter is this wide, every capital this tall.
  const SIZE = 11;
  const ADVANCE = 0.6 * SIZE;
  const CAP = 0.698 * SIZE;
  /** The few whose ink sits off the middle of their own space, and the way back, in the same shares. */
  const NUDGE: Record<string, [x: number, y: number]> = {
    K: [-0.032, 0],
    '/': [0, -0.038],
    '[': [-0.065, -0.038],
    ']': [0.065, -0.038],
  };

  const names: Record<string, string> = { Escape: 'Esc', PageUp: 'PgUp', PageDown: 'PgDn' };
  const icons: Record<string, { icon: typeof Command; label: string }> = {
    Shift: { icon: ArrowBigUp, label: 'Shift' },
    Enter: { icon: CornerDownLeft, label: 'Enter' },
    ArrowUp: { icon: ArrowUp, label: 'Up' },
    ArrowDown: { icon: ArrowDown, label: 'Down' },
    ArrowLeft: { icon: ArrowLeft, label: 'Left' },
    ArrowRight: { icon: ArrowRight, label: 'Right' },
    ...(isMac && { mod: { icon: Command, label: 'Command' } }),
  };

  /** Letters are printed as they are on a keyboard, so a capital in `keys` has to show its Shift. */
  const caps = $derived(
    keys.split(/[ +]/).flatMap((key) => {
      if (icons[key]) return [key];
      if (key === 'mod') return ['Ctrl'];
      if (key.length > 1) return [names[key] ?? key];
      return /[A-Z]/.test(key) ? ['Shift', key] : [key.toUpperCase()];
    })
  );
</script>

<!--
  Text is centred by its line, which holds room for tails that capitals don't have. So a cap is
  drawn instead: its baseline goes half a capital's height below the middle, in every browser.
-->
<span class="inline-flex gap-1 align-middle">
  {#each caps as cap, index (index)}
    {const symbol = $derived(icons[cap])}
    {const [x, y] = $derived(NUDGE[cap] ?? [0, 0])}
    <kbd
      class="inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-inner border border-line-strong px-1 text-quiet has-[.lucide]:px-0"
    >
      {#if symbol}
        <symbol.icon size={10} style="stroke-width: 2.2" role="img" aria-label={symbol.label} />
      {:else}
        <svg width={cap.length > 1 ? Math.ceil(cap.length * ADVANCE) : 8} height="16" class="block overflow-visible">
          <text
            x="50%"
            y={8 + CAP / 2 + y * SIZE}
            dx={x * SIZE}
            text-anchor="middle"
            font-size={SIZE}
            text-rendering="geometricPrecision"
            fill="currentColor">{cap}</text
          >
        </svg>
      {/if}
    </kbd>
  {/each}
</span>
