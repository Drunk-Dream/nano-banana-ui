<script lang="ts">
  interface Props {
    count?: number;
  }

  let { count = 1 }: Props = $props();
</script>

<div
  class="grid grid-cols-1 md:grid-cols-2 gap-4"
  class:md:grid-cols-1={count === 1}
  class:md:grid-cols-3={count === 3}
  class:md:grid-cols-4={count === 4}
>
  <!-- eslint-disable @typescript-eslint/no-unused-vars -->
  {#each Array.from({ length: count }) as _, index (index)}
    <div class="relative aspect-square overflow-hidden rounded-lg bg-gray-100 shadow-sm">
      <div class="absolute inset-0 skeleton-shimmer"></div>
      <div class="absolute inset-0 flex items-center justify-center">
        <div class="text-center space-y-2">
          <svg
            class="w-12 h-12 text-gray-300 mx-auto animate-pulse"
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
          <p class="text-sm text-gray-400">生成中...</p>
        </div>
      </div>
    </div>
  {/each}
</div>

<style>
  @keyframes shimmer {
    0% {
      background-position: -1000px 0;
    }
    100% {
      background-position: 1000px 0;
    }
  }

  .skeleton-shimmer {
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(255, 255, 255, 0.6) 50%,
      transparent 100%
    );
    background-size: 1000px 100%;
    animation: shimmer 2s infinite;
  }
</style>
