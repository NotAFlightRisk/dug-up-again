<script lang="ts" module>
  export type Column<Row> = {
    label: string;
    /** Goes in the CSV as it is, and on the page unless there's a show */
    value: (row: Row) => string | number;
    show?: (row: Row) => string;
    href?: (row: Row) => string | undefined;
    note?: (row: Row) => string | undefined;
    colour?: (row: Row) => string;
    csvOnly?: boolean;
    /** Only shows when there's room */
    spare?: boolean;
  };
</script>

<script lang="ts" generics="Row">
  import { download, toCsv } from '../csv.ts';
  import { number } from '../format.ts';
  import { track } from '../plausible.ts';

  type Props = {
    caption: string;
    columns: Column<Row>[];
    rows: Row[];
    file: string;
    first?: number;
    ranked?: boolean;
  };
  let { caption, columns, rows, file, first = 25, ranked = false }: Props = $props();

  let all = $state(false);
  let by = $state(-1);
  let down = $state(true);

  const seen = $derived(columns.filter((column) => !column.csvOnly));
  const figure = (column: Column<Row>) =>
    rows.length > 0 && typeof column.value(rows[0]) === 'number';
  const sorted = $derived.by(() => {
    if (by < 0) return rows;
    const { value } = seen[by];
    const order = (a: Row, b: Row) => {
      const [left, right] = [value(a), value(b)];
      return typeof left === 'number' ? left - +right : left.localeCompare(String(right));
    };
    return down ? rows.toSorted((a, b) => order(b, a)) : rows.toSorted(order);
  });
  const shown = $derived(all ? sorted : sorted.slice(0, first));

  function sort(index: number) {
    down = by === index ? !down : figure(seen[index]);
    by = index;
  }

  function save() {
    const lines = sorted.map((row) => columns.map(({ value }) => value(row)));
    download(`${file}.csv`, toCsv([columns.map(({ label }) => label), ...lines]));
    track('Download CSV', { file });
  }
</script>

<div class="scroll">
  <table>
    <caption><span>{caption}</span></caption>
    <thead>
      <tr>
        {#if ranked}<th class="rank"><span class="visually-hidden">Rank</span></th>{/if}
        {#each seen as column, i (column.label)}
          <th
            class={{ figure: figure(column), spare: column.spare }}
            aria-sort={by === i ? (down ? 'descending' : 'ascending') : undefined}
          >
            <button type="button" onclick={() => sort(i)}>{column.label}</button>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each shown as row, place (row)}
        <tr>
          {#if ranked}<td class="rank">{place + 1}</td>{/if}
          {#each seen as column (column.label)}
            {const link = $derived(column.href?.(row))}
            {const text = $derived(column.show?.(row) ?? column.value(row))}
            <td
              class={[
                column.colour?.(row),
                { figure: figure(column), coloured: column.colour, spare: column.spare }
              ]}
            >
              {#if link}<a href={link} rel="external">{text}</a>{:else}{text}{/if}
              {#if column.note}<small>{column.note(row)}</small>{/if}
            </td>
          {/each}
        </tr>
      {:else}
        <tr>
          <td colspan={seen.length + Number(ranked)}>Nothing here for that year and type.</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>
<div class="actions">
  {#if rows.length > first && !all}
    <button class="button" type="button" onclick={() => (all = true)}>
      Show all {number(rows.length)}
    </button>
  {/if}
  {#if rows.length}
    <button class="button" type="button" onclick={save}>Download as CSV</button>
  {/if}
</div>

<style>
  .scroll {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    line-height: 1.3;
  }

  caption {
    padding-bottom: var(--space-3);
    text-align: left;
    color: var(--text-muted);

    span {
      position: sticky;
      left: 0;
      display: inline-block;
      max-width: calc(100vw - 2 * var(--gutter));
    }
  }

  th {
    padding: 0;
    border-bottom: 3px solid var(--rule-strong);
    text-align: left;
    vertical-align: bottom;
  }

  th button {
    width: 100%;
    min-height: 2.25rem;
    padding: var(--space-2) var(--space-4) var(--space-2) 0;
    background: none;
    border: 0;
    font-weight: 650;
    text-align: inherit;
    line-height: 1.2;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }
  }

  th[aria-sort] button {
    text-decoration: underline;
    text-decoration-thickness: 3px;
    text-underline-offset: 0.2em;
  }

  td {
    padding: var(--space-2) var(--space-4) var(--space-2) 0;
    border-bottom: 1px solid var(--rule);
    vertical-align: top;
  }

  .figure {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  :is(th, td).figure:last-child,
  .figure:last-child button {
    padding-right: 0;
  }

  .rank {
    width: 2.75rem;
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }

  a {
    font-weight: 600;
  }

  .coloured {
    color: var(--type);
    font-weight: 600;
  }

  small {
    color: var(--text-muted);
    font-size: var(--step--1);
    font-weight: 400;
  }

  tbody tr:hover {
    background: var(--surface-sunk);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  @media (max-width: 45rem) {
    .spare {
      display: none;
    }

    :is(thead, tbody) {
      font-size: var(--step--1);
    }

    td,
    th button {
      padding-right: var(--space-2);
    }

    .rank {
      width: 1.75rem;
    }
  }
</style>
