<script lang="ts">
  import EmptyState from '#lib/components/EmptyState.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Progress from '#lib/components/Progress.svelte';
  import Section from '#lib/components/Section.svelte';
  import { library } from '#lib/state/library.svelte';
  import { shortDate } from '#lib/utils/dates';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const devices = $derived([...Map.groupBy(data.progresses, (sync) => sync.device_id)]);
  const bookOf = (md5: string) => library.all.find((book) => book.md5 === md5);
</script>

<PageHeader title="Progress syncs" />

{#if devices.length === 0}
  <EmptyState
    title="No device has synced its position"
    description="In KOReader, open Progress sync, set the custom sync server to the address below, then register."
  >
    <code class="rounded-ctl border border-line-strong px-pad py-1.5 text-bright select-all"
      >{window.location.origin}</code
    >
  </EmptyState>
{:else}
  {#each devices as [id, syncs], index (id)}
    <Section title={syncs[0].device} first={index === 0}>
      <ul class="border-t border-line">
        {#each syncs as sync (`${sync.username}-${sync.document}`)}
          {const book = $derived(bookOf(sync.document))}
          {const percent = $derived(sync.percentage * 100)}
          <li
            class="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-x-6 border-b border-rule py-3 sm:grid-cols-[minmax(0,1fr)_8rem_10rem]"
          >
            <div class="min-w-0">
              {#if book}
                <a href="/books/{book.id}" class="block truncate booklink">{book.title}</a>
              {:else}
                <p class="truncate" title={sync.document}>Unknown book</p>
              {/if}
              <p class="truncate meta">{sync.username}</p>
            </div>
            <time class="text-right max-sm:hidden meta">
              {shortDate(new Date(sync.updated_at).getTime())}
            </time>
            <div>
              <p class="text-right text-fg meta">{percent.toFixed(1)}%</p>
              <Progress value={percent} class="mt-1" />
            </div>
          </li>
        {/each}
      </ul>
    </Section>
  {/each}
{/if}
