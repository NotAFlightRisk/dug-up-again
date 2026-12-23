<script lang="ts">
  import { count, slug, span, words } from '../format.ts';
  import type { Work } from './read.ts';

  let { works }: { works: Work[] } = $props();

  const FIRST = 25;
  const latest = $derived(works.toReversed());
  const batches = $derived([latest.slice(0, FIRST), latest.slice(FIRST)]);
</script>

{#snippet table(rows: Work[], caption: string)}
  <table>
    <caption class="visually-hidden">{caption}</caption>
    <thead class={{ 'visually-hidden': rows !== batches[0] }}>
      <tr><th>When</th><th>Who</th><th>What</th><th>Against the permit</th></tr>
    </thead>
    <tbody>
      {#each rows as work (work.id)}
        <tr id={work.id} class={work.type}>
          <td>
            <strong>{span(work.from, work.to)}</strong>
            <small>{count(work.took, 'day')}</small>
          </td>
          <td>
            {#if work.firm && work.type !== 'road'}
              <a href="/company/{slug(work.firm)}">{work.recorded}</a>
            {:else}{work.recorded}{/if}
          </td>
          <td>
            {work.what}
            <small>{words(work.category)}{work.where && `. ${work.where}`}</small>
          </td>
          <td>
            {#if work.planned}
              <span>Planned {span(...work.planned)}</span>
              {#if work.allowed}<small>First permitted {count(work.allowed, 'day')}</small>{/if}
            {/if}
            {#if work.extra}
              <b>{work.kind === 'follow_up' ? 'Follow-up, not counted' : 'Not counted'}</b>
            {/if}
            {#if work.longer}<b>Longer than first permitted</b>{/if}
            {#if work.late}<b>Finished after its final end date</b>{/if}
            {#if work.back}
              <b>Back again</b>
              <small>
                {count(work.from - work.back.to, 'day')} after {work.back.recorded} finished within 30
                m
              </small>
            {/if}
            {#if work.after}
              <b>After the council's works here</b>
              <small>{count(work.from - work.after.to, 'day')} after they ended, within 30 m</small>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
{/snippet}

{@render table(batches[0], 'The latest works')}
{#if batches[1].length}
  <details>
    <summary class="button">Show the {count(batches[1].length, 'older one')}</summary>
    {@render table(batches[1], 'Older works')}
  </details>
{/if}

<style>
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 0.9375rem;
    line-height: 1.35;
  }

  th {
    padding: var(--space-2) var(--space-3) var(--space-2) 0;
    border-bottom: 3px solid var(--rule-strong);
    text-align: left;
    font-weight: 650;
  }

  th:first-child {
    width: 24%;
  }

  th:nth-child(2) {
    width: 21%;
  }

  th:nth-child(3) {
    width: 27%;
  }

  td {
    padding: var(--space-3) var(--space-3) var(--space-3) 0;
    border-bottom: 1px solid var(--rule);
    vertical-align: top;
  }

  td:nth-child(2) {
    color: var(--type);
    font-weight: 650;
  }

  tr:target {
    background: var(--surface-sunk);
  }

  strong {
    font-weight: 600;
  }

  b {
    display: block;
    font-weight: 700;
  }

  small {
    display: block;
    color: var(--text-muted);
    font-size: var(--step--1);
  }

  summary {
    margin-top: var(--space-4);
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }
  }

  details[open] summary {
    display: none;
  }

  @media (max-width: 45rem) {
    thead {
      position: absolute;
      clip-path: inset(50%);
    }

    tr {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-2) var(--space-4);
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--rule);
    }

    td {
      padding: 0;
      border: 0;
    }
  }
</style>
