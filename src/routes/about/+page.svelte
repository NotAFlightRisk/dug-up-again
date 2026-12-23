<script lang="ts">
  import Meta from '#lib/components/Meta.svelte';
  import { monthName, number, percent } from '#lib/format.ts';

  let { data } = $props();

  const { meta } = $derived(data);
  const OGL = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
</script>

<Meta
  title="What counts as a work, and where it comes from | Dug Up Again"
  description="How Dug Up Again counts England's roadworks, what the flags mean, what the data can't show, and how to get something corrected."
  path="/about"
/>

<article>
  <h1>About</h1>
  <p>
    Anyone who wants to dig up a road in England has to get a permit through Street Manager, which
    is run by the Department for Transport (DfT). It publishes them all, but as millions of loose
    records. This adds them up for each street.
  </p>

  <section id="counts">
    <h2>What counts as a work</h2>
    <p>
      One job by one company on one street, once it's actually started. It only counts once, however
      many permits it needed. That's repairs, new pipes and cables, connections, disconnections, and
      anything a council has licensed somebody else to dig.
    </p>
    <p>
      Going by that there have been {number(meta.works)} since July 2020, out of {number(
        meta.recorded
      )} records of works starting. The rest are here too, but they're left out of the counts:
    </p>
    <ul>
      <li>
        Follow-up visits, for finishing off the surface or fixing something from the first time. {number(
          meta.followed
        )} works had one.
      </li>
      <li>
        The council's own works on its roads, which are the grey ones. So are Transport for London's
        and National Highways', and work on railways and trams.
      </li>
      <li>Traffic management, surveys, and digging to check that a repair was done properly.</li>
    </ul>
    <p>
      A work isn't always a hole. Some of them only lifted a manhole cover, and the data doesn't say
      which.
    </p>
  </section>

  <section id="streets">
    <h2>What counts as a street</h2>
    <p>
      Streets are however the council has them on its list, so a long road is often a few of them,
      and each has its own page. The tables rank streets by works for every km, and leave out
      anything under 200 m as a couple of works would put it at the top.
    </p>
  </section>

  <section id="flags">
    <h2>Back again, and after the council's works</h2>
    <p>
      "Back again" is when a company starts digging within 30 m of where a different one finished,
      and no more than 30 days later. "After the council's works here" is the same but for when the
      council was the one who'd just finished, and within 28 days.
    </p>
    <p>
      It only means that they were close together. A burst pipe doesn't wait, and it's not up to a
      company whether somebody else dug there last week.
    </p>
  </section>

  <section id="longer">
    <h2>Longer than first permitted</h2>
    <p>
      This is when a work took more days than its first permit allowed, and more working days too.
      Emergency and urgent works aren't judged, as those start before there's a permit. That leaves {number(
        meta.judged
      )} works, and {percent(meta.longer, meta.judged)} of them took longer.
    </p>
    <p>
      "Past final end date" is for works that finished after the last date they had permission for,
      with any extensions. That's {percent(meta.late, meta.judged)}.
    </p>
    <p>
      Neither one is an overrun. That's a legal term, for when works go past what the council thinks
      is a reasonable time and it can charge for them (Section 74, if you want to look it up). Which
      works were charged isn't in the data.
    </p>
  </section>

  <section id="restrictions">
    <h2>No-dig restrictions</h2>
    <p>
      After resurfacing a road or some other big job, a council can tell companies to stay off it
      for a few years. The official name is a Section 58 restriction. Emergencies and new
      connections are still allowed, and the council can agree to other works.
    </p>
    <p>
      Whether it agreed isn't published, so there's no way to tell from here if a work should have
      happened. That's why these are only counted by council and year, and no company is ever named
      for one. The records start in April 2022.
    </p>
  </section>

  <section id="companies">
    <h2>Company names</h2>
    <p>
      A street's page has the name that was on the permit. In the tables, a company that's changed
      its name or uses several goes by its latest one, and its page says what it used to be.
    </p>
  </section>

  <section id="wrong">
    <h2>Something's wrong</h2>
    <p>
      Email <a href="mailto:hey@peng.ly?subject=Dug%20Up%20Again">hey@peng.ly</a> with a link to the page
      and what's wrong with it. If it's one of the flags then it can be taken off, and it'll go from the
      picture too.
    </p>
    <p>
      If the record itself is wrong, only the company or council that filed it can change that. Once
      they've corrected it in Street Manager, it'll be right here as well.
    </p>
  </section>

  <section id="sources">
    <h2>Where it's from</h2>
    <dl>
      <dt>
        <a href="https://www.gov.uk/guidance/find-and-use-roadworks-data">
          Street Manager open data
        </a>
      </dt>
      <dd>
        Permits and restrictions, July 2020 to {monthName(meta.month)}. Contains public sector
        information licensed under the <a href={OGL}>Open Government Licence v3.0</a>. The DfT and
        the councils don't run or endorse this site.
      </dd>
      <dt>
        <a href="https://www.ordnancesurvey.co.uk/products/os-open-usrn">OS Open USRN</a>
      </dt>
      <dd>
        Where streets go and how long they are, from the {monthName(meta.usrns)} release. Contains OS
        data © Crown copyright and database right {meta.usrns.slice(0, 4)}.
      </dd>
      <dt>
        <a href="https://www.ordnancesurvey.co.uk/products/code-point-open">Code-Point Open</a>
      </dt>
      <dd>
        Postcodes and council areas, from the {monthName(meta.postcodes)} release. Contains OS data ©
        Crown copyright and database right {meta.postcodes.slice(0, 4)}. Contains Royal Mail data ©
        Royal Mail copyright and database right {meta.postcodes.slice(0, 4)}. Contains National
        Statistics data © Crown copyright and database right {meta.postcodes.slice(0, 4)}.
      </dd>
    </dl>
    <p>
      The code that does the counting is
      <a href="https://github.com/NotAFlightRisk/dug-up-again">on GitHub</a>.
    </p>
  </section>
</article>

<style>
  article {
    display: grid;
    gap: var(--space-6);
    max-width: var(--measure);
    padding-top: var(--space-5);
  }

  h1 {
    font-size: var(--step-4);
    font-stretch: var(--narrow);
    font-weight: 750;
  }

  section {
    display: grid;
    gap: var(--space-3);
    scroll-margin-top: var(--space-4);

    &:target h2 {
      text-decoration: underline;
      text-decoration-thickness: 3px;
      text-underline-offset: 0.2em;
    }
  }

  ul {
    display: grid;
    gap: var(--space-2);
    padding-left: 1.25rem;
  }

  dl {
    display: grid;
    gap: var(--space-1);
  }

  dt {
    font-weight: 650;
  }

  dd + dt {
    margin-top: var(--space-3);
  }
</style>
