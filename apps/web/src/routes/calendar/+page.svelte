<script lang="ts">
  import { page } from '$app/state';
  import { X } from '@lucide/svelte';
  import { addDays, addMonths, format, isSameMonth, startOfToday } from 'date-fns';
  import Button from '#lib/components/Button.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Figures from '#lib/components/Figures.svelte';
  import HeadRow from '#lib/components/HeadRow.svelte';
  import HeatKey from '#lib/components/HeatKey.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SegmentedControl from '#lib/components/SegmentedControl.svelte';
  import Stepper from '#lib/components/Stepper.svelte';
  import Title from '#lib/components/Title.svelte';
  import { library } from '#lib/state/library.svelte';
  import { useShortcuts } from '#lib/state/shortcuts.svelte';
  import { duration } from '#lib/utils/dates';
  import { swipe } from '#lib/utils/swipe';
  import {
    adjacentReadingDays,
    buildDays,
    defaultDay,
    readingDays,
    summarizeMonth,
    summarizeYear,
  } from './calendar-data';
  import DayLedger from './DayLedger.svelte';
  import MonthGrid from './MonthGrid.svelte';
  import PeriodBooks from './PeriodBooks.svelte';
  import YearAlmanac from './YearAlmanac.svelte';
  import type { Snapshot } from './$types';

  type View = 'month' | 'year';

  // `/calendar?day=2026-12-25` opens on that day; the stats heatmap links here with it.
  const linked = page.url.searchParams.get('day');
  const linkedDay = linked ? new Date(`${linked}T00:00`) : null;
  const opening = linkedDay && !Number.isNaN(+linkedDay) ? linkedDay : startOfToday();

  let view = $state<View>('month');
  let year = $state(opening.getFullYear());
  let month = $state(opening.getMonth());
  let picked = $state.raw<Date | null>(linkedDay ? opening : null);
  let filterId = $state<number | null>(null);

  const allDays = $derived(buildDays(library.books));
  const filteredBook = $derived(
    filterId === null ? undefined : library.books.find((book) => book.id === filterId)
  );
  const days = $derived(filteredBook ? buildDays([filteredBook], allDays) : allDays);
  const keys = $derived(readingDays(days));

  const anchor = $derived(new Date(year, month, 1));
  const selected = $derived(
    picked && isSameMonth(picked, anchor) ? picked : defaultDay(days, year, month)
  );
  const adjacent = $derived(adjacentReadingDays(keys, +selected));

  const summarizeIn = $derived((source: typeof days) =>
    view === 'month' ? summarizeMonth(source, year, month) : summarizeYear(source, year)
  );
  const summary = $derived(summarizeIn(days));
  const booksInPeriod = $derived(filteredBook ? summarizeIn(allDays).books : summary.books);
  const heading = $derived(view === 'month' ? format(anchor, 'MMMM yyyy') : String(year));

  function pick(day: Date) {
    year = day.getFullYear();
    month = day.getMonth();
    picked = day;
    view = 'month';
  }

  function step(by: number) {
    if (view === 'year') {
      year += by;
      return;
    }
    const next = addMonths(anchor, by);
    year = next.getFullYear();
    month = next.getMonth();
    picked = null;
  }

  const MOVES: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

  function onarrow({ key }: KeyboardEvent) {
    if (view === 'month') pick(addDays(selected, MOVES[key]));
    else if (Math.abs(MOVES[key]) === 1) step(MOVES[key]);
    else return false;
  }

  useShortcuts('Calendar', [
    { keys: ['ArrowLeft', 'ArrowRight'], label: 'Day by day', run: onarrow },
    { keys: ['ArrowUp', 'ArrowDown'], label: 'Week by week', run: onarrow },
    { keys: ['[', 'PageUp'], label: 'Previous month or year', run: () => step(-1) },
    { keys: [']', 'PageDown'], label: 'Next month or year', run: () => step(1) },
    { keys: 'k', label: 'Previous reading day', run: () => adjacent.prev && pick(new Date(adjacent.prev)) },
    { keys: 'j', label: 'Next reading day', run: () => adjacent.next && pick(new Date(adjacent.next)) },
    { keys: 't', label: 'Today', run: () => pick(startOfToday()) },
    { keys: 'm', label: 'Month view', run: () => (view = 'month') },
    { keys: 'y', label: 'Year view', run: () => (view = 'year') },
    { keys: 'Escape', label: 'Clear book filter', run: () => (filterId = null) },
  ]);

  // Opening a book and coming back should not lose your place.
  export const snapshot: Snapshot = {
    capture: () => ({ view, year, month, picked: picked && +picked, filterId }),
    restore: (saved) => {
      ({ view, year, month, filterId } = saved);
      picked = saved.picked && new Date(saved.picked);
    },
  };
