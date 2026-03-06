<script lang="ts">
  export let size: number = 20;
  export let ariaLabel: string | undefined = undefined;
  let className: string = '';
  export { className as class };
</script>

<svg
  class={className}
  width={size}
  height={size}
  fill="currentColor"
  viewBox="0 0 20 20"
  aria-label={ariaLabel}
  aria-hidden={ariaLabel ? undefined : 'true'}
>
  <path
    fill-rule="evenodd"
    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
    clip-rule="evenodd"
  />
</svg>
