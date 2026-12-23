<script lang="ts">
  import { page } from '$app/state';
  import Search from '#lib/components/Search.svelte';

  const lost = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{lost ? 'No such street' : 'Something broke'} | Dug Up Again</title>
</svelte:head>

<section>
  <h1>{lost ? "There's nothing at this address" : 'Something broke'}</h1>
  <p>
    {#if lost}
      Either the link's wrong, or it's a street with no roadworks on record since July 2020. Lucky
      them.
    {:else}
      The page fell over while loading. Try again in a minute.
    {/if}
  </p>
  <Search large />
</section>

<style>
  section {
    max-width: var(--measure);
    padding-block: var(--space-6);
  }

  h1 {
    font-size: var(--step-4);
    font-stretch: var(--narrow);
    font-weight: 750;
  }
</style>
