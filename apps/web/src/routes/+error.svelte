<script lang="ts">
  import { page } from '$app/state';
  import EmptyState from '#lib/components/EmptyState.svelte';
</script>

{#if page.status === 404}
  <EmptyState title="Nothing at this address" description="It may have been moved or deleted.">
    <a href="/books" class="booklink">Back to your books</a>
  </EmptyState>
{:else}
  <EmptyState title="Something went wrong" description={page.error?.message} />
{/if}
