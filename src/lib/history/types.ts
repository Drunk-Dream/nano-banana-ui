// 历史记录数据类型定义

/**
 * 单次生成批次
 */
export interface HistoryRun {
  id: string;
  createdAt: number;
  prompt: string;
  model: string;
  aspectRatio: string;
  imageSize?: string;
  imageIds: string[];
}

/**
 * 单张图片元数据
 */
export interface HistoryImageMeta {
  id: string;
  runId: string;
  createdAt: number;
  mimeType: string;
  byteSize?: number;
  thumbMimeType?: string;
  thumbByteSize?: number;
}

/**
 * 历史记录元数据 V1
 */
export interface HistoryMetaV1 {
  version: 1;
  runOrder: string[]; // 倒序(最新在前)
  imageOrder: string[]; // 倒序(最新在前)
  runsById: Record<string, HistoryRun>;
  imagesById: Record<string, HistoryImageMeta>;
  updatedAt: number;
}

/**
 * 历史记录设置
 */
export interface HistorySettings {
  maxRuns: number;
  maxImages: number;
  maxTotalBytes: number;
}

/**
 * 历史记录统计信息
 */
export interface HistoryStats {
  totalRuns: number;
  totalImages: number;
  estimatedBytes: number;
  storageUsage?: {
    usage: number;
    quota: number;
    percentage: number;
  };
}

/**
 * IndexedDB 中存储的完整图片
 */
export interface HistoryFullImage {
  id: string;
  runId: string;
  createdAt: number;
  mimeType: string;
  blob: Blob;
}

/**
 * IndexedDB 中存储的缩略图
 */
export interface HistoryThumbImage {
  id: string;
  mimeType: string;
  blob: Blob;
}

/**
 * 默认设置
 */
export const DEFAULT_HISTORY_SETTINGS: HistorySettings = {
  maxRuns: 50,
  maxImages: 200,
  maxTotalBytes: 200 * 1024 * 1024 // 200MB
};

/**
 * 创建空的历史记录元数据
 */
export function createEmptyHistoryMeta(): HistoryMetaV1 {
  return {
    version: 1,
    runOrder: [],
    imageOrder: [],
    runsById: {},
    imagesById: {},
    updatedAt: Date.now()
  };
}
