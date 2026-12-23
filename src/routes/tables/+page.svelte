<script lang="ts">
  import Filters from '#lib/components/Filters.svelte';
  import Meta from '#lib/components/Meta.svelte';
  import Table from '#lib/components/Table.svelte';
  import { companyColumns, councilColumns, streetColumns } from '#lib/columns.ts';
  import { filtered } from '#lib/filtered.svelte.ts';
  import { monthName } from '#lib/format.ts';
  import { live } from '#lib/live.ts';
  import type { CompanyRow, CouncilRow, Filtered, StreetRow } from '#lib/types.ts';

  let { data } = $props();

  type Tables = {
    streets: Filtered<StreetRow>;
    companies: Record<string, CompanyRow[]>;
    councils: Filtered<CouncilRow>;
  };

  const view = filtered<Tables>(
    () => data,
    async () => {
      const [streets, companies, councils] = await Promise.all([
        live<Tables['streets']>('tables/streets'),
        live<Tables['companies']>('tables/companies'),
        live<Tables['councils']>('tables/councils')
      ]);
      return { streets, companies, councils };
    }
  );
  const names = $derived(new Map(data.names.map(([name, slug]) => [slug, name])));
  const [year, kind] = $derived(view.waiting ? ['all', 'all'] : [view.year, view.kind]);
  const file = $derived(`${view.year === 'all' ? 'since-2020' : view.year}-${view.kind}`);
  const when = $derived(year === 'all' ? 'since July 2020' : `that started in ${year}`);
  const companies = $derived(
    (view.file.companies[year] ?? []).filter(([, type]) => kind === 'all' || type === kind)
  );
</script>

<Meta
  title="England's most dug up streets, and who digs them | Dug Up Again"
  description="League tables of every street, utility company and council in England by roadworks since July 2020. Filter by year and type, and download the lot as CSV."
  path="/tables"
/>

<header>
  <h1>League tables</h1>
  <p>
    Every table counts utility works {when}, up to the end of {monthName(data.month)}. The council's
    own works and follow-up visits aren't in them.
  </p>
  <Filters years={data.years} bind:year={view.year} bind:kind={view.kind} />
  {#if view.failed}<p role="status">Those tables didn't load. Try again in a minute.</p>{/if}
  <nav aria-label="Tables">
    <a href="#streets">Streets</a>
    <a href="#companies">Companies</a>
    <a href="#councils">Councils</a>
  </nav>
</header>

<div class={{ waiting: view.waiting }} aria-busy={view.waiting}>
  {#key `${year} ${kind}`}
    <section id="streets">
      <h2>Busiest streets</h2>
      <Table
        caption="The hundred with the most utility works for their length, out of streets over 200 m"
        columns={streetColumns(names)}
        rows={view.file.streets[year]?.[kind] ?? []}
        file="streets-{file}"
        ranked
      />
    </section>
    <section id="companies">
      <h2>Companies</h2>
      <Table
        caption="How much each one digs, and how its works went against their permits"
        columns={companyColumns}
        rows={companies}
        file="companies-{file}"
        ranked
      />
      <p>
        "Longer than first permitted" means that a work took more days than its first permit
        allowed. It isn't always anybody's fault, and councils can agree to it. <a
          href="/about#longer"
        >
          How that's worked out
        </a>
      </p>
    </section>
    <section id="councils">
      <h2>Councils</h2>
      <Table
        caption="Utility works on each council's streets, not works by the council"
        columns={councilColumns}
        rows={view.file.councils[year]?.[kind] ?? []}
        file="councils-{file}"
      />
    </section>
  {/key}
</div>

<style>
  header {
    display: grid;
    gap: var(--space-4);
    padding-top: var(--space-5);

    h1 {
      font-size: var(--step-4);
      font-stretch: var(--narrow);
      font-weight: 750;
    }

    p {
      max-width: var(--measure);
    }
  }

  nav {
    display: flex;
    gap: var(--space-5);
    font-weight: 600;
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
    scroll-margin-top: var(--space-4);

    > p {
      max-width: var(--measure);
    }
  }
</style>
