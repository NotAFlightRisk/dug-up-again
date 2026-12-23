<script lang="ts">
  import Filters from '#lib/components/Filters.svelte';
  import Meta from '#lib/components/Meta.svelte';
  import Table, { type Column } from '#lib/components/Table.svelte';
  import Tally from '#lib/components/Tally.svelte';
  import { judged, streetColumns } from '#lib/columns.ts';
  import { filtered } from '#lib/filtered.svelte.ts';
  import { number } from '#lib/format.ts';
  import { live } from '#lib/live.ts';
  import type { CompanyPage, StreetRow } from '#lib/types.ts';

  type Props = {
    company: CompanyPage;
    slug: string;
    years: string[];
    names: [name: string, slug: string][];
  };
  let { company, slug, years, names }: Props = $props();

  const view = filtered(
    () => company,
    () => live<CompanyPage>(`company/${slug}`)
  );
  const year = $derived(view.waiting ? 'all' : view.year);
  const [, works, compared] = $derived(company.years.find(([each]) => each === 'all')!);
  const councils = $derived(new Map(names.map(([name, slug]) => [slug, name])));

  const yearColumns: Column<CompanyPage['years'][number]>[] = [
    { label: 'Year', value: ([year]) => (year === 'all' ? 'Since July 2020' : year) },
    ...judged<CompanyPage['years'][number]>(([, works, judged, longer, late]) => ({
      works,
      judged,
      longer,
      late
    }))
  ];
  const councilColumns: Column<CompanyPage['councils'][string][number]>[] = [
    { label: 'Council', value: ([name]) => name, href: ([, slug]) => `/council/${slug}` },
    ...judged<CompanyPage['councils'][string][number]>(([, , works, judged, longer, late]) => ({
      works,
      judged,
      longer,
      late
    }))
  ];
  // the rest of the columns are about how busy a street is overall, and these are only one company's
  const streets: Column<StreetRow>[] = $derived(streetColumns(councils).slice(0, 5));
</script>

<Meta
  title="{company.name} roadworks across England | Dug Up Again"
  description="{number(
    works
  )} works by {company.name} on England's streets since July 2020: where they dig, how often, and how it goes against their permits."
  path="/company/{slug}"
/>

<header>
  <h1 class={company.type}>{company.name}</h1>
  <Tally count={works}>{works === 1 ? 'work' : 'works'} in England since July 2020</Tally>
  {#if company.formerly.length}<p>Formerly {company.formerly.join(', ')}.</p>{/if}
</header>

<section>
  <h2>Year by year</h2>
  <Table
    caption="{number(compared)} of the works had a permit to compare them with"
    columns={yearColumns}
    rows={company.years}
    file="{slug}-by-year"
  />
  <p>
    "Longer than first permitted" isn't always anybody's fault, and councils can agree to it. <a
      href="/about#longer"
    >
      How that's worked out
    </a>
  </p>
</section>

<section>
  <h2>Where they dig</h2>
  <Filters {years} bind:year={view.year} />
  {#if view.failed}<p role="status">That year didn't load. Try again in a minute.</p>{/if}
  <div class={{ waiting: view.waiting }} aria-busy={view.waiting}>
    {#key year}
      <Table
        caption="{company.name}'s works on each council's streets"
        columns={councilColumns}
        rows={view.file.councils[year] ?? []}
        file="{slug}-by-council-{view.year === 'all' ? 'since-2020' : view.year}"
        first={15}
      />
    {/key}
  </div>
</section>

<section>
  <h2>Where they've been back the most</h2>
  <Table
    caption="The streets with the most works by {company.name} since July 2020"
    columns={streets}
    rows={company.streets}
    file="{slug}-streets"
    first={15}
    ranked
  />
</section>

<style>
  header {
    display: grid;
    gap: var(--space-4);
    padding-top: var(--space-4);
  }

  h1 {
    justify-self: start;
    padding: var(--space-3) var(--space-5);
    background: var(--type);
    color: var(--on-type);
    font-size: var(--step-4);
    font-stretch: var(--narrow);
    font-weight: 720;
  }

  section > p {
    max-width: var(--measure);
  }

  div {
    display: grid;
    gap: var(--space-4);
    transition: opacity 0.15s;
  }

  .waiting {
    opacity: 0.45;
  }
</style>
