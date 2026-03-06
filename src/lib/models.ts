// 模型能力配置
export interface ModelCapabilities {
  supportsImageSize: boolean; // 是否支持自定义图片尺寸
  supportedAspectRatios: string[]; // 支持的宽高比
  supportedImageSizes: string[]; // 支持的图片尺寸
  defaultImageSize: string; // 默认图片尺寸
  maxResolution: string; // 最大分辨率描述
  pricing: string; // 价格信息
}

// 模型配置
export interface ModelConfig {
  id: string; // 模型 ID
  label: string; // 显示名称
  capabilities: ModelCapabilities; // 模型能力
}

// 标准宽高比选项
export const STANDARD_ASPECT_RATIOS = [
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
  '21:9'
];

// 扩展宽高比选项（某些模型支持更多）
export const EXTENDED_ASPECT_RATIOS = [...STANDARD_ASPECT_RATIOS, '1:2', '2:1', '5:3', '3:5'];

// 标准图片尺寸选项
export const IMAGE_SIZES = ['1K', '2K', '4K'];

// 模型配置列表
export const MODELS: ModelConfig[] = [
  {
    id: 'gemini-2.5-flash-image',
    label: 'Gemini 2.5 Flash',
    capabilities: {
      supportsImageSize: false,
      supportedAspectRatios: STANDARD_ASPECT_RATIOS,
      supportedImageSizes: ['1K'],
      defaultImageSize: '1K',
      maxResolution: '~1024px',
      pricing: '$0.039/张'
    }
  },
  {
    id: 'gemini-3-pro-image-preview',
    label: 'Gemini 3 Pro (预览)',
    capabilities: {
      supportsImageSize: true,
      supportedAspectRatios: STANDARD_ASPECT_RATIOS,
      supportedImageSizes: IMAGE_SIZES,
      defaultImageSize: '1K',
      maxResolution: '最高 4K',
      pricing: '$0.134/张'
    }
  },
  {
    id: 'gemini-3.1-flash-image-preview',
    label: 'Gemini 3.1 Flash (预览)',
    capabilities: {
      supportsImageSize: true,
      supportedAspectRatios: EXTENDED_ASPECT_RATIOS,
      supportedImageSizes: IMAGE_SIZES,
      defaultImageSize: '1K',
      maxResolution: '最高 4K',
      pricing: '$0.067/张'
    }
  }
];

// 工具函数：根据模型 ID 获取配置
export function getModelConfig(modelId: string): ModelConfig | undefined {
  return MODELS.find((m) => m.id === modelId);
}

// 工具函数：检查模型是否支持图片尺寸配置
export function supportsImageSize(modelId: string): boolean {
  const config = getModelConfig(modelId);
  return config?.capabilities.supportsImageSize ?? false;
}

// 工具函数：获取模型支持的宽高比
export function getSupportedAspectRatios(modelId: string): string[] {
  const config = getModelConfig(modelId);
  return config?.capabilities.supportedAspectRatios ?? STANDARD_ASPECT_RATIOS;
}

// 工具函数：获取模型支持的图片尺寸
export function getSupportedImageSizes(modelId: string): string[] {
  const config = getModelConfig(modelId);
  return config?.capabilities.supportedImageSizes ?? ['1K'];
}

// 工具函数：获取默认图片尺寸
export function getDefaultImageSize(modelId: string): string {
  const config = getModelConfig(modelId);
  return config?.capabilities.defaultImageSize ?? '1K';
}
