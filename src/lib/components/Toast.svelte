<script lang="ts">
  import { toasts, removeToast } from '$lib/stores/toast';
  import IconClose from './icons/IconClose.svelte';
  import IconSuccess from './icons/IconSuccess.svelte';
  import IconError from './icons/IconError.svelte';
  import IconInfo from './icons/IconInfo.svelte';
  import IconWarning from './icons/IconWarning.svelte';

  const styles = {
    success: 'bg-success/10 border-success text-success',
    error: 'bg-destructive/10 border-destructive text-destructive',
    info: 'bg-info/10 border-info text-info',
    warning: 'bg-warning/10 border-warning text-warning'
  };
</script>

<div class="fixed top-4 right-4 z-50 space-y-2 max-w-md">
  {#each $toasts as toast (toast.id)}
    <div
      class="toast-enter border-l-4 rounded-lg shadow-lg backdrop-blur-sm p-4 flex items-start gap-3 {styles[
        toast.type
      ]}"
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      <div class="shrink-0">
        {#if toast.type === 'success'}
          <IconSuccess size={20} class="text-success" />
        {:else if toast.type === 'error'}
          <IconError size={20} class="text-destructive" />
        {:else if toast.type === 'info'}
          <IconInfo size={20} class="text-info" />
        {:else if toast.type === 'warning'}
          <IconWarning size={20} class="text-warning" />
        {/if}
      </div>
      <p class="flex-1 text-sm font-medium">{toast.message}</p>
      <button
        type="button"
        onclick={() => removeToast(toast.id)}
        class="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
        aria-label="关闭"
      >
        <IconClose size={16} class="" />
      </button>
    </div>
  {/each}
</div>

<style>
  @keyframes toast-enter {
    from {
      opacity: 0;
      transform: translateX(100%);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  .toast-enter {
    animation: toast-enter 0.3s ease-out;
  }
</style>
