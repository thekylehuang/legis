<script lang="ts">
  import type { BookWithData, Device } from '@legis/common';
  import { endOfDay, format, startOfDay } from 'date-fns';
  import { getDevices } from '#lib/api/devices';
  import { plural } from '#lib/utils/dates';

  let { book }: { book: BookWithData } = $props();

  const BATCH = 60;

  let page = $state<number | null>(null);
  let from = $state('');
  let to = $state('');
  let shown = $state(BATCH);
  let devices = $state.raw<Device[]>([]);

  getDevices()
    .then((list) => (devices = list))
    .catch(() => {});

  const deviceIds = $derived([...new Set(book.stats.map((stat) => stat.device_id))]);
  const deviceName = (id: string) => devices.find((device) => device.id === id)?.model ?? id;

  const events = $derived.by(() => {
    const start = from ? startOfDay(`${from}T00:00`).getTime() : 0;
    const end = to ? endOfDay(`${to}T00:00`).getTime() : Infinity;
    return book.stats
      .filter((stat) => (!page || stat.page === page) && stat.start_time >= start && stat.start_time <= end)
      .sort((a, b) => b.start_time - a.start_time);
  });

  const rows = $derived(
    events.slice(0, shown).map((stat, index) => {
      const day = format(stat.start_time, 'd MMM yyyy');
      const above = events[index - 1];
      return { stat, day: above && format(above.start_time, 'd MMM yyyy') === day ? '' : day };
    })
  );

  const lasted = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

  /** Rows arrive as you scroll, so a book with ten thousand page turns opens like one with ten. */
  function more(node: HTMLElement) {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && (shown += BATCH),
      { rootMargin: '600px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }

</script>

<div class="mb-5 flex flex-wrap items-end gap-x-3 gap-y-3">
  <label class="flex flex-col gap-1 meta">
    Page
    <input type="number" min="1" inputmode="numeric" placeholder="Any" bind:value={page} class="field w-20" />
  </label>
  <label class="flex min-w-0 flex-col gap-1 meta max-sm:-order-1 max-sm:basis-[40%] max-sm:flex-1">
    From
    <input type="date" bind:value={from} max={to || undefined} class="field w-full" />
  </label>
  <label class="flex min-w-0 flex-col gap-1 meta max-sm:-order-1 max-sm:basis-[40%] max-sm:flex-1">
    To
    <input type="date" bind:value={to} min={from || undefined} class="field w-full" />
  </label>
  <span class="ml-auto self-end leading-(--spacing-ctl) meta">{plural(events.length, 'page event')}</span>
</div>

<table class="w-full text-left meta">
  <thead>
    <tr class="border-y border-line *:py-2 *:pr-4 *:font-normal *:last:pr-0">
      <th>Day</th>
      <th>Time</th>
      <th class="text-right">Page</th>
      <th class="text-right max-sm:pr-0!">Min:sec</th>
      <th class="text-right max-sm:hidden">Pages at the time</th>
      {#if deviceIds.length > 1}<th class="text-right max-sm:hidden">Device</th>{/if}
    </tr>
  </thead>
  <tbody>
    {#each rows as { stat, day } (`${stat.start_time}-${stat.page}-${stat.device_id}`)}
      <tr
        class={[
          'border-b border-rule *:py-1.5 *:pr-4 *:last:pr-0 hover:bg-raised/60',
          day && 'border-t border-t-line-strong',
        ]}
      >
        <td class="whitespace-nowrap text-bright">{day}</td>
        <td>{format(stat.start_time, 'HH:mm')}</td>
        <td class="text-right text-fg">{stat.page}</td>
        <td class="text-right text-fg max-sm:pr-0!">{lasted(stat.duration)}</td>
        <td class="text-right max-sm:hidden">{stat.total_pages}</td>
        {#if deviceIds.length > 1}
          <td class="text-right max-sm:hidden">{deviceName(stat.device_id)}</td>
        {/if}
      </tr>
    {/each}
  </tbody>
</table>
{#if shown < events.length}
  {#key shown}<div {@attach more}></div>{/key}
{/if}
{#if deviceIds.length === 1}
  <p class="mt-3 meta">All recorded on {deviceName(deviceIds[0])}.</p>
{/if}
