<script lang="ts">
  import { count, dayOf, said, words } from '../format.ts';
  import type { Row, Street, Work } from './read.ts';

  let { street }: { street: Street } = $props();

  const YEARS = Array.from({ length: 11 }, (_, i) => 2021 + i);
  const SHADES = ['emergency', 'urgent', 'major', 'standard', 'minor'];

  const summary = ({ name, type, works, openings }: Row) => {
    const visits = type === 'road' ? count(works.length, 'work') : count(openings, 'utility work');
    return `${visits} by ${name}, between ${said(works[0].from)} and ${said(works.at(-1)!.to)}`;
  };
  const place = ({ from, to }: Work) => {
    const start = Math.max(from, 0);
    return `--s:${start}${to > start ? `;--n:${to - start + 1}` : ''}`;
  };
  const flagged = $derived(street.works.some((work) => work.back || work.after));
  const hollow = $derived(street.works.some((work) => work.extra));
</script>

<figure>
  <div class="board" data-board>
    <div class="scale" aria-hidden="true">
      {#each YEARS as year (year)}<span style="--s:{dayOf(year)}">{year}</span>{/each}
      {#each street.bans ?? [] as [since, until], i (i)}<b
          style="--s:{Math.max(since, 0)};--n:{until - Math.max(since, 0) + 1}"
        ></b>{/each}
    </div>
    {#each street.rows as row (row.name)}
      <div class="row {row.type}">
        <p class="who">
          <span>{row.name}</span>
          <span class="tally">{row.type === 'road' ? row.works.length : row.openings}</span>
        </p>
        <div class="track" role="img" aria-label={summary(row)} data-type={row.type}>
          {#each row.works as work (work.id)}<i
              class={[work.category, { hollow: work.extra, again: work.back || work.after }]}
              data-w={work.id}
              data-at={work.at?.join(' ')}
              style={place(work)}
            ></i>{/each}
        </div>
      </div>
    {/each}
  </div>
  <figcaption>
    <ul>
      {#each SHADES as shade (shade)}<li><i class={shade}></i>{words(shade)}</li>{/each}
      {#if street.bans?.length}<li><b></b>No-dig restriction</li>{/if}
      {#if hollow}<li><i class="urgent hollow"></i>Follow-up or other visit, not counted</li>{/if}
      {#if flagged}<li>
          <i class="minor again"></i>Soon after somebody else, in the same spot
        </li>{/if}
    </ul>
  </figcaption>
</figure>

<style>
  .board {
    --label: 14rem;

    position: relative;
    display: grid;
    border-top: 3px solid var(--rule-strong);
    padding-top: 2rem;
  }

  .scale {
    position: absolute;
    inset: 0 0 0 var(--label);
    overflow: clip;
    font-size: var(--step--1);
    font-variant-numeric: tabular-nums;

    span,
    b {
      position: absolute;
      top: 0;
      bottom: 0;
      left: calc(var(--s) * 100% / var(--span));
    }

    span {
      padding: 0.3rem 0 0 0.35rem;
      border-left: 1px solid var(--rule);
      color: var(--text-muted);
    }

    b {
      top: 2rem;
      width: calc(var(--n) * 100% / var(--span));
      background: var(--shade);
    }
  }

  .row {
    position: relative;
    display: grid;
    grid-template-columns: var(--label) 1fr;
    border-bottom: 1px solid var(--rule);
  }

  .who {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-3);
    background: var(--type);
    color: var(--on-type);
    font-size: var(--step--1);
    font-weight: 650;
    line-height: 1.2;
  }

  .road .who span:first-child::after {
    content: ' (not counted)';
    font-weight: 450;
  }

  .tally {
    font-size: var(--step-1);
    font-stretch: var(--narrow);
    font-variant-numeric: tabular-nums;
  }

  .track {
    position: relative;
    height: 2.75rem;
    overflow-x: clip;
  }

  i {
    position: absolute;
    bottom: 0;
    left: calc(var(--s) * 100% / var(--span));
    width: max(3px, calc(var(--n, 1) * 100% / var(--span)));
    height: 82%;
    background: var(--type);
    box-shadow: -1px 0 var(--surface);
    transform-origin: bottom;
  }

  .emergency {
    background: color-mix(in oklab, var(--type), black 45%);
  }

  .major {
    z-index: 1;
    height: 60%;
    background: color-mix(in oklab, var(--type), white 12%);
  }

  .standard {
    z-index: 2;
    height: 44%;
    background: color-mix(in oklab, var(--type), white 22%);
  }

  .minor {
    z-index: 3;
    height: 30%;
    background: color-mix(in oklab, var(--type), white 32%);
  }

  .hollow {
    background: none;
    box-shadow: inset 0 0 0 1px var(--type);
    min-width: 4px;
  }

  .again::before {
    content: '';
    position: absolute;
    left: 50%;
    bottom: calc(100% + 2px);
    width: 5px;
    height: 5px;
    translate: -50%;
    background: var(--text);
    border-radius: 50%;
  }

  :global(.picked-bar) {
    z-index: 4;
    outline: 2px solid var(--text);
    outline-offset: 1px;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-5);
    padding: var(--space-4) 0 0;
    list-style: none;
    color: var(--text-muted);
    font-size: var(--step--1);
  }

  li {
    --type: var(--road);

    display: flex;
    align-items: end;
    gap: var(--space-2);
    line-height: 1.2;

    b {
      width: 1.1rem;
      height: 1.1rem;
      background: var(--shade);
    }

    i {
      position: relative;
      left: 0;
      flex: none;
      width: 6px;
      height: 1.1rem;
    }

    .major {
      height: 0.8rem;
    }

    .standard {
      height: 0.6rem;
    }

    .minor {
      height: 0.4rem;
    }
  }

  @media (max-width: 45rem) {
    .board {
      --label: 0rem;
    }

    .row {
      grid-template-columns: 1fr;
    }

    .who {
      justify-self: start;
      margin-top: var(--space-3);
      gap: var(--space-4);
      padding-block: 0.1rem;
    }

    .track {
      height: 2.5rem;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .track i {
      animation: rise 0.7s cubic-bezier(0.16, 1, 0.3, 1) backwards;
      animation-delay: calc(var(--s) * 0.25ms);
    }

    @keyframes rise {
      from {
        transform: scaleY(0);
      }
    }
  }
</style>
