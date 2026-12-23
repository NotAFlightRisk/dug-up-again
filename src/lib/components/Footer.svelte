<script lang="ts">
  const OGL = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
  const year = new Date().getFullYear();
</script>

<footer>
  <div class="inner">
    <p class="counts">
      Works recorded in Street Manager, the DfT's permit system for England. A work isn't always a
      hole, and the data doesn't say which ones were.
    </p>
    <p>
      Contains public sector information from the Department for Transport's Street Manager, under
      the
      <a href={OGL}>Open Government Licence v3.0</a>. Neither the DfT nor any council runs or
      endorses this site. Contains OS data © Crown copyright and database right {year}. Contains
      Royal Mail data © Royal Mail copyright and database right {year}. Contains National Statistics
      data © Crown copyright and database right {year}. <a href="/about#sources">Which releases</a>.
    </p>
    <p class="links">
      <a href="/about">How it counts</a>
      <a href="/about#wrong">Something's wrong</a>
      <a href="https://github.com/NotAFlightRisk/dug-up-again">Source on GitHub</a>
    </p>
  </div>
</footer>

<style>
  footer {
    margin-top: var(--space-7);
    background: var(--surface-sunk);
    border-top: 3px solid var(--rule-strong);
    font-size: var(--step--1);
  }

  .inner {
    display: grid;
    gap: var(--space-4);
    max-width: var(--page);
    margin: 0 auto;
    padding: var(--space-5) var(--gutter) var(--space-6);
  }

  p {
    max-width: 60rem;
  }

  .counts {
    font-size: var(--step-0);
    font-weight: 600;
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-5);
  }
</style>
