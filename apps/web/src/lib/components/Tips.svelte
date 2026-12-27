<script lang="ts">
  import Kbd from './Kbd.svelte';

  /*
   * One tooltip for the whole app. Any element opts in with `data-tip="Label"` and, if it has a
   * shortcut, `data-key="g b"`. Being a popover puts it above open dialogs.
   */
  const DELAY = 350;
  const GAP = 8;

  let tip: HTMLElement;
  let anchor: HTMLElement | null = null;
  let label = $state('');
  let key = $state('');
  let timer: ReturnType<typeof setTimeout>;
  let hiddenAt = 0;

  function show(target: HTMLElement) {
    label = target.dataset.tip ?? '';
    key = target.dataset.key ?? '';
    tip.showPopover();
    requestAnimationFrame(() => {
      const at = target.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = tip;
      const left = Math.min(at.left + (at.width - width) / 2, innerWidth - width - GAP);
      const above = at.top - height - GAP;
      tip.style.left = `${Math.max(GAP, left)}px`;
      tip.style.top = `${above < GAP ? at.bottom + GAP : above}px`;
    });
  }

  function hide() {
    clearTimeout(timer);
    if (tip.matches(':popover-open')) {
      tip.hidePopover();
      hiddenAt = performance.now();
    }
    anchor = null;
  }

  function point(event: Event) {
    const target = (event.target as Element).closest?.<HTMLElement>('[data-tip]') ?? null;
    if (target === anchor) return;
    hide();
    if (!target) return;
    if (event instanceof PointerEvent && event.pointerType !== 'mouse') return;
    if (event instanceof FocusEvent && !target.matches(':focus-visible')) return;
    anchor = target;
    // Sliding along a toolbar should not make you wait again at every button.
    const wait = performance.now() - hiddenAt < 200 ? 0 : DELAY;
    timer = setTimeout(() => target.isConnected && show(target), wait);
  }
</script>

<svelte:document
  onpointerover={point}
  onfocusin={point}
  onfocusout={hide}
  onpointerdown={hide}
  onkeydown={hide}
  onscrollcapture={hide}
/>

<div
  bind:this={tip}
  popover="manual"
  role="tooltip"
  class="pointer-events-none fixed inset-auto m-0 max-w-[calc(100vw-16px)] rounded-ctl border border-line-strong bg-black px-2 py-1 font-mono text-micro text-fg"
>
  <span class="inline-flex items-center gap-2">
    {label}
    {#if key}<Kbd keys={key} />{/if}
  </span>
</div>
