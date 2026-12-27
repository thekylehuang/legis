<script lang="ts">
  import { Copy } from '@lucide/svelte';
  import type { Annotation, AnnotationType, BookWithData } from '@legis/common';
  import { format } from 'date-fns';
  import Button from '#lib/components/Button.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import SearchField from '#lib/components/SearchField.svelte';
  import Select from '#lib/components/Select.svelte';
  import { notifications } from '#lib/state/notifications.svelte';
  import { useShortcuts } from '#lib/state/shortcuts.svelte';
  import { searchParams, setSearchParams } from '#lib/state/url-params.svelte';
  import { authorOf } from '#lib/utils/book-progress';
  import { plural } from '#lib/utils/dates';
  import { currentRowId, moveRow, moveRowIfFocused } from '#lib/utils/rows';

  let { book }: { book: BookWithData } = $props();

  const TYPES: AnnotationType[] = ['highlight', 'note', 'bookmark'];
  const SORTS = [
    { value: 'newest', label: 'Newest' },
    { value: 'oldest', label: 'Oldest' },
    { value: 'page-asc', label: 'First page first' },
    { value: 'page-desc', label: 'Last page first' },
  ] as const;
  const GROUPS = [
    { value: 'none', label: 'Ungrouped' },
    { value: 'chapter', label: 'By chapter' },
    { value: 'type', label: 'By type' },
  ] as const;

  /** KOReader's highlight colours, for the rule beside a passage. Gray, its default, stays a plain rule. */
  const INK: Record<string, string> = {
    red: '#e5534b',
    orange: '#e0823d',
    yellow: '#d4b106',
    green: '#3fa34d',
    olive: '#8a9a3b',
    cyan: '#3aa6b9',
    blue: '#4a86e8',
    purple: '#9a6dd7',
  };

  let search: SearchField | undefined = $state();

  const params = $derived(searchParams());
  const query = $derived(params.get('search') ?? '');
  const sortBy = $derived(SORTS.find((s) => s.value === params.get('sortBy'))?.value ?? 'newest');
  const groupBy = $derived(GROUPS.find((g) => g.value === params.get('groupBy'))?.value ?? 'none');
  const showDeleted = $derived(params.get('showDeleted') === 'true');
  const types = $derived(
    TYPES.filter((type) => (params.get('types') ?? TYPES.join()).split(',').includes(type))
  );

  const isDeleted = (mark: Annotation) => Boolean(mark.deleted_at || mark.deleted);

  const counts = $derived(
    TYPES.map((type) => ({
      type,
      count: book.annotations.filter((m) => m.annotation_type === type && !isDeleted(m)).length,
    })).filter(({ count }) => count > 0)
  );
  const deletedCount = $derived(book.annotations.filter(isDeleted).length);

  const visible = $derived.by(() => {
    const text = query.trim().toLowerCase();
    const time = (mark: Annotation) => new Date(mark.datetime).getTime();
    const page = (mark: Annotation) => mark.pageno ?? 0;
    return book.annotations
      .filter(
        (mark) =>
          types.includes(mark.annotation_type) &&
          (showDeleted || !isDeleted(mark)) &&
          `${mark.text} ${mark.note} ${mark.chapter}`.toLowerCase().includes(text)
      )
      .sort((a, b) => {
        if (sortBy === 'newest') return time(b) - time(a);
        if (sortBy === 'oldest') return time(a) - time(b);
        return sortBy === 'page-asc' ? page(a) - page(b) : page(b) - page(a);
      });
  });

  const groups = $derived(
    Map.groupBy(visible, (mark) => {
      if (groupBy === 'chapter') return mark.chapter || 'No chapter';
      return groupBy === 'type' ? `${mark.annotation_type}s` : '';
    })
  );

  function toggleType(type: AnnotationType) {
    const next = TYPES.filter((other) => types.includes(other) !== (other === type));
    setSearchParams({ types: next.length === TYPES.length ? null : next.join() || 'none' });
  }

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      notifications.show({ text: done });
    } catch {
      notifications.error('This browser only allows copying over https');
    }
  }

  const copyOne = (mark: Annotation) =>
    copy([mark.text, mark.note].filter(Boolean).join('\n\n'), 'Copied');

  function copyAll() {
    const lines = visible.map((mark) => {
      const where = [mark.pageno && `p. ${mark.pageno}`, mark.chapter].filter(Boolean).join(', ');
      const quote = mark.text ? `> ${mark.text.replaceAll('\n', '\n> ')}` : '';
      return [quote, mark.note, where && `(${where})`].filter(Boolean).join('\n\n');
    });
    const text = [`# ${book.title}`, authorOf(book), ...lines].join('\n\n');
    void copy(text, `Copied ${plural(visible.length, 'annotation')} as Markdown`);
  }

  useShortcuts('Annotations', [
    { keys: '/', label: 'Search annotations', run: () => search?.focus() },
    { keys: 'j', label: 'Next passage', run: () => moveRow(1) },
    { keys: 'k', label: 'Previous passage', run: () => moveRow(-1) },
    {
      keys: ['ArrowDown', 'ArrowUp'],
      label: 'Move by passage',
      run: ({ key }) => moveRowIfFocused(key === 'ArrowDown' ? 1 : -1),
    },
    {
      keys: 'y',
      label: 'Copy passage',
      run: () => {
        const mark = visible.find((other) => other.id === currentRowId());
        return mark ? copyOne(mark) : false;
      },
    },
    { keys: 'Y', label: 'Copy all as Markdown', run: copyAll },
  ]);
