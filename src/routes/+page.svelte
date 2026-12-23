<script lang="ts">
  import { onMount } from 'svelte';
  import CompanyBoard from '#lib/components/CompanyBoard.svelte';
  import Meta from '#lib/components/Meta.svelte';
  import Nameplate from '#lib/components/Nameplate.svelte';
  import Search from '#lib/components/Search.svelte';
  import Table from '#lib/components/Table.svelte';
  import Tally from '#lib/components/Tally.svelte';
  import { streetColumns } from '#lib/columns.ts';
  import { monthName, number, streetPath } from '#lib/format.ts';
  import { headline } from '#lib/street/read.ts';
  import Timeline from '#lib/street/Timeline.svelte';

  let { data } = $props();

  const example = $derived(headline(data.busiest));
  const path = $derived(streetPath(data.busiest.usrn, data.busiest.name, data.busiest.place));
  const councils = $derived(new Map(data.councils.map(([name, slug]) => [slug, name])));
  let asked = $state('');

  onMount(() => (asked = new URL(location.href).searchParams.get('q') ?? ''));
</script>

<Meta
  title="Dug Up Again: who keeps digging up your street"
  description="Every utility work on every street in England since July 2020: who dug, how often, how long it took, and whether that's normal."
  path="/"
/>

<section class="hero">
  <h1>Who keeps digging up your street?</h1>
  <p>
    Look up any street in England to see who's dug it up since July 2020, how often, and whether
    that's normal.
  </p>
  {#key asked}<Search large {asked} />{/key}
</section>

<section>
  <h2>England's busiest street for its length</h2>
  <div class="example">
    <Nameplate name={data.busiest.name} under={data.busiest.place} />
    <Tally count={data.busiest.openings}>{example.rest}</Tally>
  </div>
  <Timeline street={{ ...data.busiest, rows: data.busiest.rows.slice(0, 6) }} />
  <p><a class="button" href={path} rel="external">See every work on {data.busiest.name}</a></p>
</section>

<section>
  <h2>Who digs the most</h2>
  <p>
    There were {number(data.works)} utility works between July 2020 and the end of {monthName(
      data.month
    )}. These ten companies did most of them.
  </p>
  <CompanyBoard companies={data.companies} />
</section>

<section>
  <h2>The ten busiest streets</h2>
  <Table
    caption="Utility works for every km of street, on streets over 200 m"
    columns={streetColumns(councils)}
    rows={data.top}
    file="busiest-ten"
    ranked
  />
  <p><a href="/tables">More streets, plus every company and council</a></p>
</section>

<section>
  <h2>By council</h2>
  <ul class="councils">
    {#each data.councils as [name, slug] (slug)}
      <li><a href="/council/{slug}">{name}</a></li>
    {/each}
  </ul>
</section>

<style>
  .hero {
    gap: var(--space-5);
    padding-block: var(--space-6) var(--space-4);
    max-width: 52rem;

    h1 {
      font-size: clamp(2.5rem, 1.4rem + 5vw, 4.75rem);
      font-stretch: var(--narrow);
      font-weight: 750;
      line-height: 1;
      letter-spacing: -0.01em;
    }

    p {
      max-width: var(--measure);
      font-size: var(--step-1);
    }
  }

  section > p {
    max-width: var(--measure);
  }

  .example {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4) var(--space-6);
  }

  .councils {
    columns: 10rem;
    column-gap: var(--space-5);
    padding: 0;
    list-style: none;

    a {
      display: block;
      padding-block: 0.2rem;
    }
  }
</style>
