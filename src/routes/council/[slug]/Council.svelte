<script lang="ts">
  import Filters from '#lib/components/Filters.svelte';
  import Meta from '#lib/components/Meta.svelte';
  import Nameplate from '#lib/components/Nameplate.svelte';
  import Table from '#lib/components/Table.svelte';
  import Tally from '#lib/components/Tally.svelte';
  import { companyColumns, streetColumns } from '#lib/columns.ts';
  import { filtered } from '#lib/filtered.svelte.ts';
  import { count, number, percent, within } from '#lib/format.ts';
  import { live } from '#lib/live.ts';
  import type { CouncilPage } from '#lib/types.ts';

  let { council, slug, years }: { council: CouncilPage; slug: string; years: string[] } = $props();

  const view = filtered(
    () => council,
    () => live<CouncilPage>(`council/${slug}`)
  );
  const [year, kind] = $derived(view.waiting ? ['all', 'all'] : [view.year, view.kind]);
  const [streets, works, judged, longer, late] = $derived(
    view.file.totals[year]?.[kind]?.[0] ?? [0, 0, 0, 0, 0]
  );
  const companies = $derived(
    (view.file.companies[year] ?? []).filter(([, type]) => kind === 'all' || type === kind)
  );
  const file = $derived(`${slug}-${view.year === 'all' ? 'since-2020' : view.year}-${view.kind}`);
  const top = $derived(council.streets.all.all[0]);
</script>

<Meta
  title="Roadworks: the most dug up streets {within(council.name)} | Dug Up Again"
  description="{number(council.totals.all.all[0]?.[1] ?? 0)} utility works on streets {within(
    council.name
  )} since July 2020{top
    ? `. The busiest street for its length is ${top[1]}`
    : ''}. See who digs, where, and how long it takes."
  path="/council/{slug}"
  image="/card/council/{slug}.png"
/>

{#snippet others(list: [name: string, slug: string][])}
  {#each list as [name, to], i (to)}{i ? ' and ' : ''}<a href="/council/{to}">{name}</a>{/each}
{/snippet}

<header>
  <Nameplate name={council.name} under={council.official} heading />
  <Tally count={works}>
    utility {works === 1 ? 'work' : 'works'} on {count(streets, 'street')}
    {year === 'all' ? 'since July 2020' : `that started in ${year}`}
  </Tally>
  {#if judged}
    <p>
      {percent(longer, judged)} took longer than first permitted, and {percent(late, judged)} finished
      after their final end date.
    </p>
  {/if}
  {#if council.next.length}
    <p>
      This council was replaced in April 2023, so its streets carry on under {@render others(
        council.next
      )}.
    </p>
  {/if}
  {#if council.before.length}
    <p>For anything before April 2023, see {@render others(council.before)}.</p>
  {/if}
  <Filters {years} bind:year={view.year} bind:kind={view.kind} />
  {#if view.failed}<p role="status">That didn't load. Try again in a minute.</p>{/if}
</header>

<div class={{ waiting: view.waiting }} aria-busy={view.waiting}>
  {#key `${year} ${kind}`}
    <section>
      <h2>Busiest streets</h2>
      <Table
        caption="The fifty with the most utility works for their length, out of streets over 200 m"
        columns={streetColumns(new Map([[slug, council.name]]), council.name)}
        rows={view.file.streets[year]?.[kind] ?? []}
        file="streets-{file}"
        first={15}
        ranked
      />
    </section>
    <section>
      <h2>Who digs here</h2>
      <Table
        caption="Utility companies by how many works they've had on streets {within(council.name)}"
        columns={companyColumns}
        rows={companies}
        file="companies-{file}"
        first={15}
      />
      <p><a href="/about#longer">What longer than first permitted means</a></p>
    </section>
  {/key}
  {#if council.banned.length}
    <section>
      <h2>Works started during a no-dig restriction</h2>
      <p>
        After big works, a council can tell companies to stay off a street for a while. These
        started anyway, but councils can consent to that, and they don't publish it.
      </p>
      <Table
        caption="Works that started on a street with a restriction in force"
        columns={[
          { label: 'Year', value: ([year]) => String(year) },
          { label: 'Works', value: ([, works]) => works, show: ([, works]) => number(works) }
        ]}
        rows={council.banned}
        file="restricted-{slug}"
      />
    </section>
  {/if}
</div>

<style>
  header {
    display: grid;
    gap: var(--space-4);

    > p {
      max-width: var(--measure);
    }
  }

  div {
    display: grid;
    gap: var(--space-7);
    transition: opacity 0.15s;
  }

  .waiting {
    opacity: 0.45;
  }

  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);

    > p {
      max-width: var(--measure);
    }
  }
</style>
