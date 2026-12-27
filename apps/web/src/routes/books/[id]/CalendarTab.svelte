<script lang="ts">
  import type { BookWithData, PageStat } from '@legis/common';
  import {
    addDays,
    addMonths,
    differenceInCalendarMonths,
    endOfMonth,
    format,
    isSameMonth,
    startOfDay,
    startOfMonth,
    startOfWeek,
  } from 'date-fns';
  import DayNumber from '#lib/components/DayNumber.svelte';
  import Figures from '#lib/components/Figures.svelte';
  import HeadRow from '#lib/components/HeadRow.svelte';
  import MonthSheet from '#lib/components/MonthSheet.svelte';
  import Select from '#lib/components/Select.svelte';
  import Stepper from '#lib/components/Stepper.svelte';
  import { useShortcuts } from '#lib/state/shortcuts.svelte';
  import { pageSpan } from '#lib/utils/book-progress';
  import { duration, WEEK } from '#lib/utils/dates';
  import { level, levelCuts } from '#lib/utils/heat';
  import { swipe } from '#lib/utils/swipe';

  let { book }: { book: BookWithData } = $props();

  const days = $derived.by(() => {
    const byDay = new Map<number, { stats: PageStat[]; seconds: number }>();
    for (const stat of book.stats) {
      const key = startOfDay(stat.start_time).getTime();
      const day = byDay.get(key) ?? { stats: [], seconds: 0 };
      day.stats.push(stat);
      day.seconds += stat.duration;
      byDay.set(key, day);
    }
    return byDay;
  });

  const cuts = $derived(levelCuts([...days.values()].map((day) => day.seconds)));

  /** Every month from the first page read to the last; the calendar goes no further than that. */
  const months = $derived.by(() => {
    const keys = [...days.keys()];
    if (keys.length === 0) return [startOfMonth(new Date())];
    const first = startOfMonth(Math.min(...keys));
    const count = differenceInCalendarMonths(Math.max(...keys), first) + 1;
    return Array.from({ length: count }, (_, index) => addMonths(first, index));
  });

  let chosen = $state<number | null>(null);
  const index = $derived(Math.min(chosen ?? Infinity, months.length - 1));
  const month = $derived(months[index]);

  const cells = $derived.by(() => {
    const result = [];
    const last = endOfMonth(month);
    for (let day = startOfWeek(month, WEEK); day <= last || day.getDay() !== 1; day = addDays(day, 1)) {
      const read = days.get(day.getTime());
      result.push({
        day,
        read,
        span: read && pageSpan(book, read.stats),
        inMonth: isSameMonth(day, month),
      });
    }
    return result;
  });

  const inMonth = $derived(cells.filter((cell) => cell.inMonth && cell.read));
  const seconds = $derived(inMonth.reduce((sum, cell) => sum + (cell.read?.seconds ?? 0), 0));

  const step = (by: number) =>
    (chosen = Math.min(months.length - 1, Math.max(0, index + by)));

  useShortcuts('Calendar', [
    { keys: ['[', 'ArrowLeft'], label: 'Previous month', run: () => step(-1) },
    { keys: [']', 'ArrowRight'], label: 'Next month', run: () => step(1) },
  ]);
</script>

<HeadRow title={format(month, 'MMMM yyyy')}>
  {#if months.length > 1}
    <div class="flex gap-2">
      {#if months.length > 6}<Select
        label="Month"
        class="max-sm:hidden"
        value={String(index)}
        options={months
          .map((date, i) => ({ value: String(i), label: format(date, 'MMMM yyyy') }))
          .toReversed()}
        onchange={(value) => (chosen = Number(value))}
      />{/if}
      <Stepper
        prev={{ label: 'Previous month', key: '[', disabled: index === 0 }}
        next={{ label: 'Next month', key: ']', disabled: index === months.length - 1 }}
        onstep={step}
      />
    </div>
  {/if}
</HeadRow>

<div {@attach swipe(step)}>
<MonthSheet days={cells}>
  {#snippet day({ day, read, span, inMonth })}
    <div
      class={[
        'flex min-h-12 min-w-0 flex-col gap-1 p-1 meta sm:min-h-22 sm:p-2.5',
        !inMonth && '*:opacity-30',
      ]}
    >
      <span class="flex justify-between gap-1 max-sm:flex-col max-sm:items-center sm:items-center">
        <DayNumber date={day} read={Boolean(read)} />
        {#if read}
          <i
            class="size-2.5 rounded-mark"
            style:background="var(--color-heat-{level(read.seconds, cuts)})"
          ></i>
        {/if}
      </span>
      {#if read && span}
        <span class="mt-auto text-micro text-fg max-sm:hidden">
          {duration(read.seconds)}
        </span>
        <span class="truncate text-micro max-sm:hidden">
          {span.first === span.last ? `p. ${span.last}` : `p. ${span.first}–${span.last}`}
        </span>
      {/if}
    </div>
  {/snippet}
</MonthSheet>
</div>
{#if inMonth.length > 0}
  <Figures
    class="mt-3"
    items={[
      [duration(seconds), 'read'],
      [inMonth.length, inMonth.length === 1 ? 'day' : 'days'],
    ]}
  />
{:else}
  <p class="mt-3 meta">Not read this month</p>
{/if}
