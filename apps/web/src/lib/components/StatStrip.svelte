<script lang="ts">
  let { items }: { items: [label: string, value: string | number, extra?: 'extra'][] } = $props();
</script>

<!-- Every cell draws its own top and left rule; the clip hides those on the outer edge. -->
<dl class="overflow-clip border-y border-line">
  <div class="-mt-px -ml-4 grid grid-cols-2 md:grid-cols-4">
    {#each items as [label, value, extra] (label)}
      <div class={['-ml-px border-t border-l border-rule px-4 py-3', extra && 'max-sm:hidden']}>
        <dt class="meta">{label}</dt>
        <dd class="mt-0.5 text-heading whitespace-nowrap text-bright lining-nums">{value}</dd>
      </div>
    {/each}
  </div>
</dl>
