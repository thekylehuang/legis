<script lang="ts">
  import { isToday } from 'date-fns';

  let { date, read }: { date: Date; read: boolean } = $props();
</script>

<span
  class={[
    isToday(date)
      ? '-mx-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-inner bg-fg px-0.5 text-black'
      : read && 'text-fg',
  ]}>{date.getDate()}</span
>
