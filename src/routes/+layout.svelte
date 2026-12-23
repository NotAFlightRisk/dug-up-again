<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import Footer from '#lib/components/Footer.svelte';
  import Masthead from '#lib/components/Masthead.svelte';

  let { data, children } = $props();
</script>

<div style="--span: {data.days}">
  <Masthead path={page.url.pathname} search={!page.error && page.url.pathname !== '/'} />
  <main id="main">
    {@render children()}
  </main>
  <Footer />
</div>

<style>
  main {
    display: grid;
    gap: var(--space-7);
    max-width: var(--page);
    margin: 0 auto;
    padding: var(--space-4) var(--gutter) 0;

    > :global(section) {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-4);
    }
  }
</style>
