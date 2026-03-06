# 模型配置系统使用指南

## 概述

本项目已重构为统一的模型配置管理系统，新增模型只需在 `src/lib/models.ts` 中添加配置即可，无需修改其他代码。

## 架构设计

### 核心文件

- **`src/lib/models.ts`** - 模型配置中心（唯一需要修改的地方）
- **`src/lib/components/ConfigPanel.svelte`** - 自动读取模型列表
- **`src/lib/components/PromptPanel.svelte`** - 自动适配模型能力
- **`src/routes/+page.svelte`** - 自动处理参数传递
- **`src/lib/api.ts`** - API 调用逻辑

### 配置流程

```
models.ts (配置) → ConfigPanel (显示) → PromptPanel (UI适配) → +page.svelte (参数) → api.ts (API调用)
```

## 如何添加新模型

### 步骤 1: 在 `models.ts` 中添加配置

打开 `src/lib/models.ts`，在 `MODELS` 数组中添加新模型配置：

```typescript
export const MODELS: ModelConfig[] = [
  // ... 现有模型 ...

  // 新模型示例
  {
    id: 'gemini-4-ultra-image', // 模型 ID（必须与 API 一致）
    label: 'Gemini 4 Ultra', // 显示名称
    capabilities: {
      supportsImageSize: true, // 是否支持自定义图片尺寸
      supportedAspectRatios: EXTENDED_ASPECT_RATIOS, // 支持的宽高比
      supportedImageSizes: ['1K', '2K', '4K', '8K'], // 支持的图片尺寸
      defaultImageSize: '2K', // 默认图片尺寸
      maxResolution: '最高 8K', // 最大分辨率描述
      pricing: '$0.200/张' // 价格信息
    }
  }
];
```

### 步骤 2: 完成！

就这么简单！系统会自动：

✅ 在模型选择下拉框中显示新模型  
✅ 根据模型能力显示/隐藏 imageSize 选项  
✅ 根据模型过滤可用的宽高比选项  
✅ 根据模型过滤可用的图片尺寸选项  
✅ 正确传递参数到 API

## 配置选项说明

### ModelCapabilities 接口

| 字段                    | 类型     | 说明                   | 示例                     |
| ----------------------- | -------- | ---------------------- | ------------------------ |
| `supportsImageSize`     | boolean  | 是否支持自定义图片尺寸 | `true` / `false`         |
| `supportedAspectRatios` | string[] | 支持的宽高比列表       | `STANDARD_ASPECT_RATIOS` |
| `supportedImageSizes`   | string[] | 支持的图片尺寸列表     | `['1K', '2K', '4K']`     |
| `defaultImageSize`      | string   | 默认图片尺寸           | `'1K'`                   |
| `maxResolution`         | string   | 最大分辨率描述         | `'最高 4K'`              |
| `pricing`               | string   | 价格信息               | `'$0.067/张'`            |

### 预定义常量

#### 宽高比选项

```typescript
// 标准宽高比（10种）
STANDARD_ASPECT_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];

// 扩展宽高比（14种，包含标准 + 额外4种）
EXTENDED_ASPECT_RATIOS = [...STANDARD_ASPECT_RATIOS, '1:2', '2:1', '5:3', '3:5'];
```

#### 图片尺寸选项

```typescript
IMAGE_SIZES = ['1K', '2K', '4K'];
```

## 工具函数

`models.ts` 提供了以下工具函数供其他组件使用：

```typescript
// 获取模型配置
getModelConfig(modelId: string): ModelConfig | undefined

// 检查是否支持图片尺寸配置
supportsImageSize(modelId: string): boolean

// 获取支持的宽高比
getSupportedAspectRatios(modelId: string): string[]

// 获取支持的图片尺寸
getSupportedImageSizes(modelId: string): string[]

// 获取默认图片尺寸
getDefaultImageSize(modelId: string): string
```

## 实际示例

### 示例 1: 添加仅支持标准宽高比的模型

```typescript
{
  id: 'gemini-2.5-flash-image',
  label: 'Gemini 2.5 Flash',
  capabilities: {
    supportsImageSize: false,  // 不支持自定义尺寸
    supportedAspectRatios: STANDARD_ASPECT_RATIOS,
    supportedImageSizes: ['1K'],  // 固定 1K
    defaultImageSize: '1K',
    maxResolution: '~1024px',
    pricing: '$0.039/张'
  }
}
```

**效果：**

