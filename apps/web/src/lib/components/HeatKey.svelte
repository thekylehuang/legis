<p class="flex items-center gap-1 max-sm:hidden meta">
  <span class="mr-1">Less</span>
  {#each [0, 1, 2, 3, 4] as shade (shade)}
    <i class="size-2.5 rounded-mark" style:background="var(--color-heat-{shade})"></i>
  {/each}
  <span class="ml-1">More</span>
</p>
