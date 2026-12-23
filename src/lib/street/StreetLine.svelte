<script lang="ts">
  import type { Street } from './read.ts';

  let { street }: { street: Street } = $props();

  const drawing = $derived(street.drawing);
  const dots = $derived.by(() => {
    const paths: Record<string, string> = {};
    for (const { at, type, extra } of street.works)
      if (at && !extra) paths[type] = `${paths[type] ?? ''}M${at.join(' ')}h0`;
    // the council's go underneath
    return Object.entries(paths).sort(([a], [b]) => Number(b === 'road') - Number(a === 'road'));
  });
</script>

{#if drawing}
  <figure>
    <svg viewBox="0 0 {drawing.width} {drawing.height}" aria-hidden="true" data-line>
      <path class="line" d={drawing.path} />
      {#each dots as [type, d] (type)}<path class="dots {type}" {d} />{/each}
    </svg>
    <figcaption>The street, north up, with a dot for each work</figcaption>
  </figure>
{/if}

<style>
  figure {
    display: grid;
    gap: var(--space-2);
    justify-items: center;
  }

  svg {
    width: 100%;
    max-height: 17rem;
  }

  svg :global(circle) {
    fill: var(--surface);
    stroke: var(--text);
    stroke-width: 14;
  }

  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .line {
    stroke: var(--shade);
    stroke-width: 44;
  }

  .dots {
    stroke: var(--type);
    stroke-width: 20;
    stroke-opacity: 0.75;
  }

  figcaption {
    color: var(--text-muted);
    font-size: var(--step--1);
  }

  @media (max-width: 55rem) {
    svg {
      max-height: 9rem;
    }
  }
</style>
