<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { prefersReducedMotion, Spring } from 'svelte/motion';
  import { activeNav, NAV } from '#lib/state/nav.svelte';

  /*
   * A floating bar whose selection comes to your finger, follows it, and springs onto the nearest
   * tab when you let go. Positions are counted in tabs (0, 1, 2), so nothing is ever measured but
   * the bar itself. The behaviour is after GlassTabBar by Bilal Gürşen (MIT); the code is not.
   */
  const tabs = NAV.filter(({ href }) => href !== '/about');
  const last = tabs.length - 1;

  const FOLLOW = { stiffness: 0.28, damping: 0.75 };
  const SETTLE = { stiffness: 0.14, damping: 0.6 };
  /** How far the bar itself can be pulled past an end, in px. */
  const GIVE = 14;

  const active = $derived(activeNav() <= last ? activeNav() : -1);

  let bar: HTMLElement;
  let held = $state(false);
  // svelte-ignore state_referenced_locally
  const at = new Spring(Math.max(0, active), SETTLE);
  const pull = new Spring(0, SETTLE);

  const near = $derived(Math.round(Math.min(last, Math.max(0, at.current))));
  const lit = $derived(held ? near : active);
  /** The pill trails its target; the gap is its speed, and speed makes it longer and thinner. */
  const rush = $derived(Math.min(1, Math.abs(at.target - at.current)));

  const move = (spring: Spring<number>, to: number) =>
    spring.set(to, { instant: prefersReducedMotion.current });

  $effect(() => {
    if (!held && active >= 0) void move(at, active);
  });

  function follow(event: PointerEvent) {
    const box = bar.getBoundingClientRect();
    const raw = ((event.clientX - box.left) / box.width) * tabs.length - 0.5;
    const inside = Math.min(last, Math.max(0, raw));
    void move(at, inside);
    void move(pull, Math.tanh(raw - inside) * GIVE);
  }

  function press(event: PointerEvent) {
    if (event.button !== 0) return;
    bar.setPointerCapture(event.pointerId);
    held = true;
    Object.assign(at, FOLLOW);
    follow(event);
  }

  function release(event: PointerEvent) {
    if (!held) return;
    const chosen = Math.round(at.target);
    held = false;
    Object.assign(at, SETTLE);
    void move(pull, 0);
    if (event.type !== 'pointerup') return;
    void move(at, chosen);
    const { href } = tabs[chosen];
    if (page.url.pathname !== href) void goto(href);
    else scrollTo({ top: 0, behavior: 'smooth' });
  }
</script>

<!-- The page fades out beneath the bar, so words never run into it. -->
<div
  class="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center bg-linear-to-t from-black from-40% to-transparent pt-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] [html:has(input:focus)_&]:hidden"
>
  <nav
    aria-label="Main"
    data-sveltekit-preload-code="eager"
    class={[
      'pointer-events-auto h-tabbar rounded-full border border-line-strong bg-raised p-1 transition-[scale] duration-200 select-none [-webkit-touch-callout:none]',
      held && 'scale-[1.03]',
    ]}
    style:translate="{pull.current}px"
  >
    <!-- The finger owns the bar, so taps are answered on release; a click here is the keyboard. -->
    <div
      bind:this={bar}
      role="presentation"
      class="relative grid h-full touch-none auto-cols-[5.5rem] grid-flow-col"
      onpointerdown={press}
      onpointermove={(event) => held && follow(event)}
      onpointerup={release}
      onpointercancel={release}
      onclickcapture={(event) => event.detail > 0 && event.preventDefault()}
    >
      <span
        aria-hidden="true"
        class={[
          'absolute inset-y-0 left-0 w-22 rounded-full bg-line transition-opacity duration-150',
          lit < 0 && 'opacity-0',
        ]}
        style:transform="translateX({at.current * 100}%) scale({1 + rush * 0.16}, {1 - rush * 0.1})"
      ></span>
      {#each tabs as tab, index (tab.href)}
        <a
          href={tab.href}
          draggable="false"
          aria-current={index === active ? 'page' : undefined}
          class={[
            'relative flex flex-col items-center justify-center gap-1 rounded-full font-mono text-micro leading-none transition-colors duration-150',
            index === lit ? 'text-bright' : 'text-quiet',
          ]}
        >
          <tab.icon size={18} />
          {tab.label}
        </a>
      {/each}
    </div>
  </nav>
</div>
