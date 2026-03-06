<script lang="ts">
  import { MODELS } from '$lib/models';

  interface ApiConfig {
    id: string;
    url: string;
    keys: string[];
    selectedKeyIndex: number;
  }

  interface Props {
    apiConfigs: ApiConfig[];
    selectedApiConfigId: string;
    apiUrl: string;
    apiKey: string;
    model: string;
    onSelectApiConfig: (id: string) => void;
    onAddApiConfig: () => void;
    onRemoveApiConfig: (id: string) => void;
    onApiUrlChange: (value: string) => void;
    onSelectApiKey: (index: number) => void;
    onAddApiKey: () => void;
    onRemoveApiKey: (index: number) => void;
    onApiKeyChange: (value: string) => void;
    onModelChange: (value: string) => void;
  }

  let {
    apiConfigs,
    selectedApiConfigId,
    apiUrl,
    apiKey,
    model,
    onSelectApiConfig,
    onAddApiConfig,
    onRemoveApiConfig,
    onApiUrlChange,
    onSelectApiKey,
    onAddApiKey,
    onRemoveApiKey,
    onApiKeyChange,
    onModelChange
  }: Props = $props();

  let selectedConfig = $derived(
    apiConfigs.find((config) => config.id === selectedApiConfigId) ?? apiConfigs[0] ?? null
  );

  let selectedKeyIndex = $derived(selectedConfig?.selectedKeyIndex ?? -1);
  let isApiKeyFocused = $state(false);
  let showApiKeyHint = $derived(isApiKeyFocused && !apiKey.trim());
  let maskedCurrentKey = $derived(apiKey ? `••••••${apiKey.slice(-4)}` : '未填写');
</script>

<div class="glass-card rounded-xl p-6 animate-fade-in-up">
  <div class="flex items-center justify-between gap-3 mb-5">
    <div class="flex items-center gap-2">
      <div class="w-1 h-6 bg-linear-to-b from-amber-500 to-orange-500 rounded-full"></div>
      <h2 class="text-xl font-bold text-foreground">API 配置</h2>
    </div>
    <button
      type="button"
      class="text-xs font-semibold px-3 py-1.5 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
      onclick={onAddApiConfig}
      aria-label="新增 API 地址"
    >
      + 新增地址
    </button>
  </div>

  <div class="space-y-5">
    <div class="group">
      <label for="apiConfigSelect" class="block text-sm font-semibold text-foreground mb-2"
        >地址列表</label
      >
      <div class="flex gap-2">
        <select
          id="apiConfigSelect"
          class="enhanced-select"
          value={selectedApiConfigId}
          onchange={(e) => onSelectApiConfig(e.currentTarget.value)}
        >
          {#each apiConfigs as config, index (config.id)}
            <option value={config.id}>地址 {index + 1} · {config.url || '未填写 URL'}</option>
          {/each}
        </select>

        <button
          type="button"
          class="text-xs font-semibold px-3 py-2 rounded-lg border border-destructive/40 text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          onclick={() => onRemoveApiConfig(selectedApiConfigId)}
          disabled={apiConfigs.length <= 1}
          aria-label="删除当前 API 地址"
          title={apiConfigs.length <= 1 ? '至少保留一个地址' : '删除当前地址'}
        >
          删除地址
        </button>
      </div>
      <p class="text-xs text-muted-foreground mt-2 ml-1">
        每个地址可绑定多个 API 密钥，可随时切换与删除
      </p>
    </div>

    <div class="group">
      <label for="apiUrl" class="block text-sm font-semibold text-foreground mb-2">
        <span class="inline-flex items-center gap-1">
          <svg class="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z"
              clip-rule="evenodd"
            />
          </svg>
          API 地址
        </span>
      </label>
      <input
        id="apiUrl"
        type="text"
        class="enhanced-input"
        value={apiUrl}
        oninput={(e) => onApiUrlChange(e.currentTarget.value)}
        placeholder="https://generativelanguage.googleapis.com/v1beta"
      />
      <p class="text-xs text-muted-foreground mt-2 ml-1">💡 支持自定义中转服务地址</p>
    </div>

    <div class="group">
      <div class="flex items-center justify-between mb-2">
        <label for="apiKeySelect" class="block text-sm font-semibold text-foreground"
          >密钥列表</label
        >
        <button
          type="button"
          class="text-xs font-semibold px-2.5 py-1 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
          onclick={onAddApiKey}
          aria-label="新增 API 密钥"
        >
          + 新增密钥
        </button>
      </div>

      {#if selectedConfig}
        <div class="flex gap-2">
          <select
            id="apiKeySelect"
            class="enhanced-select"
            value={String(selectedKeyIndex)}
            onchange={(e) => onSelectApiKey(Number(e.currentTarget.value))}
          >
            {#if selectedConfig.keys.length === 0}
              <option value="-1">暂无密钥</option>
            {:else}
              {#each selectedConfig.keys as key, index (`${selectedConfig.id}-${index}`)}
                <option value={index}
                  >密钥 {index + 1} · {key ? `••••••${key.slice(-4)}` : '未填写'}</option
                >
              {/each}
            {/if}
          </select>

          <button
            type="button"
            class="text-xs font-semibold px-3 py-2 rounded-lg border border-destructive/40 text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            onclick={() => onRemoveApiKey(selectedKeyIndex)}
            disabled={selectedConfig.keys.length === 0 || selectedKeyIndex < 0}
            aria-label="删除当前 API 密钥"
          >
            删除密钥
          </button>
        </div>
      {/if}

      <p class="text-xs text-muted-foreground mt-2 ml-1">当前密钥：{maskedCurrentKey}</p>
    </div>

    <div class="group">
      <label for="apiKey" class="block text-sm font-semibold text-foreground mb-2">
        <span class="inline-flex items-center gap-1">
          <svg class="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z"
              clip-rule="evenodd"
            />
          </svg>
          API 密钥
          <span class="text-destructive">*</span>
        </span>
      </label>
      <div class="relative">
        <input
          id="apiKey"
          type="password"
          class="enhanced-input {showApiKeyHint ? 'border-primary ring-4 ring-primary/20' : ''}"
          value={apiKey}
          oninput={(e) => onApiKeyChange(e.currentTarget.value)}
          onfocus={() => (isApiKeyFocused = true)}
          onblur={() => (isApiKeyFocused = false)}
          placeholder="请输入当前选中密钥"
        />
        {#if showApiKeyHint}
          <p class="text-xs text-warning mt-2 ml-1 animate-fade-in-down">
            ⚠️ 需要填写 API 密钥才能生成图片
          </p>
        {/if}
      </div>
    </div>

    <div class="group">
      <label for="model" class="block text-sm font-semibold text-foreground mb-2">
        <span class="inline-flex items-center gap-1">
          <svg class="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
            <path d="M13 7H7v6h6V7z" />
            <path
              fill-rule="evenodd"
              d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z"
              clip-rule="evenodd"
            />
          </svg>
          模型选择
        </span>
      </label>
      <select
        id="model"
        class="enhanced-select"
        value={model}
        onchange={(e) => onModelChange(e.currentTarget.value)}
      >
        {#each MODELS as modelConfig (modelConfig.id)}
          <option value={modelConfig.id}>{modelConfig.label}</option>
        {/each}
      </select>
      <p class="text-xs text-muted-foreground mt-2 ml-1">🤖 选择适合的 Gemini 图像生成模型</p>
    </div>
  </div>
</div>
