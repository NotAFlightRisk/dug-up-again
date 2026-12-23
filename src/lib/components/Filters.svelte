<script lang="ts" module>
  export const KINDS = {
    all: 'Every type of company',
    water: 'Water',
    gas: 'Gas',
    power: 'Power',
    telecoms: 'Telecoms',
    other: 'Other'
  };
</script>

<script lang="ts">
  type Props = { years: string[]; year: string; kind?: string };
  let { years, year = $bindable(), kind = $bindable() }: Props = $props();

  const latest = $derived(years.toReversed());
</script>

<form onsubmit={(event) => event.preventDefault()}>
  <label>
    When
    <select bind:value={year}>
      <option value="all">Since July 2020</option>
      {#each latest as each (each)}<option value={each}>{each}</option>{/each}
    </select>
  </label>
  {#if kind !== undefined}
    <label>
      Who
      <select bind:value={kind}>
        {#each Object.entries(KINDS) as [value, label] (value)}<option {value}>
            {label}
          </option>{/each}
      </select>
    </label>
  {/if}
</form>

<style>
  form {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-5);
  }

  label {
    display: grid;
    gap: var(--space-1);
    font-weight: 650;
  }

  select {
    min-height: 2.75rem;
    min-width: 11rem;
    padding: 0 var(--space-3);
    background: var(--surface);
    border: 2px solid var(--text);
    border-radius: var(--radius);
    font-weight: 400;
    cursor: pointer;
  }
</style>
