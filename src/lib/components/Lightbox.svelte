<script lang="ts">
  import { downloadImage } from '$lib/api';
  import IconClose from './icons/IconClose.svelte';
  import IconDownload from './icons/IconDownload.svelte';
  import IconChevronLeft from './icons/IconChevronLeft.svelte';
  import IconChevronRight from './icons/IconChevronRight.svelte';

  interface Props {
    images: string[];
    currentIndex: number;
    isOpen: boolean;
    onClose: () => void;
    onNavigate: (index: number) => void;
  }

  let { images, currentIndex, isOpen, onClose, onNavigate }: Props = $props();

  const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

  let dialogRoot = $state<HTMLDivElement | null>(null);
  let closeButton = $state<HTMLButtonElement | null>(null);
  let triggerElement: Element | null = null;
  let previousBodyOverflow = '';

  function getVisibleFocusableElements(root: HTMLElement): HTMLElement[] {
    const elements = Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR));

    return elements.filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.offsetParent !== null
    );
  }

  function handleFocusTrap(e: KeyboardEvent) {
    if (!dialogRoot) return;

    const focusableElements = getVisibleFocusableElements(dialogRoot);

    if (focusableElements.length === 0) {
      e.preventDefault();
      dialogRoot.focus();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    const activeElement = document.activeElement;

    if (e.shiftKey && (activeElement === firstElement || activeElement === dialogRoot)) {
      e.preventDefault();
      lastElement.focus();
      return;
    }

    if (!e.shiftKey && activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
      return;
    }
  }

  $effect(() => {
    if (!isOpen) return;

    triggerElement = document.activeElement;
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    queueMicrotask(() => {
      if (!isOpen) return;

      if (closeButton && closeButton.offsetParent !== null) {
        closeButton.focus();
        return;
      }

      dialogRoot?.focus();
    });

    return () => {
      document.body.style.overflow = previousBodyOverflow;

      if (triggerElement instanceof HTMLElement && document.contains(triggerElement)) {
        triggerElement.focus();
      }
    };
  });

  function handleKeydown(e: KeyboardEvent) {
    if (!isOpen) return;

    if (e.key === 'Tab') {
      handleFocusTrap(e);
      return;
    }

    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowLeft') {
      handlePrevious();
    } else if (e.key === 'ArrowRight') {
      handleNext();
    }
  }

  function handlePrevious() {
    if (currentIndex > 0) {
      onNavigate(currentIndex - 1);
    }
  }

  function handleNext() {
    if (currentIndex < images.length - 1) {
      onNavigate(currentIndex + 1);
    }
  }

  function handleDownload() {
    const timestamp = new Date().getTime();
    downloadImage(images[currentIndex], `nano-banana-${timestamp}-${currentIndex + 1}.png`);
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
  <div
    bind:this={dialogRoot}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm lightbox-enter"
    onclick={handleBackdropClick}
    onkeydown={handleKeydown}
    role="dialog"
    aria-modal="true"
    tabindex="-1"
  >
    <!-- 关闭按钮 -->
    <button
      bind:this={closeButton}
      type="button"
      onclick={onClose}
      class="absolute top-4 right-4 p-2 text-white hover:text-gray-300 transition-colors z-10"
      aria-label="关闭"
    >
      <IconClose size={32} class="" />
    </button>

    <!-- 下载按钮 -->
    <button
      type="button"
      onclick={handleDownload}
      class="absolute top-4 right-16 p-2 text-white hover:text-gray-300 transition-colors z-10"
      aria-label="下载"
    >
      <IconDownload size={32} class="" />
    </button>

    <!-- 图片计数器 -->
    <div class="absolute top-4 left-4 px-3 py-1 bg-black/50 rounded-full text-white text-sm z-10">
      {currentIndex + 1} / {images.length}
    </div>

    <!-- 主图片 -->
    <div class="max-w-[90vw] max-h-[90vh] flex items-center justify-center">
      <img
        src={images[currentIndex]}
        alt="放大查看 {currentIndex + 1}"
        class="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl image-zoom-in"
      />
    </div>

    <!-- 左右导航按钮 -->
    {#if images.length > 1}
      <button
        type="button"
        onclick={handlePrevious}
        disabled={currentIndex === 0}
        class="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-full transition-all"
        aria-label="上一张"
      >
        <IconChevronLeft size={24} class="" />
      </button>

      <button
        type="button"
        onclick={handleNext}
        disabled={currentIndex === images.length - 1}
        class="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-full transition-all"
        aria-label="下一张"
      >
        <IconChevronRight size={24} class="" />
      </button>
    {/if}

    <!-- 缩略图导航 -->
    {#if images.length > 1}
      <div
        class="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 max-w-[90vw] overflow-x-auto p-2"
      >
        {#each images as image, index (index)}
          <button
            type="button"
            onclick={() => onNavigate(index)}
            class="shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all {index ===
            currentIndex
              ? 'border-white scale-110'
              : 'border-transparent opacity-60 hover:opacity-100'}"
          >
            <img src={image} alt="缩略图 {index + 1}" class="w-full h-full object-cover" />
          </button>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  @keyframes lightbox-enter {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes image-zoom-in {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  .lightbox-enter {
    animation: lightbox-enter 0.2s ease-out;
  }

  .image-zoom-in {
    animation: image-zoom-in 0.3s ease-out;
  }
</style>
