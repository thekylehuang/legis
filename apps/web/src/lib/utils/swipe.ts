import type { Attachment } from 'svelte/attachments';

/** Calls back with -1 or 1 on a deliberate sideways flick; vertical scrolling is untouched. */
export function swipe(onswipe: (step: -1 | 1) => void): Attachment<HTMLElement> {
  return (node) => {
    let start: Touch | null = null;
    const onstart = (event: TouchEvent) => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    };
    const onend = (event: TouchEvent) => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 2) onswipe(dx < 0 ? 1 : -1);
    };
    node.addEventListener('touchstart', onstart, { passive: true });
    node.addEventListener('touchend', onend, { passive: true });
    return () => {
      node.removeEventListener('touchstart', onstart);
      node.removeEventListener('touchend', onend);
    };
  };
}
