<script lang="ts">
  import { number, slug } from '../format.ts';
  import type { CompanyRow } from '../types.ts';

  let { companies }: { companies: CompanyRow[] } = $props();

  const most = $derived(Math.max(...companies.map(([, , works]) => works)));
</script>

<ol>
  {#each companies as [name, type, works] (name)}
    <li class={type}>
      <a href="/company/{slug(name)}">{name}</a>
      <span class="track"><i style="width: {(works / most) * 100}%"></i></span>
      <span class="works">{number(works)}</span>
    </li>
  {/each}
</ol>

<style>
  ol {
    padding: 0;
    border-top: 3px solid var(--rule-strong);
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: 14rem 1fr 6.5rem;
    align-items: stretch;
    border-bottom: 1px solid var(--rule);
  }

  a {
    display: flex;
    align-items: center;
    min-height: 2.5rem;
    padding: var(--space-1) var(--space-3);
    background: var(--type);
    color: var(--on-type);
    font-weight: 650;
    line-height: 1.2;
    text-decoration-color: transparent;

    &:hover {
      text-decoration-color: currentColor;
    }
  }

  .track {
    display: flex;
    align-items: center;
  }

  i {
    height: 1.25rem;
    background: var(--type);
    opacity: 0.55;
  }

  .works {
    align-self: center;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  @media (max-width: 45rem) {
    li {
      grid-template-columns: 10rem 1fr 5.5rem;
      font-size: 0.9375rem;
    }
  }
</style>
