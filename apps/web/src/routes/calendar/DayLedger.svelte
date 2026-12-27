<script lang="ts">
  import { format, isThisYear, isToday, isYesterday } from 'date-fns';
  import Cover from '#lib/components/Cover.svelte';
  import Figures from '#lib/components/Figures.svelte';
  import HeadRow from '#lib/components/HeadRow.svelte';
  import Progress from '#lib/components/Progress.svelte';
  import Stepper from '#lib/components/Stepper.svelte';
  import { authorOf } from '#lib/utils/book-progress';
  import { clockRange, duration } from '#lib/utils/dates';
  import type { DayRecord, Session } from './calendar-data';

  let {
    date,
    record,
    prev,
    next,
    onjump,
  }: {
    date: Date;
    record: DayRecord | undefined;
    prev: number | undefined;
    next: number | undefined;
    onjump: (key: number) => void;
  } = $props();

  const DAY_MS = 24 * 60 * 60 * 1000;
  const place = (time: number) => Math.min(1, (time - +date) / DAY_MS) * 100;

  const times = ({ start, end }: Session) => clockRange(start, end);

  const side = (key: number | undefined, words: string, shortcut: string) => ({
    label: key ? `${words} (${format(key, 'd MMM')})` : `No ${words.toLowerCase()}`,
    key: shortcut,
    disabled: !key,
  });
</script>

<aside
  aria-label="Selected day"
  class="min-w-0 lg:sticky lg:top-[calc(var(--spacing-header)+1.75rem)]"
>
  <HeadRow title={format(date, isThisYear(date) ? 'EEEE d MMMM' : 'EEE d MMMM yyyy')}>
    <Stepper
      prev={side(prev, 'Earlier reading day', 'k')}
      next={side(next, 'Later reading day', 'j')}
      onstep={(by) => onjump((by < 0 ? prev : next) ?? +date)}
    />
  </HeadRow>

  {#if record && record.seconds > 0}
    <!-- The day from midnight to midnight, filled where you were reading. -->
    <div role="img" aria-label="Read at {record.sessions
        .map(times)
        .join(', ')}">
      <div
        class="relative h-5 border-x border-line-strong bg-[repeating-linear-gradient(to_right,var(--color-line)_0_1px,transparent_1px_25%)]"
      >
        <span class="absolute inset-x-0 top-1/2 h-px bg-line"></span>
        {#each record.sessions as session (session.start)}
          <span
            data-tip="{times(session)}, {duration(session.seconds)}"
            class="absolute inset-y-0 min-w-[3px] rounded-mark bg-heat-3 hover:bg-heat-4"
            style:left="{place(session.start)}%"
            style:width="{place(session.end) - place(session.start)}%"
          ></span>
        {/each}
      </div>
      <div class="mt-1 flex justify-between text-micro meta">
        {#each [0, 6, 12, 18, 24] as hour (hour)}<span>{hour}</span>{/each}
      </div>
    </div>

    <Figures
      class="mt-3"
      items={[
        [duration(record.seconds), 'read'],
        [record.pages, record.pages === 1 ? 'page' : 'pages'],
        ...(record.sessions.length === 1 ? [[times(record.sessions[0]), '', 'extra'] as const] : []),
      ]}
    />

    {#if record.sessions.length > 1}
    <ol class="mt-2 meta max-sm:hidden">
      {#each record.sessions as session (session.start)}
        <li class="flex justify-between py-0.5">
          <span class="text-fg">{times(session)}</span>
          <span>{duration(session.seconds)}</span>
        </li>
      {/each}
    </ol>
    {/if}

    <ul class="mt-4 border-t border-line">
      {#each record.books as { book, seconds, span } (book.id)}
        <li class="group relative flex gap-3 border-b border-rule py-3">
          <Cover {book} class="h-15" />
          <div class="flex min-w-0 flex-1 flex-col">
            <a href="/books/{book.id}" class="stretched truncate booklink">{book.title}</a>
            <p class="truncate meta">{authorOf(book)}</p>
            <p class="mt-auto flex justify-between meta">
              <span>
                {span.first === span.last ? `p. ${span.last}` : `p. ${span.first}–${span.last}`}
              </span>
              <span class="text-fg">
                {record.books.length > 1 ? duration(seconds) : `${span.percent}%`}
              </span>
            </p>
            <Progress value={span.percent} class="mt-1 max-sm:hidden" />
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="meta">
      {isToday(date)
        ? 'Nothing read yet today'
        : `Nothing read ${isYesterday(date) ? 'yesterday' : 'this day'}`}
    </p>
  {/if}

  {#if record && record.annotations.length > 0}
    <ul class="mt-5 flex flex-col gap-4">
      {#each record.annotations as { mark, time } (mark.id)}
        <li class="border-l border-line-strong pl-3">
          {#if mark.text}<p class="line-clamp-6 text-bright">“{mark.text}”</p>{/if}
          {#if mark.note}<p class="mt-1 text-fg">{mark.note}</p>{/if}
          <p class="mt-0.5 flex gap-x-3 text-micro meta">
            <span>{format(time, 'HH:mm')}</span>
            {#if mark.pageno}<span>p. {mark.pageno}</span>{/if}
            {#if !mark.text && !mark.note}<span>Bookmark</span>{/if}
          </p>
        </li>
      {/each}
    </ul>
  {/if}
</aside>
