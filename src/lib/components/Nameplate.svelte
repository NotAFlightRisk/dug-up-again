<script lang="ts">
  let {
    name,
    under,
    heading = false
  }: { name: string; under?: string; heading?: boolean } = $props();
</script>

<div class={['plate', { long: name.length > 30, logo: !under }]}>
  <svelte:element this={heading ? 'h1' : 'p'} class="name">{name}</svelte:element>
  {#if under}<p class="under">{under}</p>{/if}
</div>

<style>
  .plate {
    justify-self: start;
    max-width: 100%;
    padding: var(--space-3) clamp(0.75rem, 3vw, 1.5rem);
    background: var(--surface);
    border: 3px solid var(--text);
    border-radius: 0.5rem;
    outline: 1px solid var(--rule);
    outline-offset: 5px;
    margin: 6px;
  }

  .name {
    font-size: var(--step-4);
    font-stretch: 74%;
    font-weight: 720;
    line-height: 1;
    letter-spacing: 0.01em;
    word-spacing: 0.12em;
    text-transform: uppercase;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }

  .under {
    margin-top: var(--space-2);
    font-size: var(--step-0);
    font-stretch: 88%;
    font-weight: 550;
  }

  .long .name {
    font-size: var(--step-3);
  }

  .logo {
    padding: 0.4rem 0.6rem 0.3rem;
    border-width: 2px;
    border-radius: 0.3rem;
    outline-offset: 2px;
    margin: 3px;

    .name {
      font-size: var(--step-1);
      white-space: nowrap;
    }
  }
</style>
