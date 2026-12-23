<script lang="ts">
  import { NAME, SITE } from '../site.ts';

  type Props = {
    title: string;
    description: string;
    path: string;
    image?: string;
    hidden?: boolean;
  };
  let { title, description, path, image = '/og.png', hidden = false }: Props = $props();
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href="{SITE}{path}" />
  {#if hidden}<meta name="robots" content="noindex" />{/if}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content={NAME} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content="{SITE}{path}" />
  <meta property="og:image" content="{SITE}{image}" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>
