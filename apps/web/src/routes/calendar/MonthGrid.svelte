<script lang="ts">
  import { format } from 'date-fns';
  import Cover from '#lib/components/Cover.svelte';
  import DayNumber from '#lib/components/DayNumber.svelte';
  import MonthSheet from '#lib/components/MonthSheet.svelte';
  import { duration } from '#lib/utils/dates';
  import { monthGrid, type Days } from './calendar-data';

  let {
    year,
    month,
    days,
    selected,
    filterId,
    onpick,
  }: {
    year: number;
    month: number;
    days: Days;
    selected: Date;
    filterId: number | null;
    onpick: (date: Date) => void;
  } = $props();

  // A last week that belongs wholly to the next month is left off.
  const dates = $derived.by(() => {
    const all = monthGrid(year, month);
    return all[35].getMonth() === month ? all : all.slice(0, 35);
  });

  const cells = $derived(
    dates.map((date) => {
      const record = days.get(+date);
      const all = record?.books ?? [];
      const books = filterId === null ? all : all.filter((entry) => entry.book.id === filterId);
      const seconds = books.reduce((sum, entry) => sum + entry.seconds, 0);
      return {
        date,
        books,
        seconds,
        shade: record?.shade ?? 0,
        faded: date.getMonth() !== month || (all.length > 0 && books.length === 0),
        label: `${format(date, 'EEEE, d MMMM')}, ${
          seconds ? `${duration(seconds)}, ${books.map((b) => b.book.title).join(', ')}` : 'no reading'
        }`,
      };
    })
  );
</script>

<MonthSheet days={cells}>
  {#snippet day({ date, books, seconds, shade, faded, label })}
    {const isSelected = $derived(+date === +selected)}
    <button
      type="button"
      tabindex={isSelected ? 0 : -1}
      aria-pressed={isSelected}
      aria-label={label}
      onclick={() => onpick(date)}
      class="group relative isolate flex h-12 min-w-0 flex-col justify-between p-1.5 text-left outline-none before:absolute before:inset-[3px] before:-z-1 before:rounded-ctl hover:before:bg-raised focus-visible:before:outline focus-visible:before:outline-bright aria-pressed:before:bg-raised aria-pressed:before:outline aria-pressed:before:outline-bright max-sm:items-center sm:h-26 sm:p-2.5"
    >
      <span
        class={[
          'flex justify-between meta sm:w-full',
          faded && !isSelected && 'opacity-35 group-hover:opacity-70',
        ]}
      >
        <DayNumber {date} read={seconds > 0} />
        {#if seconds}<span class="text-micro leading-5 max-sm:hidden">{duration(seconds)}</span>{/if}
      </span>

      {#if seconds}
        <span class={['flex items-end sm:-space-x-3', faded && !isSelected && 'opacity-35']}>
          <i class="size-2.5 rounded-mark sm:hidden" style:background="var(--color-heat-{shade})"></i>
          {#each books.slice(0, 2) as { book } (book.id)}
            <Cover {book} class="h-14 border-line-strong first-of-type:z-1 max-sm:hidden" />
          {/each}
          {#if books.length > 2}
            <span class="pl-4.5 text-micro max-sm:hidden meta">+{books.length - 2}</span>
          {/if}
        </span>
      {/if}
    </button>
  {/snippet}
</MonthSheet>
