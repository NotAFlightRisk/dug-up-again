<script lang="ts">
  import Footer from '../components/Footer.svelte';
  import Masthead from '../components/Masthead.svelte';
  import Meta from '../components/Meta.svelte';
  import Nameplate from '../components/Nameplate.svelte';
  import { count, length, said, streetPath, within } from '../format.ts';
  import { CARD_AT, INDEX_AT } from '../site.ts';
  import { headline, type Street } from './read.ts';
  import StreetLine from './StreetLine.svelte';
  import Timeline from './Timeline.svelte';
  import Works from './Works.svelte';

  let { street }: { street: Street } = $props();

  const { tally, rest } = $derived(headline(street));
  const [council, councilSlug] = $derived(street.council);
  const rate = $derived(
    street.metres && street.metres >= 200 ? (street.openings / street.metres) * 1000 : undefined
  );
  const restrictions = $derived(
    street.bans?.map(([since, until]) => `${said(since)} to ${said(until)}`).join(', and ')
  );
  const image = $derived(
    street.openings >= CARD_AT
      ? `/card/street/${street.usrn}.png`
      : councilSlug
        ? `/card/council/${councilSlug}.png`
        : undefined
  );
</script>

<Meta
  title="Roadworks on {street.name}, {street.place}: {tally} since July 2020"
  description="{tally} {rest} See who dug, when, how long it took and if that's normal."
  path="/street/{street.usrn}/{street.slug}"
  {image}
  hidden={street.openings < INDEX_AT}
/>

<Masthead />
<main id="main">
  <header>
    <div class="told">
      <Nameplate name={street.name} under={street.place} heading />
      <p class="headline" data-headline><strong>{tally}</strong> <span>{rest}</span></p>
      <p
        class="usual"
        data-usual
        data-works={street.openings}
        data-rate={rate?.toFixed(1)}
        data-council={councilSlug}
        data-name={council}
      ></p>
    </div>
    <StreetLine {street} />
  </header>

  <section>
    <h2>Who's been here, and when</h2>
    <Timeline {street} />
    <div class="picked" data-picked aria-live="polite" hidden></div>
    {#if street.bans?.length}
      <p>
        The shaded dates had a no-dig restriction, which a council can set after big works so that
        nobody digs the road straight back up: {restrictions}. Councils can consent to works during
        this, and consent isn't published.
      </p>
    {/if}
    <div class="share">
      <button class="button" type="button" data-save hidden>Save as an image</button>
      <button class="button" type="button" data-copy hidden>Copy the link</button>
    </div>
  </section>

  <section>
    <h2>Every work, latest first</h2>
    <Works works={street.works} />
  </section>

  {#if street.sections?.length}
    <section>
      <h2>More of {street.name}</h2>
      <p>Councils often split one road into several, each with its own record.</p>
      <ul class="sections">
        {#each street.sections as [usrn, name, place, , works, apart] (usrn)}
          <li>
            <a href={streetPath(usrn, name, place)}>{name}, {place}</a>
            <span>
              {count(works, 'utility work')}, {apart ? `${length(apart)} away` : 'joins this one'}
            </span>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <p class="onward">
    {#if council}<a href="/council/{councilSlug}">The busiest streets {within(council)}</a>{/if}
    <a href="/about">What counts as a work</a>
    <a href="/about#wrong">Something here's wrong</a>
  </p>
</main>
<Footer />

<style>
  main {
    display: grid;
    gap: var(--space-7);
    max-width: var(--page);
    margin: 0 auto;
    padding: var(--space-4) var(--gutter) 0;
  }

  header {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    align-items: center;
    gap: var(--space-5) var(--space-6);
  }

  .told {
    display: grid;
    gap: var(--space-4);
  }

  .headline {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    font-size: var(--step-2);
    font-weight: 550;
    line-height: 1.25;

    strong {
      font-size: var(--step-count);
      font-stretch: var(--narrow);
      font-weight: 750;
      line-height: 0.9;
      letter-spacing: -0.02em;
      font-variant-numeric: tabular-nums;
    }

    span {
      max-width: 22ch;
      text-wrap: balance;
    }
  }

  .usual {
    max-width: var(--measure);
    font-size: var(--step-1);

    &[data-council] {
      min-height: 2lh;
    }
  }

  section {
    display: grid;
    gap: var(--space-4);
    min-width: 0;

    > p {
      max-width: var(--measure);
    }
  }

  section :global(.track) {
    cursor: pointer;
  }

  .picked {
    grid-column: 1 / -1;
    margin-block: var(--space-2) var(--space-4);
    padding: var(--space-4);
    background: var(--surface-sunk);
    border: 1px solid var(--rule);
    border-radius: var(--radius);

    :global(dl) {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: var(--space-3) var(--space-5);
    }

    :global(dt) {
      color: var(--text-muted);
      font-size: var(--step--1);
    }

    :global(:is(small, b)) {
      display: block;
    }

    :global(svg) {
      max-height: 7rem;
      margin-top: var(--space-1);
    }
  }

  .picked[hidden] {
    display: none;
  }

  .picked :global(.steps) {
    display: flex;
    gap: var(--space-3);
    margin-top: var(--space-4);
  }

  .share {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .sections {
    max-width: var(--measure);
    padding: 0;
    list-style: none;

    li {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0 var(--space-4);
      padding: var(--space-2) 0;
      border-top: 1px solid var(--rule);
    }

    a {
      font-weight: 600;
    }

    span {
      color: var(--text-muted);
    }
  }

  .onward {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-5);
    padding-top: var(--space-4);
    border-top: 3px solid var(--rule-strong);
    font-weight: 600;
  }

  @media (max-width: 55rem) {
    header {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
