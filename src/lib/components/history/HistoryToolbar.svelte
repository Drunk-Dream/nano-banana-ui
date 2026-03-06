<script lang="ts">
  import type { HistoryStats } from '$lib/history/types';
  import IconTrash from '../icons/IconTrash.svelte';

  interface Props {
    stats: HistoryStats | null;
    searchQuery: string;
    sortOrder: 'newest' | 'oldest';
    onSearchChange: (query: string) => void;
    onSortChange: (order: 'newest' | 'oldest') => void;
    onClearAll: () => void;
  }

  let { stats, searchQuery, sortOrder, onSearchChange, onSortChange, onClearAll }: Props = $props();

  function formatBytes(bytes: number) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
</script>

<div
  class="glass-card rounded-xl p-4 mb-6 flex flex-col md:flex-row items-center gap-4 animate-fade-in-up"
>
  <!-- Stats -->
  <div class="flex items-center gap-4 shrink-0">
    <div class="text-center px-3 py-1 bg-amber-500/10 rounded-lg border border-amber-500/20">
      <div class="text-[10px] text-amber-600 font-bold uppercase tracking-wider">图片总数</div>
      <div class="text-lg font-extrabold text-amber-700">{stats?.totalImages || 0}</div>
    </div>
    <div class="text-center px-3 py-1 bg-orange-500/10 rounded-lg border border-orange-500/20">
      <div class="text-[10px] text-orange-600 font-bold uppercase tracking-wider">占用空间</div>
      <div class="text-lg font-extrabold text-orange-700">
        {formatBytes(stats?.estimatedBytes || 0)}
      </div>
    </div>
  </div>

  <!-- Search -->
  <div class="relative flex-1 w-full">
    <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
      <svg
        class="h-4 h-4 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>
    </div>
    <input
      type="text"
      placeholder="搜索提示词..."
      class="block w-full pl-10 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all outline-none"
      value={searchQuery}
      oninput={(e) => onSearchChange(e.currentTarget.value)}
    />
  </div>

  <!-- Sort & Actions -->
  <div class="flex items-center gap-2 w-full md:w-auto">
    <select
      class="flex-1 md:flex-none px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none transition-all"
      value={sortOrder}
      onchange={(e) => onSortChange(e.currentTarget.value as 'newest' | 'oldest')}
    >
      <option value="newest">最新优先</option>
      <option value="oldest">最早优先</option>
    </select>

    <button
      type="button"
      class="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-lg transition-all duration-200 hover:scale-105 flex items-center gap-2 px-4"
      onclick={onClearAll}
      title="清空所有历史记录"
    >
      <IconTrash size={18} />
      <span class="text-sm font-bold hidden sm:inline">清空</span>
    </button>
  </div>
</div>
