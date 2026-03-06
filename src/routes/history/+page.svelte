<script lang="ts">
  import { onMount } from 'svelte';
  import { getMeta, getStats, clearAllHistory, getFullImage } from '$lib/history';
  import type { HistoryMetaV1, HistoryStats } from '$lib/history/types';
  import HistoryGrid from '$lib/components/history/HistoryGrid.svelte';
  import HistoryToolbar from '$lib/components/history/HistoryToolbar.svelte';
  import Lightbox from '$lib/components/Lightbox.svelte';

  let meta = $state<HistoryMetaV1 | null>(null);
  let stats = $state<HistoryStats | null>(null);
  let searchQuery = $state('');
  let sortOrder = $state<'newest' | 'oldest'>('newest');
  let isLoading = $state(true);

  // Lightbox state
  let lightboxOpen = $state(false);
  let currentImageIndex = $state(0);
  let lightboxImages = $state<string[]>([]);

  const filteredImageIds = $derived(() => {
    if (!meta) return [];

    let ids = [...meta.imageOrder];

    // Filter by search query (prompt)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      ids = ids.filter((id) => {
        const imageMeta = meta!.imagesById[id];
        const run = meta!.runsById[imageMeta.runId];
        return run?.prompt.toLowerCase().includes(query);
      });
    }

    // Sort
    if (sortOrder === 'oldest') {
      ids.reverse();
    }

    return ids;
  });

  onMount(async () => {
    await refreshData();
    isLoading = false;
  });

  async function refreshData() {
    meta = getMeta();
    stats = await getStats();
  }

  async function handleImageDelete(id: string) {
    await refreshData();
  }

  async function handleClearAll() {
    if (confirm('确定要清空所有历史记录吗？此操作不可撤销。')) {
      const result = await clearAllHistory();
      if (result.success) {
        await refreshData();
      } else {
        alert('清空失败: ' + result.error);
      }
    }
  }

  async function openLightbox(imageId: string) {
    const ids = filteredImageIds();
    const index = ids.indexOf(imageId);
    if (index === -1) return;

    currentImageIndex = index;

    // Load all images for lightbox
    // Note: This might be slow if there are many images, but Lightbox expects string[]
    // We'll load them on demand or just pass the current one for now
    // For better performance, we should modify Lightbox to support lazy loading by ID
    // But for now, let's try to get URLs for the filtered set
    const urls = await Promise.all(
      ids.map(async (id) => {
        const full = await getFullImage(id);
        return full ? URL.createObjectURL(full.blob) : '';
      })
    );

    lightboxImages = urls.filter((url) => url !== '');
    lightboxOpen = true;
  }

  function closeLightbox() {
    lightboxOpen = false;
    // Revoke object URLs to prevent memory leaks
    lightboxImages.forEach((url) => URL.revokeObjectURL(url));
    lightboxImages = [];
  }

  function navigateToImage(index: number) {
    currentImageIndex = index;
  }
</script>

<svelte:head>
  <title>历史记录 - Nano Banana</title>
</svelte:head>

<div
  class="min-h-screen bg-linear-to-b from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900"
>
  <!-- Top decorative bar -->
  <div class="h-1.5 shrink-0 bg-linear-to-r from-yellow-400 via-amber-500 to-orange-500"></div>

  <main class="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
    <!-- Header -->
    <div
      class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 animate-fade-in-up"
    >
      <div>
        <h1
          class="text-4xl font-extrabold bg-linear-to-r from-amber-600 via-orange-500 to-yellow-500 bg-clip-text text-transparent mb-2"
        >
          历史记录
        </h1>
        <p class="text-muted-foreground">浏览、搜索和管理您之前生成的所有图片</p>
      </div>

      <a
        href="/"
        class="inline-flex items-center gap-2 px-4 py-2 bg-white/50 dark:bg-white/5 hover:bg-white/80 dark:hover:bg-white/10 border border-white/20 rounded-xl text-sm font-bold transition-all hover:scale-105"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M10 19l-7-7m0 0l7-7m-7 7h18"
          />
        </svg>
        返回生成
      </a>
    </div>

    {#if isLoading}
      <div class="flex items-center justify-center py-20">
        <div
          class="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"
        ></div>
      </div>
    {:else}
      <HistoryToolbar
        {stats}
        {searchQuery}
        {sortOrder}
        onSearchChange={(q) => (searchQuery = q)}
        onSortChange={(o) => (sortOrder = o)}
        onClearAll={handleClearAll}
      />

      <HistoryGrid
        imageIds={filteredImageIds()}
        imagesById={meta?.imagesById || {}}
        onImageClick={openLightbox}
        onImageDelete={handleImageDelete}
      />
    {/if}
  </main>
</div>

<Lightbox
  images={lightboxImages}
  currentIndex={currentImageIndex}
  isOpen={lightboxOpen}
  onClose={closeLightbox}
  onNavigate={navigateToImage}
/>

<style>
  :global(.glass-card) {
    background: rgba(255, 255, 255, 0.7);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.3);
    box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.07);
  }

  :global(.dark .glass-card) {
    background: rgba(15, 23, 42, 0.6);
    border: 1px solid rgba(255, 255, 255, 0.05);
  }

  @keyframes fade-in-up {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .animate-fade-in-up {
    animation: fade-in-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }
</style>
