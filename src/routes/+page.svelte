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
  import { addRun } from '$lib/history';

  interface ApiConfig {
    id: string;
    url: string;
    keys: string[];
    selectedKeyIndex: number;
  }

  interface ApiConfigsStorage {
    selectedApiConfigId: string;
    configs: ApiConfig[];
  }

  const DEFAULT_API_URL = 'https://generativelanguage.googleapis.com/v1beta';

  function createApiConfig(url: string = DEFAULT_API_URL, keys: string[] = []): ApiConfig {
    return {
      id:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      url,
      keys,
      selectedKeyIndex: keys.length > 0 ? 0 : -1
    };
  }

  function normalizeApiConfig(config: ApiConfig): ApiConfig {
    const keys = Array.isArray(config.keys)
      ? config.keys.filter((key) => typeof key === 'string')
      : [];

    const maxIndex = keys.length - 1;
    const normalizedSelectedKeyIndex =
      keys.length === 0 ? -1 : Math.min(Math.max(config.selectedKeyIndex ?? 0, 0), maxIndex);

    return {
      id: config.id,
      url: (config.url ?? '').trim(),
      keys,
      selectedKeyIndex: normalizedSelectedKeyIndex
    };
  }

  function normalizeApiConfigsStorage(data: unknown): ApiConfigsStorage | null {
    if (!data || typeof data !== 'object') {
      return null;
    }

    const candidate = data as Partial<ApiConfigsStorage>;
    if (!Array.isArray(candidate.configs)) {
      return null;
    }

    const configs = candidate.configs
      .filter((item): item is ApiConfig => {
        return (
          !!item &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.url === 'string' &&
          Array.isArray(item.keys)
        );
      })
      .map((config) => normalizeApiConfig(config));

    if (configs.length === 0) {
      return {
        selectedApiConfigId: '',
        configs: [createApiConfig()]
      };
    }

    const selectedApiConfigId =
      typeof candidate.selectedApiConfigId === 'string' &&
      configs.some((config) => config.id === candidate.selectedApiConfigId)
        ? candidate.selectedApiConfigId
        : configs[0].id;

    return {
      selectedApiConfigId,
      configs
    };
  }

  function migrateFromLegacyStorage(): ApiConfigsStorage {
    const legacyApiUrl = localStorage.getItem(STORAGE_KEYS.API_URL) ?? DEFAULT_API_URL;
    const legacyApiKey = localStorage.getItem(STORAGE_KEYS.API_KEY) ?? '';
    const keys = legacyApiKey.trim() ? [legacyApiKey] : [];

    const config = createApiConfig(legacyApiUrl.trim() || DEFAULT_API_URL, keys);

    return {
      selectedApiConfigId: config.id,
      configs: [config]
    };
  }
  // 状态管理
  let apiConfigs = $state<ApiConfig[]>([createApiConfig()]);
  let selectedApiConfigId = $state('');
  let model = $state('gemini-2.5-flash-image');
  let prompt = $state('');
  let aspectRatio = $state('1:1');
  let imageSize = $state('1K');
  let isGenerating = $state(false);
  let generatedImages = $state<string[]>([]);
  let error = $state<string | null>(null);

  let selectedApiConfig = $derived(
    apiConfigs.find((config) => config.id === selectedApiConfigId) ?? apiConfigs[0] ?? null
  );

  let apiUrl = $derived(selectedApiConfig?.url ?? '');
  let apiKey = $derived(
    selectedApiConfig && selectedApiConfig.selectedKeyIndex >= 0
      ? (selectedApiConfig.keys[selectedApiConfig.selectedKeyIndex] ?? '')
      : ''
  );

  // 从 localStorage 加载设置
  onMount(() => {
    if (typeof window !== 'undefined') {
      const savedApiConfigs = localStorage.getItem(STORAGE_KEYS.API_CONFIGS);
      const savedModel = localStorage.getItem(STORAGE_KEYS.MODEL);

      let loaded: ApiConfigsStorage;
      if (savedApiConfigs) {
        try {
          const parsed = JSON.parse(savedApiConfigs);
          loaded = normalizeApiConfigsStorage(parsed) ?? migrateFromLegacyStorage();
        } catch {
          loaded = migrateFromLegacyStorage();
        }
      } else {
        loaded = migrateFromLegacyStorage();
      }

      apiConfigs = loaded.configs;
      selectedApiConfigId = loaded.selectedApiConfigId || loaded.configs[0]?.id || '';

      if (savedModel) model = savedModel;

      localStorage.setItem(STORAGE_KEYS.API_CONFIGS, JSON.stringify(loaded));
    }
  });

  // 保存到 localStorage 的辅助函数
  function saveToStorage(key: string, value: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, value);
    }
  }

  function saveApiConfigs(configs: ApiConfig[], activeId: string) {
    if (typeof window === 'undefined') {
      return;
    }

    const payload: ApiConfigsStorage = {
      selectedApiConfigId: activeId,
      configs
    };

    localStorage.setItem(STORAGE_KEYS.API_CONFIGS, JSON.stringify(payload));
  }

  function updateApiConfigs(updater: (configs: ApiConfig[]) => ApiConfig[], preferredId?: string) {
    const nextConfigsRaw = updater(apiConfigs);
    const nextConfigs = nextConfigsRaw.length > 0 ? nextConfigsRaw : [createApiConfig()];
    const normalizedConfigs = nextConfigs.map((config) => normalizeApiConfig(config));

    const nextSelectedId =
      preferredId && normalizedConfigs.some((config) => config.id === preferredId)
        ? preferredId
        : normalizedConfigs.some((config) => config.id === selectedApiConfigId)
          ? selectedApiConfigId
          : normalizedConfigs[0].id;

    apiConfigs = normalizedConfigs;
    selectedApiConfigId = nextSelectedId;
    saveApiConfigs(normalizedConfigs, nextSelectedId);
  }

  // 事件处理函数
  function handleSelectApiConfig(id: string) {
    if (!apiConfigs.some((config) => config.id === id)) {
      return;
    }

    selectedApiConfigId = id;
    saveApiConfigs(apiConfigs, id);
  }

  function handleAddApiConfig() {
    const config = createApiConfig();
    updateApiConfigs((configs) => [...configs, config], config.id);
  }

  function handleRemoveApiConfig(id: string) {
    updateApiConfigs(
      (configs) => configs.filter((config) => config.id !== id),
      selectedApiConfigId === id ? undefined : selectedApiConfigId
    );
  }

  function handleApiUrlChange(value: string) {
    updateApiConfigs((configs) =>
      configs.map((config) =>
        config.id === selectedApiConfigId
          ? {
              ...config,
              url: value
            }
          : config
      )
    );
  }

  function handleSelectApiKey(index: number) {
    updateApiConfigs((configs) =>
      configs.map((config) => {
        if (config.id !== selectedApiConfigId) {
          return config;
        }

        if (index < 0 || index >= config.keys.length) {
          return config;
        }

        return {
          ...config,
          selectedKeyIndex: index
        };
      })
    );
  }

  function handleAddApiKey() {
    updateApiConfigs((configs) =>
      configs.map((config) => {
        if (config.id !== selectedApiConfigId) {
          return config;
        }

        const nextKeys = [...config.keys, ''];
        return {
          ...config,
          keys: nextKeys,
          selectedKeyIndex: nextKeys.length - 1
        };
      })
    );
  }

  function handleRemoveApiKey(index: number) {
    updateApiConfigs((configs) =>
      configs.map((config) => {
        if (config.id !== selectedApiConfigId) {
          return config;
        }

        if (index < 0 || index >= config.keys.length) {
          return config;
        }

        const nextKeys = config.keys.filter((_, keyIndex) => keyIndex !== index);
        const nextSelectedKeyIndex =
          nextKeys.length === 0
            ? -1
            : config.selectedKeyIndex > index
              ? config.selectedKeyIndex - 1
              : Math.min(config.selectedKeyIndex, nextKeys.length - 1);

        return {
          ...config,
          keys: nextKeys,
          selectedKeyIndex: nextSelectedKeyIndex
        };
      })
    );
  }

  function handleApiKeyChange(value: string) {
    updateApiConfigs((configs) =>
      configs.map((config) => {
        if (config.id !== selectedApiConfigId) {
          return config;
        }

        if (config.selectedKeyIndex < 0 || config.selectedKeyIndex >= config.keys.length) {
          return {
            ...config,
            keys: [value],
            selectedKeyIndex: 0
          };
        }

        const nextKeys = config.keys.map((key, index) =>
          index === config.selectedKeyIndex ? value : key
        );

        return {
          ...config,
          keys: nextKeys
        };
      })
    );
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
    if (!apiUrl.trim()) {
      error = '请先配置 API 地址';
      pushToast({ message: '请先配置 API 地址', type: 'warning' });
      return;
    }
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
      // 自动保存到历史记录
      try {
        const result = await addRun({
          prompt,
          model,
          aspectRatio,
          imageSize: supportsImageSize(model) ? imageSize : undefined,
          images
        });
        if (!result.success) {
          console.warn('Failed to save to history:', result.error);
          if (result.error?.includes('存储空间')) {
            pushToast({ message: result.error, type: 'warning', duration: 5000 });
          }
        }
      } catch (historyError) {
        console.error('Failed to save to history:', historyError);
      }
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

<div
  class="min-h-screen lg:h-dvh lg:overflow-hidden bg-linear-to-br from-amber-50 via-orange-50 to-yellow-100"
>
  <!-- 顶部装饰条 -->
  <div class="h-1.5 shrink-0 bg-linear-to-r from-yellow-400 via-amber-500 to-orange-500"></div>

  <div class="py-8 lg:py-4 px-4 sm:px-6 lg:px-8 lg:h-[calc(100dvh-0.375rem)] lg:flex lg:flex-col">
    <div class="max-w-6xl mx-auto lg:flex lg:flex-col lg:h-full lg:w-full">
      <!-- 固定区域 -->
      <div class="shrink-0">
        <!-- 标题区域 -->
        <div class="relative text-center mb-10 lg:mb-4">
          <!-- 主题选择器 - 桌面端右上角 -->
          <div class="absolute top-0 right-0 hidden lg:flex items-center gap-4">
            <a
              href="/history"
              class="inline-flex items-center gap-2 px-4 py-2 bg-white/50 dark:bg-white/5 hover:bg-white/80 dark:hover:bg-white/10 border border-white/20 rounded-xl text-sm font-bold transition-all hover:scale-105"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              历史记录
            </a>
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

          <div class="inline-flex items-center justify-center mb-4 lg:mb-2">
            <div class="relative">
              <div
                class="w-16 h-16 lg:w-12 lg:h-12 bg-linear-to-br from-yellow-400 to-amber-500 rounded-2xl rotate-3 shadow-lg"
              ></div>
              <div
                class="absolute inset-0 w-16 h-16 lg:w-12 lg:h-12 bg-linear-to-br from-amber-400 to-orange-500 rounded-2xl -rotate-3 shadow-lg opacity-80"
              ></div>
              <span class="absolute inset-0 flex items-center justify-center text-3xl lg:text-2xl"
                >🍌</span
              >
            </div>
          </div>
          <h1
            class="text-4xl sm:text-5xl lg:text-3xl font-extrabold bg-linear-to-r from-amber-600 via-orange-500 to-yellow-500 bg-clip-text text-transparent mb-3 lg:mb-1"
          >
            Nano Banana UI
          </h1>
          <p class="text-muted-foreground text-lg lg:text-base">
            基于 Google Gemini API 的 AI 图片生成工具
          </p>
        </div>

        <!-- 主题选择器 - 移动端 -->
        <div class="flex justify-center gap-4 mb-6 lg:hidden">
          <a
            href="/history"
            class="inline-flex items-center gap-2 px-4 py-2 bg-white/50 dark:bg-white/5 hover:bg-white/80 dark:hover:bg-white/10 border border-white/20 rounded-xl text-sm font-bold transition-all hover:scale-105"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            历史记录
          </a>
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
      </div>

      <!-- 主要内容区域 -->
      <div class="flex-1 min-h-0 space-y-6 lg:space-y-0 lg:grid lg:grid-cols-[420px_1fr] lg:gap-6">
        <!-- 左列:配置和提示词 -->
        <div class="space-y-6 lg:overflow-y-auto lg:pr-2 scrollbar-thin">
          <!-- 配置面板 -->
          <ConfigPanel
            {apiConfigs}
            {selectedApiConfigId}
            {apiUrl}
            {apiKey}
            {model}
            onSelectApiConfig={handleSelectApiConfig}
            onAddApiConfig={handleAddApiConfig}
            onRemoveApiConfig={handleRemoveApiConfig}
            onApiUrlChange={handleApiUrlChange}
            onSelectApiKey={handleSelectApiKey}
            onAddApiKey={handleAddApiKey}
            onRemoveApiKey={handleRemoveApiKey}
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
        <div class="lg:overflow-y-auto lg:pr-2 scrollbar-thin">
          <ImageGallery images={generatedImages} {error} {isGenerating} />
        </div>
      </div>

      <!-- 页脚 -->
      <div class="shrink-0 text-center mt-12 lg:mt-4 pb-8 lg:pb-2 animate-fade-in-up delay-300">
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
