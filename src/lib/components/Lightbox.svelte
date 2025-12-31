<script lang="ts">
  import { downloadImage } from '$lib/api';

  interface Props {
    images: string[];
    currentIndex: number;
    isOpen: boolean;
    onClose: () => void;
    onNavigate: (index: number) => void;
  }

  let { images, currentIndex, isOpen, onClose, onNavigate }: Props = $props();

  function handleKeydown(e: KeyboardEvent) {
    if (!isOpen) return;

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
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm lightbox-enter"
    onclick={handleBackdropClick}
    onkeydown={handleKeydown}
    role="dialog"
    aria-modal="true"
    tabindex="-1"
  >
    <!-- 关闭按钮 -->
    <button
      type="button"
      onclick={onClose}
      class="absolute top-4 right-4 p-2 text-white hover:text-gray-300 transition-colors z-10"
      aria-label="关闭"
    >
      <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M6 18L18 6M6 6l12 12"
        />
      </svg>
    </button>

    <!-- 下载按钮 -->
    <button
      type="button"
      onclick={handleDownload}
      class="absolute top-4 right-16 p-2 text-white hover:text-gray-300 transition-colors z-10"
      aria-label="下载"
    >
      <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
        />
      </svg>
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
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>

      <button
        type="button"
        onclick={handleNext}
        disabled={currentIndex === images.length - 1}
        class="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-full transition-all"
        aria-label="下一张"
      >
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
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
