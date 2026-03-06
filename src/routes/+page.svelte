<script lang="ts">
  import { generateImage } from '$lib/api';
  import ConfigPanel from '$lib/components/ConfigPanel.svelte';
  import ImageGallery from '$lib/components/ImageGallery.svelte';
  import PromptPanel from '$lib/components/PromptPanel.svelte';
  import Toast from '$lib/components/Toast.svelte';
  import { pushToast } from '$lib/stores/toast';
  import { STORAGE_KEYS } from '$lib/constants/storage';
  import { onMount } from 'svelte';
  import { themeMode, setThemeMode } from '$lib/stores/theme';
  import { supportsImageSize } from '$lib/models';
  // 状态管理
  let apiUrl = $state('https://generativelanguage.googleapis.com/v1beta');
  let apiKey = $state('');
  let model = $state('gemini-2.5-flash-image');
  let prompt = $state('');
  let aspectRatio = $state('1:1');
  let imageSize = $state('1K');
  let isGenerating = $state(false);
  let generatedImages = $state<string[]>([]);
  let error = $state<string | null>(null);

  // 从 localStorage 加载设置
  onMount(() => {
    if (typeof window !== 'undefined') {
      const savedApiUrl = localStorage.getItem(STORAGE_KEYS.API_URL);
      const savedApiKey = localStorage.getItem(STORAGE_KEYS.API_KEY);
      const savedModel = localStorage.getItem(STORAGE_KEYS.MODEL);

      if (savedApiUrl) apiUrl = savedApiUrl;
      if (savedApiKey) apiKey = savedApiKey;
      if (savedModel) model = savedModel;
    }
  });

  // 保存到 localStorage 的辅助函数
  function saveToStorage(key: string, value: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, value);
    }
  }

  // 事件处理函数
  function handleApiUrlChange(value: string) {
    apiUrl = value;
    saveToStorage(STORAGE_KEYS.API_URL, value);
  }

  function handleApiKeyChange(value: string) {
    apiKey = value;
    saveToStorage(STORAGE_KEYS.API_KEY, value);
  }

  function handleModelChange(value: string) {
    model = value;
    saveToStorage(STORAGE_KEYS.MODEL, value);
  }

  function handlePromptChange(value: string) {
    prompt = value;
  }

  function handleAspectRatioChange(value: string) {
    aspectRatio = value;
  }

  function handleImageSizeChange(value: string) {
    imageSize = value;
  }

  // 生成图片
  async function handleGenerate() {
    if (!apiKey.trim()) {
      error = '请先输入 API 密钥';
      pushToast({ message: '请先配置 API 密钥', type: 'warning' });
      return;
    }

    if (!prompt.trim()) {
      error = '请先输入提示词';
      pushToast({ message: '请先输入提示词', type: 'warning' });
      return;
    }

    isGenerating = true;
    error = null;
    generatedImages = [];
    pushToast({ message: '开始生成图片...', type: 'info' });

    try {
      const images = await generateImage({
        apiUrl,
        apiKey,
        model,
        prompt,
        aspectRatio,
        ...(supportsImageSize(model) ? { imageSize } : {})
      });

      generatedImages = images;
      pushToast({ message: '成功生成图片!', type: 'success' });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : '生成图片时发生未知错误';
      error = errorMsg;
      pushToast({ message: errorMsg, type: 'error', duration: 6000 });
    } finally {
      isGenerating = false;
    }
  }
</script>

<svelte:head>
  <title>Nano Banana UI - Gemini 图片生成</title>
  <meta name="description" content="Google Gemini API 图片生成前端界面" />
</svelte:head>

<div class="min-h-screen bg-linear-to-br from-amber-50 via-orange-50 to-yellow-100">
  <!-- 顶部装饰条 -->
  <div class="h-1.5 bg-linear-to-r from-yellow-400 via-amber-500 to-orange-500"></div>

  <div class="py-8 px-4 sm:px-6 lg:px-8">
    <div class="max-w-6xl mx-auto">
      <!-- 标题区域 -->
      <div class="relative text-center mb-10">
        <!-- 主题选择器 - 桌面端右上角 -->
        <div class="absolute top-0 right-0 hidden lg:block">
          <select
            class="enhanced-select w-auto text-sm"
            value={$themeMode}
            onchange={(e) => setThemeMode(e.currentTarget.value as 'system' | 'light' | 'dark')}
          >
            <option value="system">跟随系统</option>
            <option value="light">浅色</option>
            <option value="dark">深色</option>
          </select>
        </div>

        <div class="inline-flex items-center justify-center mb-4">
          <div class="relative">
            <div
              class="w-16 h-16 bg-linear-to-br from-yellow-400 to-amber-500 rounded-2xl rotate-3 shadow-lg"
            ></div>
            <div
              class="absolute inset-0 w-16 h-16 bg-linear-to-br from-amber-400 to-orange-500 rounded-2xl -rotate-3 shadow-lg opacity-80"
            ></div>
            <span class="absolute inset-0 flex items-center justify-center text-3xl">🍌</span>
          </div>
        </div>
        <h1
          class="text-4xl sm:text-5xl font-extrabold bg-linear-to-r from-amber-600 via-orange-500 to-yellow-500 bg-clip-text text-transparent mb-3"
        >
          Nano Banana UI
        </h1>
        <p class="text-muted-foreground text-lg">基于 Google Gemini API 的 AI 图片生成工具</p>
      </div>

      <!-- 主题选择器 - 移动端 -->
      <div class="flex justify-center mb-6 lg:hidden">
        <select
          class="enhanced-select w-48 text-sm"
          value={$themeMode}
          onchange={(e) => setThemeMode(e.currentTarget.value as 'system' | 'light' | 'dark')}
        >
          <option value="system">跟随系统</option>
          <option value="light">浅色</option>
          <option value="dark">深色</option>
        </select>
      </div>

      <!-- 主要内容区域 -->
      <div class="space-y-6 lg:grid lg:grid-cols-[420px_1fr] lg:gap-6">
        <!-- 左列:配置和提示词 -->
        <div class="space-y-6">
          <!-- 配置面板 -->
          <ConfigPanel
            {apiUrl}
            {apiKey}
            {model}
            onApiUrlChange={handleApiUrlChange}
            onApiKeyChange={handleApiKeyChange}
            onModelChange={handleModelChange}
          />

          <!-- 提示词面板 -->
          <PromptPanel
            {prompt}
            {aspectRatio}
            {model}
            {imageSize}
            {isGenerating}
            onPromptChange={handlePromptChange}
            onAspectRatioChange={handleAspectRatioChange}
            onImageSizeChange={handleImageSizeChange}
            onGenerate={handleGenerate}
          />
        </div>

        <!-- 右列:图片展示 -->
        <ImageGallery images={generatedImages} {error} {isGenerating} />
      </div>

      <!-- 页脚 -->
      <div class="text-center mt-12 pb-8 animate-fade-in-up delay-300">
        <div
          class="inline-flex items-center gap-2 px-4 py-2 bg-card/60 backdrop-blur-sm rounded-full shadow-sm hover:shadow-md transition-all"
        >
          <span class="text-sm text-muted-foreground">Powered by</span>
          <a
            href="https://ai.google.dev/gemini-api/docs/image-generation"
            target="_blank"
            rel="noopener noreferrer"
            class="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
          >
            Google Gemini API
          </a>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- Toast 通知 -->
<Toast />
