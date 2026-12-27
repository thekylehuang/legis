<script lang="ts">
  import { format, startOfToday } from 'date-fns';
  import { duration } from '#lib/utils/dates';
  import { monthGrid, summarizeMonth, type Days } from './calendar-data';

  let {
    year,
    days,
    onpickmonth,
    onpickday,
  }: {
    year: number;
    days: Days;
    onpickmonth: (month: number) => void;
    onpickday: (date: Date) => void;
  } = $props();

  const today = +startOfToday();

  const plates = $derived(
    Array.from({ length: 12 }, (_, month) => ({
      month,
      name: format(new Date(year, month, 1), 'MMMM'),
      seconds: summarizeMonth(days, year, month).seconds,
      cells: monthGrid(year, month).map((date) => ({
        key: +date,
        inMonth: date.getMonth() === month,
        day: days.get(+date),
      })),
    }))
  );

  /** Empty months step back, and on a phone step out. */
  const anyReading = $derived(plates.some((plate) => plate.seconds > 0));

  function tip(key: number, seconds: number | undefined) {
    return `${format(key, 'EEE d MMM')}, ${seconds ? duration(seconds) : 'nothing read'}`;
  }

  // One listener for 365 days. The month name is the keyboard's way in.
  function onclick(event: MouseEvent) {
    const { day } = (event.target as HTMLElement).dataset;
    if (!day) return;
    event.stopPropagation();
    onpickday(new Date(Number(day)));
  }
</script>

<div class="frame">
<div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
  {#each plates as { month, name, seconds, cells } (month)}
    <section
      class={[
        'relative p-3 pb-2 hover:bg-raised/50 sm:p-4',
        !seconds && anyReading && 'max-sm:hidden',
      ]}
    >
      <h2 class="mb-2.5 flex items-baseline justify-between gap-2">
        <button
          type="button"
          onclick={() => onpickmonth(month)}
          class={['stretched outline-none focus-visible:after:outline focus-visible:after:-outline-offset-1 focus-visible:after:outline-bright', seconds ? 'text-bright' : 'text-quiet']}
        >
          {name}
        </button>
        <span class="text-micro meta">{seconds ? duration(seconds) : ''}</span>
      </h2>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="grid grid-cols-7 gap-[3px]" {onclick}>
        {#each cells as { key, inMonth, day }, slot (slot)}
          <!-- Too small for a thumb, so on touch the whole plate is the target. -->
          <i
            data-day={inMonth ? key : undefined}
            data-tip={inMonth && key <= today ? tip(key, day?.seconds) : undefined}
            class={[
              'aspect-square rounded-mark',
              inMonth &&
                'hover:outline hover:outline-bright pointer-fine:relative pointer-fine:z-1 pointer-fine:cursor-pointer',
            ]}
            style:background={inMonth
              ? key > today
                ? 'var(--color-rule)'
                : `var(--color-heat-${day?.shade ?? 0})`
              : undefined}
            style:opacity={inMonth && key > today ? 0.5 : undefined}
          ></i>
        {/each}
      </div>
    </section>
  {/each}
</div>
</div>
