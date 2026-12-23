<script lang="ts">
  import Council from './Council.svelte';

  let { data } = $props();
</script>

{#key data.slug}
  <Council council={data.council} slug={data.slug} years={data.years} />
{/key}
