<script lang="ts">
  import { addDays, addWeeks, format, isSameWeek, startOfToday, startOfWeek } from 'date-fns';
  import Button from '#lib/components/Button.svelte';
  import Figures from '#lib/components/Figures.svelte';
  import Section from '#lib/components/Section.svelte';
  import Stepper from '#lib/components/Stepper.svelte';
  import { useShortcuts } from '#lib/state/shortcuts.svelte';
  import { duration, WEEK } from '#lib/utils/dates';
  import { swipe } from '#lib/utils/swipe';
  import Bars from './Bars.svelte';

  let { perDay }: { perDay: Map<number, { seconds: number; pages: number }> } = $props();

  const today = startOfToday();
  const thisWeek = startOfWeek(today, WEEK);

  let start = $state.raw(thisWeek);
  const isCurrent = $derived(+start >= +thisWeek);
  const isEarliest = $derived(+start <= Math.min(...perDay.keys()));

  const days = $derived(
    Array.from({ length: 7 }, (_, index) => {
      const day = addDays(start, index);
      return { day, ...(perDay.get(+day) ?? { seconds: 0, pages: 0 }) };
    })
  );
  const seconds = $derived(days.reduce((sum, day) => sum + day.seconds, 0));
  const pages = $derived(Math.round(days.reduce((sum, day) => sum + day.pages, 0)));
  /** Days that have happened, so a week in progress isn't averaged over its future. */
  const elapsed = $derived(days.filter(({ day }) => day <= today).length);

  const span = $derived.by(() => {
    const end = addDays(start, 6);
    const sameMonth = start.getMonth() === end.getMonth();
    return `${format(start, sameMonth ? 'd' : 'd MMMM')} – ${format(end, 'd MMMM yyyy')}`;
  });

  function step(by: number) {
    if (by > 0 ? isCurrent : isEarliest) return;
    start = addWeeks(start, by);
  }

  function jump(event: Event & { currentTarget: HTMLInputElement }) {
    const day = event.currentTarget.valueAsDate;
    if (day) start = startOfWeek(new Date(`${event.currentTarget.value}T00:00`), WEEK);
  }

  useShortcuts('Week', [
    { keys: ['[', 'ArrowLeft'], label: 'Previous week', run: () => step(-1) },
    { keys: [']', 'ArrowRight'], label: 'Next week', run: () => step(1) },
    { keys: 't', label: 'This week', run: () => (start = thisWeek) },
  ]);
</script>

<Section title={isCurrent ? 'This week' : `Week of ${span}`}>
  {#snippet controls()}
    <div class="flex gap-2">
      {#if !isSameWeek(start, today, WEEK)}
        <Button data-tip="This week" data-key="t" onclick={() => (start = thisWeek)}>Today</Button>
      {/if}
      <input
        type="date"
        aria-label="Go to the week of"
        value={format(start, 'yyyy-MM-dd')}
        max={format(today, 'yyyy-MM-dd')}
        onchange={jump}
        class="field max-sm:hidden"
      />
      <Stepper
        prev={{ label: 'Previous week', key: '[', disabled: isEarliest }}
        next={{ label: 'Next week', key: ']', disabled: isCurrent }}
        onstep={step}
      />
    </div>
  {/snippet}

  <div {@attach swipe(step)}>
    <Bars bars={days.map(({ day, seconds }) => ({ label: format(day, 'EEE d'), seconds }))} />
  </div>
  <Figures
    class="mt-3"
      items={[
        [duration(seconds), 'read'],
        [pages, pages === 1 ? 'page' : 'pages'],
        [duration(seconds / elapsed), 'a day', 'extra'],
      ]}
    />
</Section>
