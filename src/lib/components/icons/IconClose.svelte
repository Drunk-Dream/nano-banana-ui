<script lang="ts">
  export let size: number = 24;
  export let ariaLabel: string | undefined = undefined;
  let className: string = '';
  export { className as class };
</script>

<svg
  class={className}
  width={size}
  height={size}
  fill="none"
  stroke="currentColor"
  viewBox="0 0 24 24"
  aria-label={ariaLabel}
  aria-hidden={ariaLabel ? undefined : 'true'}
>
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
</svg>
