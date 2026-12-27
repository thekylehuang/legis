<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { Check } from '@lucide/svelte';
  import Button from '#lib/components/Button.svelte';
  import Cover from '#lib/components/Cover.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Modal from '#lib/components/Modal.svelte';
  import Progress from '#lib/components/Progress.svelte';
  import StatStrip from '#lib/components/StatStrip.svelte';
  import Title from '#lib/components/Title.svelte';
  import { library } from '#lib/state/library.svelte';
  import { useShortcuts } from '#lib/state/shortcuts.svelte';
  import { searchParams, setSearchParams } from '#lib/state/url-params.svelte';
  import { authorOf, getBookProgress, known, pagesRead, timeLeft } from '#lib/utils/book-progress';
  import { duration, pace, shortDate } from '#lib/utils/dates';
  import AnnotationsTab from './AnnotationsTab.svelte';
  import CalendarTab from './CalendarTab.svelte';
  import CoverPicker from './CoverPicker.svelte';
  import LogTab from './LogTab.svelte';
  import ManageTab from './ManageTab.svelte';

  const TABS = ['calendar', 'annotations', 'log', 'manage'] as const;

  const book = $derived(library.get(Number(page.params.id)));
  const tab = $derived(TABS.find((name) => name === searchParams().get('tab')) ?? 'calendar');
  let pickingCover = $state(false);

  const reading = $derived.by(() => {
    if (!book) return null;
    const progress = getBookProgress(book);
    const seconds = book.stats.reduce((sum, stat) => sum + stat.duration, 0);
    const pages = pagesRead(book, book.stats);
    const days = Object.keys(book.read_per_day).length;
    return {
      ...progress,
      seconds,
      pages,
      days,
      timeLeft: timeLeft(book),
    };
  });

  const openTab = (name: (typeof TABS)[number]) =>
    setSearchParams({ tab: name === 'calendar' ? null : name });

  const toggleFinished = () => book && library.setFinished(book.id, !book.finished);

  useShortcuts('This book', [
    ...TABS.map((name, index) => ({
      keys: String(index + 1),
      label: name[0].toUpperCase() + name.slice(1),
      run: () => openTab(name),
    })),
    { keys: 'f', label: 'Finished or not', run: toggleFinished },
    { keys: 'c', label: 'Change cover', run: () => (pickingCover = true) },
    { keys: ['u', 'Escape'], label: 'Back to books', run: () => goto('/books') },
  ]);
</script>

{#if !book || !reading}
  <EmptyState title="This book isn’t in your library" description="It may have been deleted.">
    <Button onclick={() => goto('/books')}>Back to books</Button>
  </EmptyState>
{:else}
  <Title text={book.title} />

  <header class="mb-6 flex gap-4 sm:gap-7">
    <button
      type="button"
      aria-label="Change cover"
      data-tip="Change cover"
      data-key="c"
      onclick={() => (pickingCover = true)}
      class="group w-24 shrink-0 self-start sm:w-34"
    >
      <Cover {book} eager class="w-full group-hover:border-fg" />
    </button>

    <div class="flex min-w-0 flex-1 flex-col items-start">
      <h1 class="title max-sm:text-[1.5rem] max-sm:leading-tight">{book.title}</h1>
      <p class="mt-1 text-lead text-fg">{authorOf(book)}</p>
      {#if known(book.series)}<p class="mt-0.5 meta max-sm:hidden">{book.series}</p>{/if}
      {#if book.genres.length > 0}
        <p class="mt-0.5 meta max-sm:hidden">{book.genres.map((genre) => genre.name).join(', ')}</p>
      {/if}
      <p class="mt-1.5 meta">
        Last opened {shortDate(book.last_open * 1000).replace(/^[TYN]/, (c) => c.toLowerCase())}
      </p>
      <Button
        aria-pressed={Boolean(book.finished)}
        data-tip={book.finished ? 'Mark as unfinished' : undefined}
        data-key="f"
        onclick={toggleFinished}
        class="mt-auto max-sm:mt-3"
      >
        <Check class={book.finished ? 'text-green' : 'text-quiet'} />
        {book.finished ? 'Finished' : 'Mark as finished'}
      </Button>
    </div>
  </header>

  <div class={['mb-1.5 flex justify-between gap-x-4 meta', book.finished && 'max-sm:hidden']}>
    <span>
      Page <span class="text-fg">{reading.currentPage}</span> of {reading.totalPages}
    </span>
    {#if reading.timeLeft > 0}
      <span>{duration(reading.timeLeft)} left</span>
    {/if}
    <span class={['text-fg', reading.timeLeft > 0 && 'max-sm:hidden']}>{reading.percent}%</span>
  </div>
  <Progress value={reading.percent} class={['mb-5', book.finished && 'max-sm:hidden']} />

  <StatStrip
    items={[
      ['Read time', duration(reading.seconds)],
      ['Days reading', reading.days],
      ['Average day', duration(reading.days ? reading.seconds / reading.days : 0), 'extra'],
      ['Average page', pace(reading.seconds, reading.pages), 'extra'],
    ]}
  />

  <div
    role="group"
    aria-label="Sections"
    class="mt-6 mb-5 flex gap-6 overflow-x-auto border-b border-line [scrollbar-width:none]"
  >
    {#each TABS as name, index (name)}
      <button
        type="button"
        aria-pressed={tab === name}
        data-tip={name[0].toUpperCase() + name.slice(1)}
        data-key={String(index + 1)}
        onclick={() => openTab(name)}
        class={[
          'h-ctl shrink-0 border-b border-transparent font-mono text-meta text-quiet capitalize hover:text-bright aria-pressed:border-bright aria-pressed:text-bright',
          name === 'log' && tab !== 'log' && 'max-sm:hidden',
        ]}
      >
        {name}
        {#if name === 'annotations' && book.annotations.length > 0}
          <span class="ml-1 text-quiet">{book.annotations.length}</span>
        {/if}
      </button>
    {/each}
  </div>

  {#key book.id}
    {#if tab === 'calendar'}
      <CalendarTab {book} />
    {:else if tab === 'annotations'}
      <AnnotationsTab {book} />
    {:else if tab === 'log'}
      <LogTab {book} />
    {:else}
      <ManageTab {book} onchangecover={() => (pickingCover = true)} />
    {/if}
  {/key}

  <Modal bind:open={pickingCover} title="Change cover" class="sm:max-w-3xl">
    <CoverPicker {book} onpicked={() => (pickingCover = false)} />
  </Modal>
{/if}
