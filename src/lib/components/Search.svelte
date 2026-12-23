<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { count, number, streetPath } from '../format.ts';
  import { find, type Found, type Hit } from '../search.ts';

  let { large = false, asked = '' }: { large?: boolean; asked?: string } = $props();

  const SHOWN = 20;
  const id = $props.id();
  let input: HTMLInputElement;

  let query = $state(untrack(() => asked));
  let open = $state(untrack(() => Boolean(asked)));
  let active = $state(-1);
  let found: Found = $state({ hits: [] });
  let turns = 0;

  const shown = $derived(found.hits.slice(0, SHOWN));
  const expanded = $derived(open && shown.length > 0);

  async function ask() {
    const turn = ++turns;
    if (query.trim().length < 3) {
      found = { hits: [] };
      return;
    }
    const answer = await find(query).catch(() => ({
      hits: [],
      problem: "The street list didn't load. Try again in a minute."
    }));
    // a slow answer to an older question loses to a newer one
    if (turn === turns) found = answer;
  }

  // somebody searched before the scripts turned up
  onMount(() => {
    if (query) ask();
  });

  const go = ({ usrn, name, place }: Hit) => location.assign(streetPath(usrn, name, place));

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    await ask();
    const hit = shown.length === 1 ? shown[0] : shown[active];
    if (hit) return go(hit);
    // there's a choice to make, and pressing enter again takes the first
    input.focus();
    open = true;
    active = shown.length ? 0 : -1;
  }

  function keys(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open = true;
      // -1 is the input itself, so the arrows wrap round through it
      const slots = shown.length + 1;
      active = ((active + 1 + (event.key === 'ArrowDown' ? 1 : -1) + slots) % slots) - 1;
      document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Escape') {
      if (!expanded) query = '';
      open = false;
      active = -1;
    }
  }
</script>

<form role="search" action="/" class={{ large }} onsubmit={submit}>
  <label class={{ 'visually-hidden': !large }} for={id}>Your street or postcode</label>
  <div class="field">
    <input
      {id}
      name="q"
      type="text"
      role="combobox"
      placeholder={large ? 'Princess Crescent, or N4 2HH' : 'Street or postcode'}
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="search"
      aria-autocomplete="list"
      aria-expanded={expanded}
      aria-controls="{id}-list"
      aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
      bind:value={query}
      bind:this={input}
      onfocus={() => (open = true)}
      onblur={() => (open = false)}
      oninput={() => {
        open = true;
        active = -1;
        ask();
      }}
      onkeydown={keys}
    />
    <button type="submit">Find</button>
  </div>
  <ul id="{id}-list" role="listbox" aria-label="Streets" hidden={!expanded}>
    {#if found.far}<li role="presentation" class="note">
        The nearest streets to this postcode
      </li>{/if}
    {#each shown as hit, i (hit.usrn)}
      <!-- the input handles the keys for these, as a combobox does -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li
        id="{id}-{i}"
        role="option"
        aria-selected={i === active}
        onmousedown={(event) => event.preventDefault()}
        onclick={() => go(hit)}
        onmousemove={() => (active = i)}
      >
        <span>
          <strong>{hit.name}</strong>
          {hit.place}{hit.council && hit.council !== hit.place ? `, ${hit.council}` : ''}
        </span>
        <span class="works">{count(hit.works, 'work')}</span>
      </li>
    {/each}
    {#if found.hits.length > SHOWN}<li role="presentation" class="note">
        That's {SHOWN} of {number(found.hits.length)}. Add the town or council to narrow it down.
      </li>{/if}
  </ul>
  {#if open && found.problem}<p role="status">{found.problem}</p>{/if}
</form>

<style>
  form {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }

  label {
    font-size: var(--step-1);
    font-weight: 700;
  }

  .field {
    display: flex;
    border: 2px solid var(--text);
    border-radius: var(--radius);
    background: var(--surface);

    &:focus-within {
      outline: 3px solid var(--text);
      outline-offset: 2px;
    }
  }

  input {
    flex: 1;
    min-width: 0;
    min-height: 2.75rem;
    padding: 0 var(--space-3);
    background: none;
    border: 0;

    &::placeholder {
      color: var(--text-muted);
      opacity: 1;
    }

    &:focus-visible {
      outline: none;
    }
  }

  button {
    padding: 0 var(--space-4);
    background: var(--text);
    color: var(--surface);
    border: 0;
    font-weight: 650;
    cursor: pointer;

    &:hover,
    &:focus-visible {
      text-decoration: underline;
      text-decoration-thickness: 3px;
      text-underline-offset: 0.2em;
      outline: none;
    }
  }

  ul,
  p {
    position: absolute;
    top: calc(100% + var(--space-2));
    left: 0;
    right: 0;
    z-index: 5;
    margin: 0;
    padding: 0;
    background: var(--surface);
    border: 2px solid var(--text);
    border-radius: var(--radius);
    box-shadow: 0 0.75rem 1.5rem rgb(0 0 0 / 0.16);
    list-style: none;
  }

  ul {
    max-height: min(26rem, 60vh);
    overflow-y: auto;

    &[hidden] {
      display: none;
    }
  }

  p {
    padding: var(--space-3);
  }

  li {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-3);
    line-height: 1.3;
    cursor: pointer;

    & + li {
      border-top: 1px solid var(--rule);
    }

    &[aria-selected='true'] {
      background: var(--text);
      color: var(--surface);
    }
  }

  .note {
    color: var(--text-muted);
    font-size: var(--step--1);
    cursor: default;
  }

  .works {
    flex: none;
    font-size: var(--step--1);
    font-variant-numeric: tabular-nums;
  }

  .large {
    input,
    button {
      min-height: 3.75rem;
      font-size: var(--step-1);
    }

    button {
      padding: 0 var(--space-5);
    }
  }
</style>
