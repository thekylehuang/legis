import { untrack } from 'svelte';

export type Shortcut = {
  /** `b`, `g b` (one after the other), `mod+k`, or several of these. */
  keys: string | string[];
  label: string;
  /** Return `false` to let the browser handle the key as usual. */
  run: (event: KeyboardEvent) => unknown;
};
export type ShortcutGroup = { title: string; shortcuts: Shortcut[] };

const SEQUENCE_MS = 900;
export const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

let groups = $state.raw<ShortcutGroup[]>([]);
let prefix = '';
let prefixAt = 0;

/** What is active on the current page. The help sheet prints this, so it cannot go stale. */
export const activeShortcuts = () => groups;

/** Registers shortcuts for as long as the calling component is mounted. */
export function useShortcuts(title: string, shortcuts: Shortcut[]) {
  $effect(() => {
    const group = { title, shortcuts };
    untrack(() => (groups = [...groups, group]));
    return () => (groups = groups.filter((other) => other !== group));
  });
}

function nameOf(event: KeyboardEvent) {
  const key = event.key.length === 1 && !event.shiftKey ? event.key.toLowerCase() : event.key;
  return event.metaKey || event.ctrlKey ? `mod+${key.toLowerCase()}` : key;
}

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    target.matches('input:not([type=checkbox]), select, textarea, [contenteditable]')
  );
}

export function handleShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.altKey || event.isComposing) return;
  if (document.querySelector('dialog[open]')) return;

  const key = nameOf(event);
  if (isTyping(event.target) && !key.startsWith('mod+')) return;

  const sequence = event.timeStamp - prefixAt < SEQUENCE_MS ? `${prefix} ${key}` : '';
  prefix = '';

  // Newest group first, so a page can take over a key the shell also uses.
  const all = groups.toReversed().flatMap((group) => group.shortcuts);
  const find = (name: string) => all.find(({ keys }) => [keys].flat().includes(name));
  const match = (sequence && find(sequence)) || find(key);

  if (match) {
    if (match.run(event) !== false) event.preventDefault();
  } else if (all.some(({ keys }) => [keys].flat().some((name) => name.startsWith(`${key} `)))) {
    prefix = key;
    prefixAt = event.timeStamp;
  }
}
