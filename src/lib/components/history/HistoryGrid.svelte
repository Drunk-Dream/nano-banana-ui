<script lang="ts">
  import type { HistoryImageMeta } from '$lib/history/types';
  import HistoryImageCard from './HistoryImageCard.svelte';

  interface Props {
    imageIds: string[];
    imagesById: Record<string, HistoryImageMeta>;
    onImageClick: (id: string) => void;
    onImageDelete: (id: string) => void;
  }

  let { imageIds, imagesById, onImageClick, onImageDelete }: Props = $props();
</script>

<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
  {#each imageIds as imageId (imageId)}
    {#if imagesById[imageId]}
      <HistoryImageCard
        {imageId}
        imageMeta={imagesById[imageId]}
        onDelete={onImageDelete}
        onClick={onImageClick}
      />
    {/if}
  {/each}
</div>

{#if imageIds.length === 0}
  <div class="glass-card rounded-xl p-12 text-center animate-fade-in-up">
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
      <h3 class="text-lg font-bold text-foreground mb-2">暂无历史记录</h3>
      <p class="text-muted-foreground text-sm">您生成的图片将会保存在这里,方便随时查看和下载</p>
    </div>
  </div>
{/if}
