<script lang="ts">
  import { onMount } from 'svelte';
  import { initTheme } from '$lib/stores/theme';
  import favicon from '$lib/assets/favicon.svg';
  import '../app.css';

  let { children } = $props();

  onMount(() => {
    initTheme();
  });
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
