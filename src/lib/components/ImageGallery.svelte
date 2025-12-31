<script lang="ts">
  import { downloadImage } from '$lib/api';
  import Lightbox from './Lightbox.svelte';
  import ImageSkeleton from './ImageSkeleton.svelte';

  interface Props {
    images: string[];
    error: string | null;
    isGenerating?: boolean;
    numberOfImages?: number;
  }

  let { images, error, isGenerating = false, numberOfImages = 1 }: Props = $props();

  let lightboxOpen = $state(false);
  let currentImageIndex = $state(0);
  let loadedImages = $state<Set<number>>(new Set());

  function handleDownload(imageUrl: string, index: number) {
    const timestamp = new Date().getTime();
    downloadImage(imageUrl, `nano-banana-${timestamp}-${index + 1}.png`);
  }

  function openLightbox(index: number) {
    currentImageIndex = index;
    lightboxOpen = true;
  }

  function closeLightbox() {
    lightboxOpen = false;
  }

  function navigateToImage(index: number) {
    currentImageIndex = index;
  }

  function handleImageLoad(index: number) {
    loadedImages = new Set([...loadedImages, index]);
  }
</script>

{#if error}
  <div
    class="bg-destructive/10 backdrop-blur-sm border-2 border-destructive rounded-xl p-5 mb-6 animate-scale-in"
    role="alert"
  >
    <div class="flex items-start gap-3">
      <div class="shrink-0 w-10 h-10 bg-destructive/20 rounded-full flex items-center justify-center">
        <svg class="w-5 h-5 text-destructive" fill="currentColor" viewBox="0 0 20 20">
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
            clip-rule="evenodd"
          />
        </svg>
      </div>
      <div class="flex-1">
        <h3 class="text-sm font-bold text-destructive-foreground mb-1">生成失败</h3>
        <p class="text-sm text-destructive">{error}</p>
      </div>
    </div>
  </div>
{/if}

<!-- 骨架屏加载状态 -->
{#if isGenerating}
  <div class="glass-card rounded-xl p-6 mb-6 animate-fade-in-up delay-200">
    <div class="flex items-center gap-2 mb-5">
      <div class="w-1 h-6 bg-linear-to-b from-amber-500 to-orange-500 rounded-full"></div>
      <h2 class="text-xl font-bold text-foreground">生成中</h2>
      <div class="ml-auto flex items-center gap-2">
        <div class="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
        <span class="text-sm text-muted-foreground">正在创作...</span>
      </div>
    </div>

    <ImageSkeleton count={numberOfImages} />
  </div>
{/if}

{#if images.length > 0}
  <div class="glass-card rounded-xl p-6 mb-6 animate-fade-in-up delay-200">
    <div class="flex items-center justify-between mb-5">
      <div class="flex items-center gap-2">
        <div class="w-1 h-6 bg-linear-to-b from-green-500 to-emerald-500 rounded-full"></div>
        <h2 class="text-xl font-bold text-foreground">生成结果</h2>
      </div>
      <div class="flex items-center gap-2 px-3 py-1 bg-success/10 rounded-full">
        <svg class="w-4 h-4 text-success" fill="currentColor" viewBox="0 0 20 20">
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clip-rule="evenodd"
          />
        </svg>
        <span class="text-sm font-medium text-success">{images.length} 张图片</span>
      </div>
    </div>

    <div
      class="grid grid-cols-1 md:grid-cols-2 gap-4"
      class:md:grid-cols-1={images.length === 1}
      class:md:grid-cols-3={images.length === 3}
      class:md:grid-cols-4={images.length === 4}
    >
      {#each images as image, index}
        <div
          role="button"
          tabindex="0"
          class="relative group overflow-hidden rounded-xl shadow-md hover:shadow-xl transition-all duration-300 image-card w-full cursor-pointer"
          onclick={() => openLightbox(index)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openLightbox(index);
            }
          }}
          aria-label="查看图片 {index + 1}"
        >
          <!-- 加载占位符 -->
          {#if !loadedImages.has(index)}
            <div class="absolute inset-0 bg-muted animate-pulse"></div>
          {/if}

          <!-- 图片 -->
          <img
            src={image}
            alt="Generated image {index + 1}"
            class="w-full h-auto transition-transform duration-300 group-hover:scale-105"
            onload={() => handleImageLoad(index)}
          />

          <!-- 悬浮操作层 -->
          <div
            class="absolute inset-0 bg-linear-to-t from-black/70 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-all duration-300"
          >
            <div class="absolute bottom-0 left-0 right-0 p-4 flex items-center justify-between">
              <span class="text-white text-sm font-medium">图片 #{index + 1}</span>
              <div class="flex gap-2">
                <!-- 下载按钮 -->
                <button
                  type="button"
                  class="p-2 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white rounded-lg transition-all duration-200 hover:scale-110"
                  onclick={(e) => {
                    e.stopPropagation();
                    handleDownload(image, index);
                  }}
                  title="下载图片"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                </button>

                <!-- 放大查看按钮 -->
                <button
                  type="button"
                  class="p-2 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white rounded-lg transition-all duration-200 hover:scale-110"
                  onclick={() => openLightbox(index)}
                  title="放大查看"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>
{/if}

<!-- 空状态 -->
{#if !isGenerating && images.length === 0 && !error}
  <div class="glass-card rounded-xl p-12 text-center animate-fade-in-up delay-200">
    <div class="max-w-sm mx-auto">
      <div
        class="w-24 h-24 mx-auto mb-6 bg-linear-to-br from-amber-100 to-orange-100 rounded-full flex items-center justify-center"
      >
        <svg class="w-12 h-12 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      </div>
      <h3 class="text-lg font-bold text-foreground mb-2">还没有生成的图片</h3>
      <p class="text-muted-foreground text-sm">
        在上方输入提示词,然后点击"生成图片"按钮,AI 将为您创作精美的图片
      </p>
    </div>
  </div>
{/if}

<!-- Lightbox -->
<Lightbox
  {images}
  currentIndex={currentImageIndex}
  isOpen={lightboxOpen}
  onClose={closeLightbox}
  onNavigate={navigateToImage}
/>

<style>
  .image-card {
    position: relative;
    overflow: hidden;
  }

  .image-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
    transition: left 0.5s;
  }

  .image-card:hover::before {
    left: 100%;
  }
</style>
