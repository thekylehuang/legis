<script lang="ts">
  import { goto } from '$app/navigation';
  import { addDays, format, startOfToday, startOfWeek, subDays } from 'date-fns';
  import Figures from '#lib/components/Figures.svelte';
  import HeatKey from '#lib/components/HeatKey.svelte';
  import Section from '#lib/components/Section.svelte';
  import SegmentedControl from '#lib/components/SegmentedControl.svelte';
  import { duration, WEEK, WEEKDAYS } from '#lib/utils/dates';
  import { level, levelCuts } from '#lib/utils/heat';

  let { perDay }: { perDay: Map<number, { seconds: number }> } = $props();

  const today = startOfToday();
  let range = $state('recent');

  const years = $derived(
    [...new Set([...perDay.keys()].map((key) => new Date(key).getFullYear()))].sort((a, b) => b - a)
  );
  const cuts = $derived(levelCuts([...perDay.values()].map((day) => day.seconds)));

  const first = $derived(range === 'recent'
      ? startOfWeek(subDays(today, 364), WEEK)
      : new Date(Number(range), 0, 1));
  const last = $derived.by(() => {
    const end = range === 'recent' ? today : new Date(Number(range), 11, 31);
    return end < today ? end : today;
  });

  const cells = $derived.by(() => {
    const result = [];
    for (let day = startOfWeek(first, WEEK); day <= last; day = addDays(day, 1)) {
      const seconds = perDay.get(+day)?.seconds ?? 0;
      result.push({ day, seconds, shade: level(seconds, cuts), outside: day < first });
    }
    return result;
  });

  /** A month is named above the first week that opens in it, unless it would be cut off. */
  const months = $derived.by(() => {
    const weeks = Math.ceil(cells.length / 7);
    const result: { week: number; name: string }[] = [];
    for (let week = 0; week < weeks; week++) {
      const { day } = cells[week * 7];
      const before = week > 0 ? cells[(week - 1) * 7].day.getMonth() : -1;
      if (day.getMonth() !== before) result.push({ week, name: format(day, 'MMM') });
    }
    return result.filter(
      ({ week }, i) => (result[i + 1]?.week ?? week + 3) - week >= 3 && weeks - week >= 2
    );
  });

  const read = $derived(cells.filter((cell) => !cell.outside && cell.seconds > 0));
  const total = $derived(read.reduce((sum, cell) => sum + cell.seconds, 0));

  function open(event: MouseEvent) {
    const { day } = (event.target as HTMLElement).dataset;
    if (day) void goto(`/calendar?day=${day}`);
  }

  function toLatest(node: HTMLElement) {
    void range;
    node.scrollLeft = node.scrollWidth;
  }
</script>

<Section title="Activity" first>
  {#snippet controls()}
    {#if years.length > 1}
      <SegmentedControl
        label="Range"
        value={range}
        onchange={(value) => (range = value)}
        options={[
          { value: 'recent', label: 'Last 12 months' },
          ...years.map((year) => ({ value: String(year), label: String(year) })),
        ]}
      />
    {/if}
  {/snippet}

  <div class="overflow-x-auto" {@attach toLatest}>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
    <div
      role="img"
      aria-label="{duration(total)} read over {read.length} days"
      onclick={open}
      class="grid min-w-[760px] auto-cols-fr grid-flow-col grid-cols-[2.25rem] grid-rows-[1.25rem_repeat(7,auto)] gap-[3px]"
    >
      {#each months as { week, name } (week)}
        <span class="row-start-1 w-0 text-micro whitespace-nowrap meta" style:grid-column={week + 2}>
          {name}
        </span>
      {/each}
      {#each ['', ...WEEKDAYS] as name, row (row)}
        <span
          class="sticky left-0 z-1 col-start-1 flex items-center bg-black text-micro leading-none shadow-[0_0_0_3px_var(--color-black)] after:absolute after:inset-y-0 after:left-full after:w-4 after:bg-linear-to-r after:from-black after:to-transparent lg:after:hidden meta"
          style:grid-row={row + 1}
        >
          {['Mon', 'Wed', 'Fri'].includes(name) ? name : ''}
        </span>
      {/each}
      {#each cells as { day, seconds, shade, outside }, index (+day)}
        {#if !outside}
          <i
            data-day={format(day, 'yyyy-MM-dd')}
            data-tip="{format(day, 'd MMM yyyy')}, {seconds ? duration(seconds) : 'nothing read'}"
            class="aspect-square cursor-pointer rounded-mark hover:outline hover:outline-bright"
            style:grid-area="{(index % 7) + 2} / {Math.floor(index / 7) + 2}"
            style:background="var(--color-heat-{shade})"
          ></i>
        {/if}
      {/each}
    </div>
  </div>
  <div class="mt-3 flex justify-between gap-4">
    <Figures items={[
        ...(years.length > 1 ? [[duration(total), 'read'] as [string, string]] : []),
        [read.length, read.length === 1 ? 'day of reading' : 'days of reading'],
      ]} />
    <HeatKey />
  </div>
</Section>
