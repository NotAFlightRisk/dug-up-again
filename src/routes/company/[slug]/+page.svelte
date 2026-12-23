<script lang="ts">
  import Company from './Company.svelte';

  let { data } = $props();
</script>

{#key data.slug}
  <Company company={data.company} slug={data.slug} years={data.years} names={data.names} />
{/key}