</script>

{#if allDays.size === 0}
  <PageHeader title="Calendar" />
  <EmptyState
    title="No reading history yet"
    description="Each day you read fills in here after a sync from KOReader."
  />
{:else}
  <Title text={heading} />

  <HeadRow title={heading} level={1}>
    <div class="flex gap-2 max-sm:w-full max-sm:justify-between">
      <SegmentedControl
        label="Calendar view"
        value={view}
        onchange={(next: View) => (view = next)}
        options={[
          { value: 'month', label: 'Month' },
          { value: 'year', label: 'Year' },
        ]}
      />
      <Stepper
        prev={{ label: view === 'month' ? 'Previous month' : 'Previous year', key: '[' }}
        next={{ label: view === 'month' ? 'Next month' : 'Next year', key: ']' }}
        onstep={step}
      />
    </div>
  </HeadRow>

  {#snippet caption()}
    <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
      {#if summary.days > 0}
        <Figures
          items={[
            [duration(summary.seconds), 'read'],
            [summary.pages.toLocaleString(), summary.pages === 1 ? 'page' : 'pages', 'extra'],
            [summary.days, summary.days === 1 ? 'day' : 'days'],
            ...(summary.streak > 1 ? [[summary.streak, 'in a row', 'extra'] as [number, string, 'extra']] : []),
          ]}
        />
      {:else}
        <p class="meta">Nothing read in {heading}</p>
        {#if keys.length > 0}
          <Button onclick={() => pick(new Date(keys.at(-1)!))}>
            Go to {format(keys.at(-1)!, 'd MMMM yyyy')}
          </Button>
        {/if}
      {/if}
      {#if filteredBook}
        <Button
          onclick={() => (filterId = null)}
          aria-label="Stop filtering by {filteredBook.title}"
>
          <span class="max-w-[28ch] truncate">{filteredBook.title}</span>
          <X />
        </Button>
      {/if}
      {#if view === 'year'}<span class="ml-auto"><HeatKey /></span>{/if}
    </div>
  {/snippet}


  {#if view === 'month'}
    <div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_296px]">
      <div {@attach swipe(step)}>
        <MonthGrid {year} {month} days={allDays} {selected} {filterId} onpick={pick} />
        {@render caption()}
      </div>
      <DayLedger
        date={selected}
        record={days.get(+selected)}
        prev={adjacent.prev}
        next={adjacent.next}
        onjump={(key) => pick(new Date(key))}
      />
    </div>
  {:else}
    <YearAlmanac
      {year}
      {days}
      onpickmonth={(index) => {
        month = index;
        picked = null;
        view = 'month';
      }}
      onpickday={pick}
    />
    {@render caption()}
  {/if}

  <!-- One book in a month would only repeat the line above. -->
  {#if view === 'year' || booksInPeriod.length > 1}
  <PeriodBooks
    heading="Books in {view === 'month' ? format(anchor, 'MMMM') : year}"
    books={booksInPeriod}
    {filterId}
    onfilter={(id) => (filterId = id)}
  />
  {/if}
{/if}
