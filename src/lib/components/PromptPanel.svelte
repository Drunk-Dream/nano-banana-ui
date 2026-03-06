<script lang="ts">
  import { supportsImageSize, getSupportedAspectRatios, getSupportedImageSizes } from '$lib/models';
  interface Props {
    prompt: string;
    aspectRatio: string;
    model: string;
    imageSize?: string;
    isGenerating: boolean;
    onPromptChange: (value: string) => void;
    onAspectRatioChange: (value: string) => void;
    onImageSizeChange?: (value: string) => void;
    onGenerate: () => void;
  }

  let {
    prompt,
    aspectRatio,
    model,
    imageSize = '1K',
    isGenerating,
    onPromptChange,
    onAspectRatioChange,
    onImageSizeChange,
    onGenerate
  }: Props = $props();

  // 宽高比选项映射
  const aspectRatioOptions = [
    { value: '1:1', label: '1:1 正方形', icon: '⬜' },
    { value: '2:3', label: '2:3 竖屏', icon: '📱' },
    { value: '3:2', label: '3:2 横屏', icon: '🖼️' },
    { value: '3:4', label: '3:4 竖屏', icon: '📄' },
    { value: '4:3', label: '4:3 横屏', icon: '🖥️' },
    { value: '4:5', label: '4:5 竖屏', icon: '📱' },
    { value: '5:4', label: '5:4 横屏', icon: '🖼️' },
    { value: '9:16', label: '9:16 竖屏', icon: '📱' },
    { value: '16:9', label: '16:9 横屏', icon: '🖥️' },
    { value: '21:9', label: '21:9 超宽', icon: '🖥️' },
    { value: '1:2', label: '1:2 竖屏', icon: '📱' },
    { value: '2:1', label: '2:1 横屏', icon: '🖼️' },
    { value: '5:3', label: '5:3 横屏', icon: '🖥️' },
    { value: '3:5', label: '3:5 竖屏', icon: '📱' }
  ];

  const imageSizeOptions = [
    { value: '1K', label: '1K', icon: '📐' },
    { value: '2K', label: '2K', icon: '📏' },
    { value: '4K', label: '4K', icon: '📊' }
  ];

  // 根据模型动态获取支持的选项
  let supportedAspectRatios = $derived(getSupportedAspectRatios(model));
  let supportedImageSizes = $derived(getSupportedImageSizes(model));
  let availableAspectRatios = $derived(
    aspectRatioOptions.filter((opt) => supportedAspectRatios.includes(opt.value))
  );
  let availableImageSizes = $derived(
    imageSizeOptions.filter((opt) => supportedImageSizes.includes(opt.value))
  );

  let promptLength = $derived(prompt.length);
  let isPromptValid = $derived(prompt.trim().length > 0);
  let showImageSize = $derived(supportsImageSize(model));
  let canGenerate = $derived(!isGenerating && isPromptValid);

  function handleKeyDown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && canGenerate) {
      e.preventDefault();
      onGenerate();
    }
  }

  function handleClear() {
    onPromptChange('');
  }
</script>

<div class="glass-card rounded-xl p-6 lg:p-4 animate-fade-in-up delay-100">
  <div class="flex items-center gap-2 mb-5 lg:mb-3">
    <div class="w-1 h-6 bg-linear-to-b from-amber-500 to-orange-500 rounded-full"></div>
    <h2 class="text-xl font-bold text-foreground">图片生成</h2>
  </div>

  <div class="space-y-5 lg:space-y-3">
    <!-- Prompt -->
    <div class="group">
      <div class="flex items-center justify-between mb-2">
        <label for="prompt" class="block text-sm font-semibold text-foreground">
          <span class="inline-flex items-center gap-1">
            <svg class="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M18 13V5a2 2 0 00-2-2H4a2 2 0 00-2 2v8a2 2 0 002 2h3l3 3 3-3h3a2 2 0 002-2zM5 7a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1zm1 3a1 1 0 100 2h3a1 1 0 100-2H6z"
                clip-rule="evenodd"
              />
            </svg>
            提示词
            <span class="text-destructive">*</span>
          </span>
        </label>
        <span class="text-xs {isPromptValid ? 'text-success' : 'text-muted-foreground'}">
          {promptLength} 字符
        </span>
      </div>
      <textarea
        id="prompt"
        rows="4"
        class="enhanced-textarea resize-y lg:resize-none lg:min-h-[5rem] lg:max-h-[5rem] {isPromptValid ? '' : 'border-input'}"
        value={prompt}
        oninput={(e) => onPromptChange(e.currentTarget.value)}
        onkeydown={handleKeyDown}
        placeholder="描述您想要生成的图片,例如:一只可爱的橘猫在阳光下的花园里玩耍,周围开满了五颜六色的花朵..."
      ></textarea>
      {#if !isPromptValid}
        <p class="text-xs text-muted-foreground mt-2 lg:mt-1 ml-1">✍️ 请描述您想要生成的图片内容</p>
      {/if}
      {#if isPromptValid}
        <button
          type="button"
          class="text-xs text-muted-foreground hover:text-foreground transition-colors mt-2 lg:mt-1 ml-1"
          onclick={handleClear}
          aria-label="清空提示词"
        >
          🗑️ 清空
        </button>
      {/if}
    </div>

    <!-- Options Area (Side-by-side on desktop) -->
    <div class="space-y-5 lg:space-y-0 lg:grid lg:gap-3"
         class:lg:grid-cols-2={showImageSize}
         class:lg:grid-cols-1={!showImageSize}>
      <!-- Aspect Ratio -->
      <div class="group">
        <label for="aspectRatio" class="block text-sm font-semibold text-foreground mb-2">
          <span class="inline-flex items-center gap-1">
            <svg class="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
              <path
                fill-rule="evenodd"
                d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                clip-rule="evenodd"
              />
            </svg>
            宽高比
          </span>
        </label>
        <select
          id="aspectRatio"
          class="enhanced-select"
          value={aspectRatio}
          onchange={(e) => onAspectRatioChange(e.currentTarget.value)}
        >
          {#each availableAspectRatios as ratio (ratio.value)}
            <option value={ratio.value}>{ratio.icon} {ratio.label}</option>
          {/each}
        </select>
      </div>

      <!-- Image Size (only for gemini-3-pro-image-preview) -->
      {#if showImageSize}
        <div class="group">
          <label for="imageSize" class="block text-sm font-semibold text-foreground mb-2">
            <span class="inline-flex items-center gap-1">
              <svg class="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fill-rule="evenodd"
                  d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"
                />
              </svg>
              图片尺寸
            </span>
          </label>
          <select
            id="imageSize"
            class="enhanced-select"
            value={imageSize}
            onchange={(e) => onImageSizeChange?.(e.currentTarget.value)}
          >
            {#each availableImageSizes as size (size.value)}
              <option value={size.value}>{size.icon} {size.label}</option>
            {/each}
          </select>
        </div>
      {/if}
    </div>

    <!-- Generate Button -->
    <button
      type="button"
      class="btn-primary mt-6 lg:mt-4"
      onclick={onGenerate}
      disabled={!canGenerate}
      aria-busy={isGenerating}
      aria-live="polite"
    >
      {#if isGenerating}
        <span class="flex items-center justify-center gap-2">
          <svg
            class="animate-spin h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"
            ></circle>
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <span>正在生成魔法中...</span>
        </span>
      {:else}
        <span class="flex items-center justify-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
            />
          </svg>
          <span>生成图片</span>
        </span>
      {/if}
    </button>
  </div>
</div>
