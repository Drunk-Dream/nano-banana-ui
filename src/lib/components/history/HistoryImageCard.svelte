<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { getThumbImage, getFullImage, deleteImage } from '$lib/history';
  import type { HistoryImageMeta } from '$lib/history/types';
  import IconDownload from '../icons/IconDownload.svelte';
  import IconTrash from '../icons/IconTrash.svelte';
  import { downloadImage } from '$lib/api';

  interface Props {
    imageId: string;
    imageMeta: HistoryImageMeta;
    onDelete: (id: string) => void;
    onClick: (id: string) => void;
  }

  let { imageId, imageMeta, onDelete, onClick }: Props = $props();

  let thumbUrl = $state<string | null>(null);
  let isLoading = $state(true);
  let isDeleting = $state(false);
  let observer: IntersectionObserver;
  let element: HTMLElement;

  onMount(() => {
    observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        loadThumbnail();
        observer.disconnect();
      }
    });
    observer.observe(element);
  });

  onDestroy(() => {
    if (observer) observer.disconnect();
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
  });

  async function loadThumbnail() {
    try {
      const thumb = await getThumbImage(imageId);
      if (thumb) {
        thumbUrl = URL.createObjectURL(thumb.blob);
      }
    } catch (error) {
      console.error('Failed to load thumbnail:', error);
    } finally {
      isLoading = false;
    }
  }

  async function handleDownload(e: MouseEvent) {
    e.stopPropagation();
    try {
      const full = await getFullImage(imageId);
      if (full) {
        const url = URL.createObjectURL(full.blob);
        downloadImage(url, `nano-banana-${imageId}.png`);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Failed to download image:', error);
    }
  }

  async function handleDelete(e: MouseEvent) {
    e.stopPropagation();
    if (isDeleting) return;

    if (confirm('确定要删除这张图片吗？')) {
      isDeleting = true;
      const result = await deleteImage(imageId);
      if (result.success) {
        onDelete(imageId);
      } else {
        alert('删除失败: ' + result.error);
        isDeleting = false;
      }
    }
  }
</script>

<div
  bind:this={element}
  role="button"
  tabindex="0"
  class="relative group overflow-hidden rounded-xl shadow-md hover:shadow-xl transition-all duration-300 glass-card aspect-square cursor-pointer"
  onclick={() => onClick(imageId)}
  onkeydown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(imageId);
    }
  }}
>
  {#if isLoading}
    <div class="absolute inset-0 bg-muted animate-pulse flex items-center justify-center">
      <svg
        class="w-8 h-8 text-muted-foreground/20"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    </div>
  {:else if thumbUrl}
    <img
      src={thumbUrl}
      alt="生成的图片"
      class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
    />
  {:else}
    <div class="absolute inset-0 bg-muted flex items-center justify-center">
      <span class="text-xs text-muted-foreground">加载失败</span>
    </div>
  {/if}

  <!-- Hover Overlay -->
  <div
    class="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
  >
    <div class="absolute bottom-0 left-0 right-0 p-3 flex items-center justify-between">
      <div class="flex gap-2">
        <button
          type="button"
          class="p-2 bg-white/20 backdrop-blur-md hover:bg-white/30 text-white rounded-lg transition-all duration-200 hover:scale-110"
          onclick={handleDownload}
          title="下载图片"
        >
          <IconDownload size={18} />
        </button>
        <button
          type="button"
          class="p-2 bg-red-500/40 backdrop-blur-md hover:bg-red-500/60 text-white rounded-lg transition-all duration-200 hover:scale-110"
          onclick={handleDelete}
          disabled={isDeleting}
          title="删除图片"
        >
          <IconTrash size={18} />
        </button>
      </div>
      <span class="text-[10px] text-white/70 font-mono">
        {new Date(imageMeta.createdAt).toLocaleDateString()}
      </span>
    </div>
  </div>

  {#if isDeleting}
    <div class="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
      <div
        class="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"
      ></div>
    </div>
  {/if}
</div>

<style>
  .glass-card {
    background: rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }
</style>
