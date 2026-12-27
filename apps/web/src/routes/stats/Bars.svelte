<script lang="ts">
  import { duration, shortDuration } from '#lib/utils/dates';
  import type { Bar } from './stats-data';

  let { bars }: { bars: Bar[] } = $props();

  const max = $derived(Math.max(1, ...bars.map((bar) => bar.seconds)));
  const long = $derived(bars.length > 7);
</script>

<!--
  Each bar carries its own value, so there is no axis to read across to; the tallest is lit and the
  rest step back. A row too long for the screen scrolls, and `rtl` on the scroller starts it at the
  latest bar with no script.
-->
<div class="overflow-x-auto pb-1" dir={long ? 'rtl' : undefined}>
  <ol class="flex w-max min-w-full" dir="ltr">
    {#each bars as { label, title, seconds } (title ?? label)}
      <li
        data-tip="{title ?? label}, {duration(seconds)}"
        class="group min-w-11 flex-1 text-center text-micro whitespace-nowrap meta max-sm:tracking-tighter"
      >
        <span class="flex h-36 flex-col items-center justify-end border-b border-line-strong">
          <span class={['mb-1', seconds > 0 && 'text-fg']}>
            {seconds > 0 ? shortDuration(seconds) : '–'}
          </span>
          <span
            class={[
              'w-4/5 max-w-14 rounded-t-mark group-hover:bg-heat-3',
              seconds === max ? 'bg-heat-4' : 'bg-heat-2',
            ]}
            style:height="{(seconds / max) * 84}%"
          ></span>
        </span>
        <span class="mt-1.5 block">{label}</span>
      </li>
    {/each}
  </ol>
</div>
