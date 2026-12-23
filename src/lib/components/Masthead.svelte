<script lang="ts">
  import Nameplate from './Nameplate.svelte';
  import Search from './Search.svelte';

  let { path = '', search = true }: { path?: string; search?: boolean } = $props();

  const links = [
    ['/tables', 'Tables'],
    ['/about', 'About']
  ];
</script>

<a class="skip" href="#main">Skip to the page</a>
<header>
  <a class="home" href="/" aria-label="Dug Up Again, home"><Nameplate name="Dug up again" /></a>
  <nav aria-label="Main">
    {#each links as [href, label] (href)}
      <a {href} aria-current={path === href ? 'page' : undefined}>{label}</a>
    {/each}
  </nav>
  {#if search}<div class="search" data-search><Search /></div>{/if}
</header>

<style>
  .skip {
    position: absolute;
    left: var(--space-4);
    top: -10rem;
    z-index: 10;
    padding: var(--space-2) var(--space-3);
    background: var(--text);
    color: var(--surface);

    &:focus {
      top: var(--space-2);
    }
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-5);
    max-width: var(--page);
    margin: 0 auto;
    padding: var(--space-3) var(--gutter);
  }

  .home {
    text-decoration: none;
  }

  nav {
    display: flex;
    gap: var(--space-5);
    margin-right: auto;

    a {
      padding-block: var(--space-2);
      font-weight: 600;
      text-decoration-color: transparent;

      &:hover,
      &[aria-current] {
        text-decoration-color: currentColor;
        text-decoration-thickness: 3px;
      }
    }
  }

  .search {
    flex: 0 1 20rem;
  }

  @media (max-width: 45rem) {
    .search {
      flex-basis: 100%;
    }
  }
</style>
