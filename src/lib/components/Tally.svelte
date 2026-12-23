<script lang="ts">
  import { number } from '../format.ts';

  let { count, children }: { count: number; children: import('svelte').Snippet } = $props();
</script>

<p>
  <strong>{number(count)}</strong>
  <span>{@render children()}</span>
</p>

<style>
  p {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    font-size: var(--step-2);
    font-weight: 550;
    line-height: 1.25;
  }

  strong {
    font-size: var(--step-count);
    font-stretch: var(--narrow);
    font-weight: 750;
    line-height: 0.9;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }

  span {
    flex: 1 1 14rem;
    max-width: 26ch;
    text-wrap: balance;
  }
</style>
