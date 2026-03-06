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

  let truncatedUrl = $derived(
    apiUrl.length > 35 ? apiUrl.slice(0, 32) + '...' : apiUrl || '未配置'
  );

  let currentModelLabel = $derived(MODELS.find((m) => m.id === model)?.label ?? model);
</script>

<div class="glass-card rounded-xl p-6 lg:p-4 animate-fade-in-up">
  <!-- 标题 -->
  <div class="flex items-center gap-2 mb-4 lg:mb-3">
    <div class="w-1 h-6 bg-linear-to-b from-amber-500 to-orange-500 rounded-full"></div>
    <h2 class="text-xl font-bold text-foreground">API 配置</h2>
  </div>

  <!-- 当前配置摘要条 -->
  <div class="mb-4 p-3 bg-muted/50 rounded-lg">
    <div class="flex flex-wrap gap-2 text-sm">
      <span class="px-2 py-1 bg-background rounded-md flex items-center gap-1">
        <span class="text-muted-foreground">📍</span>
        <span class="font-medium">{truncatedUrl}</span>
      </span>
      <span class="px-2 py-1 bg-background rounded-md flex items-center gap-1">
        <span class="text-muted-foreground">🔑</span>
        <span class="font-medium">{maskedCurrentKey}</span>
      </span>
      <span class="px-2 py-1 bg-background rounded-md flex items-center gap-1">
        <span class="text-muted-foreground">🤖</span>
        <span class="font-medium">{currentModelLabel}</span>
      </span>
    </div>
  </div>

  <!-- 基础区域 -->
  <div class="space-y-4 lg:space-y-3">
    <!-- API 密钥输入 -->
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
          placeholder="请输入 API 密钥"
        />
        {#if showApiKeyHint}
          <p class="text-xs text-warning mt-2 ml-1 animate-fade-in-down">
            ⚠️ 需要填写 API 密钥才能生成图片
          </p>
        {/if}
      </div>
    </div>

    <!-- 模型选择 -->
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
    </div>
  </div>

  <!-- 高级/管理区域（折叠） -->
  <details class="group mt-4">
    <summary
      class="cursor-pointer flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors"
    >
      <span class="text-sm font-semibold flex items-center gap-2">
        <svg
          class="w-4 h-4 text-muted-foreground"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
        高级设置与管理
      </span>
      <svg
        class="w-5 h-5 text-muted-foreground transition-transform group-open:rotate-180"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </summary>

    <div class="mt-3 space-y-4 lg:space-y-3 p-4 bg-muted/20 rounded-lg">
      <!-- 地址管理 -->
      <div class="space-y-3">
        <h3 class="text-sm font-semibold text-foreground flex items-center gap-2">
          <svg class="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z"
              clip-rule="evenodd"
            />
          </svg>
          API 地址管理
        </h3>

        <!-- 地址选择 + 操作按钮 -->
        <div class="flex gap-2">
          <select
            id="apiConfigSelect"
            class="enhanced-select flex-1"
            value={selectedApiConfigId}
            onchange={(e) => onSelectApiConfig(e.currentTarget.value)}
          >
            {#each apiConfigs as config, index (config.id)}
              <option value={config.id}>地址 {index + 1}</option>
            {/each}
          </select>
          <button
            type="button"
            class="text-xs font-semibold px-3 py-2 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
            onclick={onAddApiConfig}
            aria-label="新增 API 地址"
          >
            + 新增
          </button>
          <button
            type="button"
            class="text-xs font-semibold px-3 py-2 rounded-lg border border-destructive/40 text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            onclick={() => onRemoveApiConfig(selectedApiConfigId)}
            disabled={apiConfigs.length <= 1}
            aria-label="删除当前 API 地址"
            title={apiConfigs.length <= 1 ? '至少保留一个地址' : '删除当前地址'}
          >
            删除
          </button>
        </div>

        <!-- API URL 输入 -->
        <div>
          <label for="apiUrl" class="block text-xs font-medium text-muted-foreground mb-1.5">
            API 地址
          </label>
          <input
            id="apiUrl"
            type="text"
            class="enhanced-input text-sm"
            value={apiUrl}
            oninput={(e) => onApiUrlChange(e.currentTarget.value)}
            placeholder="https://generativelanguage.googleapis.com/v1beta"
          />
          <p class="text-xs text-muted-foreground mt-1.5 ml-1">💡 支持自定义中转服务</p>
        </div>
      </div>

      <!-- 密钥管理 -->
      <div class="space-y-3">
        <h3 class="text-sm font-semibold text-foreground flex items-center gap-2">
          <svg class="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
            <path
              fill-rule="evenodd"
              d="M18 8a6 6 0 01-7.743 5.743L10 14l-1 1-1 1H6v2H2v-4l4.257-4.257A6 6 0 1118 8zm-6-4a1 1 0 100 2 2 2 0 012 2 1 1 0 102 0 4 4 0 00-4-4z"
              clip-rule="evenodd"
            />
          </svg>
          API 密钥管理
        </h3>

        {#if selectedConfig}
          <!-- 密钥选择 + 操作按钮 -->
          <div class="flex gap-2">
            <select
              id="apiKeySelect"
              class="enhanced-select flex-1"
              value={String(selectedKeyIndex)}
              onchange={(e) => onSelectApiKey(Number(e.currentTarget.value))}
            >
              {#if selectedConfig.keys.length === 0}
                <option value="-1">暂无密钥</option>
              {:else}
                {#each selectedConfig.keys as key, index (`${selectedConfig.id}-${index}`)}
                  <option value={index}>
                    密钥 {index + 1} · {key ? `••••••${key.slice(-4)}` : '未填写'}
                  </option>
                {/each}
              {/if}
            </select>
            <button
              type="button"
              class="text-xs font-semibold px-3 py-2 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
              onclick={onAddApiKey}
              aria-label="新增 API 密钥"
            >
              + 新增
            </button>
            <button
              type="button"
              class="text-xs font-semibold px-3 py-2 rounded-lg border border-destructive/40 text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              onclick={() => onRemoveApiKey(selectedKeyIndex)}
              disabled={selectedConfig.keys.length === 0 || selectedKeyIndex < 0}
              aria-label="删除当前 API 密钥"
            >
              删除
            </button>
          </div>

          <p class="text-xs text-muted-foreground ml-1">💡 可管理多个密钥，随时切换使用</p>
        {/if}
      </div>
    </div>
  </details>
</div>