</script>

{#if book.annotations.length === 0}
  <EmptyState
    title="Nothing marked in this book"
    description="Highlights, notes and bookmarks you make in KOReader arrive with the next sync."
  />
{:else}
  <!-- A phone gets the toolbar once there is enough here to look through. -->
  <div
    class={[
      'mb-2 flex items-center gap-x-2 gap-y-3',
      book.annotations.length <= 8 && !query && 'max-sm:hidden',
    ]}
  >
    <SearchField
      bind:this={search}
      bind:value={() => query, (search) => setSearchParams({ search })}
      label="Search annotations"
      class="max-sm:flex-1 sm:mr-auto sm:w-72"
    />
    {#if book.annotations.length > 1}
      <Select
        label="Order"
        class="max-sm:hidden"
        value={sortBy}
        options={[...SORTS]}
        onchange={(value) => setSearchParams({ sortBy: value === 'newest' ? null : value })}
      />
      <Select
        label="Grouping"
        class="max-sm:hidden"
        value={groupBy}
        options={[...GROUPS]}
        onchange={(value) => setSearchParams({ groupBy: value === 'none' ? null : value })}
      />
    {/if}
    <Button
      icon
      aria-label="Copy all as Markdown"
      data-tip="Copy all as Markdown"
      data-key="Y"
      disabled={visible.length === 0}
      onclick={copyAll}
    >
      <Copy />
    </Button>
  </div>

  {#if counts.length > 1 || deletedCount > 0}
    <div class="mb-2 flex flex-wrap gap-x-5">
      {#each counts as { type, count } (type)}
        {@render filter(plural(count, type), types.includes(type), () => toggleType(type))}
      {/each}
      {#if deletedCount > 0}
        {@render filter(`${deletedCount} deleted`, showDeleted, () =>
          setSearchParams({ showDeleted: showDeleted ? null : 'true' })
        )}
      {/if}
    </div>
  {/if}

  {#each groups as [name, marks] (name)}
    {#if name}
      <h2 class="mt-7 border-b border-line pb-2 heading first-letter:capitalize">
        {name} <span class="ml-1 meta">{marks.length}</span>
      </h2>
    {/if}
    <ul>
      {#each marks as mark (mark.id)}
        <li
          data-row={mark.id}
          tabindex="-1"
          class={[
            'group border-b border-rule py-3.5 focus-visible:-outline-offset-1 sm:flex sm:items-baseline sm:gap-x-6',
            isDeleted(mark) && 'opacity-50',
          ]}
        >
          <div
            class={['min-w-0 flex-1', INK[mark.color ?? ''] && 'border-l-2 pl-4']}
            style:border-color={INK[mark.color ?? '']}
          >
            {#if mark.text}
              <!-- The opening quote hangs in the margin, so the words line up with the page. -->
              <blockquote
                class="max-w-[64ch] text-lead text-bright before:-ml-[0.45em] before:content-['“'] after:content-['”']"
              >{mark.text}</blockquote>
            {/if}
            {#if mark.note}<p class="mt-1 max-w-[64ch] text-fg">{mark.note}</p>{/if}
            {#if !mark.text && !mark.note}<p class="text-fg capitalize">{mark.annotation_type}</p>{/if}
          </div>
          <p class="flex items-baseline gap-x-4 meta max-sm:mt-1">
            {#if isDeleted(mark)}<span class="text-danger">Deleted on device</span>{/if}
            {#if mark.text || mark.note}
              <Button
                variant="subtle"
                icon
                aria-label="Copy passage"
                data-tip="Copy"
                data-key="y"
                onclick={() => copyOne(mark)}
                class="-my-2 self-center group-focus-within:opacity-100 group-hover:opacity-100 max-sm:hidden pointer-fine:opacity-0"
              >
                <Copy />
              </Button>
            {/if}
            {#if mark.chapter}<span class="max-w-[24ch] truncate max-sm:hidden">{mark.chapter}</span>{/if}
            {#if mark.pageno}<span class="sm:min-w-[7ch] sm:text-right">p. {mark.pageno}</span>{/if}
            <time class="sm:min-w-[18ch] sm:text-right">
              {format(new Date(mark.datetime), 'd MMM yyyy')}<span class="max-sm:hidden"
                >, {format(new Date(mark.datetime), 'HH:mm')}</span
              >
            </time>
          </p>
        </li>
      {/each}
    </ul>
  {:else}
    <EmptyState title="No annotation matches" description="Try another word or turn a filter back on.">
      <Button onclick={() => setSearchParams({ search: null, types: null })}>Clear filters</Button>
    </EmptyState>
  {/each}
{/if}

{#snippet filter(label: string, on: boolean, toggle: () => void)}
  <button
    type="button"
    aria-pressed={on}
    onclick={toggle}
    class="group/filter ctl text-quiet hover:text-bright aria-pressed:text-fg"
  >
    <i class="size-2.5 rounded-mark border border-line-strong group-aria-pressed/filter:border-fg group-aria-pressed/filter:bg-fg"
    ></i>
    {label}
  </button>
{/snippet}
