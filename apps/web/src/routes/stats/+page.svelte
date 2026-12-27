<script lang="ts">
  import EmptyState from '#lib/components/EmptyState.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Section from '#lib/components/Section.svelte';
  import StatStrip from '#lib/components/StatStrip.svelte';
  import { library } from '#lib/state/library.svelte';
  import { duration, plural } from '#lib/utils/dates';
  import Bars from './Bars.svelte';
  import Heatmap from './Heatmap.svelte';
  import { summarize } from './stats-data';
  import Week from './Week.svelte';

  const stats = $derived(summarize(library.events, library.books));
</script>

{#if library.events.length === 0}
  <PageHeader title="Stats" />
  <EmptyState
    title="Nothing to count yet"
    description="Totals and charts appear after your first sync from KOReader."
  />
{:else}
  <PageHeader title="Stats" />

  <div class="mb-10">
    <StatStrip
      items={[
        ['Read time', duration(stats.seconds)],
        ['Pages read', stats.pages.toLocaleString()],
        ['Longest day', duration(stats.longestDay), 'extra'],
        ['Most in a day', plural(stats.mostPages, 'page'), 'extra'],
      ]}
    />
  </div>

  <Heatmap perDay={stats.perDay} />
  <Week perDay={stats.perDay} />

  <div class="grid gap-x-10 lg:grid-cols-2">
    <Section title="By weekday"><Bars bars={stats.weekdays} /></Section>
    <Section title="By month"><Bars bars={stats.months} /></Section>
  </div>
{/if}
