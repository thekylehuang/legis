<script lang="ts">
  import { goto } from '$app/navigation';
  import type { BookWithData } from '@legis/common';
  import Button from '#lib/components/Button.svelte';
  import Modal from '#lib/components/Modal.svelte';
  import SettingRow from '#lib/components/SettingRow.svelte';
  import Switch from '#lib/components/Switch.svelte';
  import { library } from '#lib/state/library.svelte';
  import { notifications } from '#lib/state/notifications.svelte';

  let { book, onchangecover }: { book: BookWithData; onchangecover: () => void } = $props();

  let typed = $state<number | null | undefined>(undefined);
  let confirming = $state(false);

  const saved = $derived(book.reference_pages || null);
  const dirty = $derived(typed !== undefined && (typed || null) !== saved);

  function savePages(event: SubmitEvent) {
    event.preventDefault();
    if (dirty) void library.setReferencePages(book.id, Math.max(0, Math.round(typed ?? 0)));
    typed = undefined;
  }

  function setHidden(hidden: boolean) {
    void library.setHidden(book.id, hidden);
    if (!hidden) return;
    notifications.show({
      text: 'Hidden',
      subject: book.title,
      action: { label: 'Undo', run: () => library.setHidden(book.id, false) },
    });
  }

  function remove() {
    const { id, title } = book;
    confirming = false;
    void goto('/books');
    void library.delete(id);
    notifications.show({ text: 'Deleted', subject: title });
  }
</script>

<div class="-mt-4 max-w-2xl divide-y divide-rule">
  <SettingRow
    label="Reference pages"
    note="KOReader counts screens, so its totals shift with font size. Enter the printed page count and Legis converts everything to it."
  >
    <form onsubmit={savePages} class="flex gap-2">
      <input
        type="number"
        min="0"
        inputmode="numeric"
        aria-label="Reference pages"
        placeholder="None"
        bind:value={() => (typed === undefined ? saved : typed), (value) => (typed = value)}
        class="field w-24"
      />
      <Button type="submit" disabled={!dirty}>Save</Button>
    </form>
  </SettingRow>

  <SettingRow label="Cover" note="Find one on Open Library or use an image of your own.">
    <Button onclick={onchangecover}>Change</Button>
  </SettingRow>

  <SettingRow label="Hide this book" note="Leaves the book list, calendar and stats until you show it again.">
    <Switch label="Hide this book" checked={Boolean(book.soft_deleted)} onchange={setHidden} />
  </SettingRow>

  <SettingRow label="Delete this book" note="Removes the book with its reading history and annotations.">
    <Button variant="danger" onclick={() => (confirming = true)}>Delete</Button>
  </SettingRow>
</div>

<Modal bind:open={confirming} title="Delete this book?">
  <p>
    <span class="text-bright">{book.title}</span>, its reading history and its annotations will be
    removed from Legis. This can’t be undone. The file on your reader isn’t touched.
  </p>
  <div class="mt-6 flex justify-end gap-2">
    <Button onclick={() => (confirming = false)}>Keep book</Button>
    <Button variant="danger" onclick={remove}>Delete book</Button>
  </div>
</Modal>