- UI 不显示 imageSize 选择器
- 仅显示 10 种标准宽高比
- API 调用时不传递 imageSize 参数

### 示例 2: 添加支持扩展宽高比和多种尺寸的模型

```typescript
{
  id: 'gemini-3.1-flash-image-preview',
  label: 'Gemini 3.1 Flash (预览)',
  capabilities: {
    supportsImageSize: true,  // 支持自定义尺寸
    supportedAspectRatios: EXTENDED_ASPECT_RATIOS,  // 14种宽高比
    supportedImageSizes: IMAGE_SIZES,  // 1K/2K/4K
    defaultImageSize: '1K',
    maxResolution: '最高 4K',
    pricing: '$0.067/张'
  }
}
```

**效果：**

- UI 显示 imageSize 选择器
- 显示 14 种扩展宽高比（包含 1:2, 2:1, 5:3, 3:5）
- 可选择 1K/2K/4K 尺寸
- API 调用时传递 imageSize 参数

### 示例 3: 添加支持超高分辨率的未来模型

```typescript
{
  id: 'gemini-5-pro-image',
  label: 'Gemini 5 Pro',
  capabilities: {
    supportsImageSize: true,
    supportedAspectRatios: EXTENDED_ASPECT_RATIOS,
    supportedImageSizes: ['1K', '2K', '4K', '8K', '16K'],  // 支持超高分辨率
    defaultImageSize: '4K',  // 默认 4K
    maxResolution: '最高 16K',
    pricing: '$0.500/张'
  }
}
```

**效果：**

- UI 显示 imageSize 选择器，包含 8K 和 16K 选项
- 默认选中 4K
- 其他功能自动适配

## 注意事项

### 1. 模型 ID 必须与 API 一致

```typescript
id: 'gemini-2.5-flash-image'; // ✅ 正确：与 API 模型名称一致
id: 'gemini-flash'; // ❌ 错误：API 无法识别
```

### 2. 宽高比必须是字符串格式

```typescript
supportedAspectRatios: ['1:1', '16:9']; // ✅ 正确
supportedAspectRatios: [1, 16 / 9]; // ❌ 错误
```

### 3. 图片尺寸选项必须在 UI 映射中存在

如果添加新的尺寸选项（如 '8K'），需要在 `PromptPanel.svelte` 中添加对应的显示配置：

```typescript
const imageSizeOptions = [
  { value: '1K', label: '1K', icon: '📐' },
  { value: '2K', label: '2K', icon: '📏' },
  { value: '4K', label: '4K', icon: '📊' },
  { value: '8K', label: '8K', icon: '📈' } // 新增
];
```

### 4. 宽高比选项必须在 UI 映射中存在

如果添加新的宽高比（如 '32:9'），需要在 `PromptPanel.svelte` 中添加对应的显示配置：

```typescript
const aspectRatioOptions = [
  // ... 现有选项 ...
  { value: '32:9', label: '32:9 超超宽', icon: '🖥️' } // 新增
];
```

## 测试清单

添加新模型后，请验证以下功能：

- [ ] 模型在配置面板的下拉框中正确显示
- [ ] 选择模型后，imageSize 选项根据配置正确显示/隐藏
- [ ] 宽高比选项根据模型配置正确过滤
- [ ] 图片尺寸选项根据模型配置正确过滤
- [ ] 生成图片时参数正确传递到 API
- [ ] API 调用成功，返回正确的图片

## 常见问题

### Q: 如何临时禁用某个模型？

A: 在 `models.ts` 中注释掉该模型的配置即可：

```typescript
export const MODELS: ModelConfig[] = [
  // {
  //   id: 'gemini-old-model',
  //   label: 'Old Model',
  //   capabilities: { ... }
  // },
  {
    id: 'gemini-new-model',
    label: 'New Model',
    capabilities: { ... }
  }
];
```

### Q: 如何修改现有模型的能力？

A: 直接修改 `models.ts` 中对应模型的 `capabilities` 配置即可，无需修改其他文件。

### Q: 如何添加自定义宽高比？

A:

1. 在 `models.ts` 中定义新的宽高比数组
2. 在 `PromptPanel.svelte` 的 `aspectRatioOptions` 中添加显示配置
3. 在模型配置中使用新的宽高比数组

## 总结

通过统一的配置管理系统，新增模型的工作量从**修改 4-5 个文件**减少到**仅修改 1 个文件**，大大提高了可维护性和扩展性。
