// 历史记录元数据存储管理
import { STORAGE_KEYS } from '$lib/constants/storage';
import type { HistoryMetaV1, HistorySettings, HistoryRun, HistoryImageMeta } from './types';
import { createEmptyHistoryMeta, DEFAULT_HISTORY_SETTINGS } from './types';

/**
 * 规范化单个 Run
 */
function normalizeRun(run: unknown): HistoryRun | null {
  if (!run || typeof run !== 'object') {
    return null;
  }

  const candidate = run as Partial<HistoryRun>;

  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.createdAt !== 'number' ||
    typeof candidate.prompt !== 'string' ||
    typeof candidate.model !== 'string' ||
    typeof candidate.aspectRatio !== 'string' ||
    !Array.isArray(candidate.imageIds)
  ) {
    return null;
  }

  return {
    id: candidate.id,
    createdAt: candidate.createdAt,
    prompt: candidate.prompt,
    model: candidate.model,
    aspectRatio: candidate.aspectRatio,
    imageSize: typeof candidate.imageSize === 'string' ? candidate.imageSize : undefined,
    imageIds: candidate.imageIds.filter((id) => typeof id === 'string')
  };
}

/**
 * 规范化单个 ImageMeta
 */
function normalizeImageMeta(image: unknown): HistoryImageMeta | null {
  if (!image || typeof image !== 'object') {
    return null;
  }

  const candidate = image as Partial<HistoryImageMeta>;

  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.runId !== 'string' ||
    typeof candidate.createdAt !== 'number' ||
    typeof candidate.mimeType !== 'string'
  ) {
    return null;
  }

  return {
    id: candidate.id,
    runId: candidate.runId,
    createdAt: candidate.createdAt,
    mimeType: candidate.mimeType,
    byteSize: typeof candidate.byteSize === 'number' ? candidate.byteSize : undefined,
    thumbMimeType:
      typeof candidate.thumbMimeType === 'string' ? candidate.thumbMimeType : undefined,
    thumbByteSize: typeof candidate.thumbByteSize === 'number' ? candidate.thumbByteSize : undefined
  };
}

/**
 * 规范化历史记录元数据
 */
export function normalizeHistoryMeta(data: unknown): HistoryMetaV1 {
  if (!data || typeof data !== 'object') {
    return createEmptyHistoryMeta();
  }

  const candidate = data as Partial<HistoryMetaV1>;

  // 检查版本
  if (candidate.version !== 1) {
    return createEmptyHistoryMeta();
  }

  // 规范化 runs
  const runsById: Record<string, HistoryRun> = {};
  if (candidate.runsById && typeof candidate.runsById === 'object') {
    for (const [id, run] of Object.entries(candidate.runsById)) {
      const normalized = normalizeRun(run);
      if (normalized && normalized.id === id) {
        runsById[id] = normalized;
      }
    }
  }

  // 规范化 images
  const imagesById: Record<string, HistoryImageMeta> = {};
  if (candidate.imagesById && typeof candidate.imagesById === 'object') {
    for (const [id, image] of Object.entries(candidate.imagesById)) {
      const normalized = normalizeImageMeta(image);
      if (normalized && normalized.id === id) {
        imagesById[id] = normalized;
      }
    }
  }

  // 规范化 order 数组
  const runOrder = Array.isArray(candidate.runOrder)
    ? candidate.runOrder.filter((id) => typeof id === 'string' && id in runsById)
    : [];

  const imageOrder = Array.isArray(candidate.imageOrder)
    ? candidate.imageOrder.filter((id) => typeof id === 'string' && id in imagesById)
    : [];

  return {
    version: 1,
    runOrder,
    imageOrder,
    runsById,
    imagesById,
    updatedAt: typeof candidate.updatedAt === 'number' ? candidate.updatedAt : Date.now()
  };
}

/**
 * 从 localStorage 加载历史记录元数据
 */
export function loadHistoryMeta(): HistoryMetaV1 {
  if (typeof window === 'undefined') {
    return createEmptyHistoryMeta();
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEYS.HISTORY_META);
    if (!saved) {
      return createEmptyHistoryMeta();
    }

    const parsed = JSON.parse(saved);
    return normalizeHistoryMeta(parsed);
  } catch (error) {
    console.warn('Failed to load history meta:', error);
    return createEmptyHistoryMeta();
  }
}

/**
 * 保存历史记录元数据到 localStorage
 */
export function saveHistoryMeta(meta: HistoryMetaV1): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const updated = {
      ...meta,
      updatedAt: Date.now()
    };
    localStorage.setItem(STORAGE_KEYS.HISTORY_META, JSON.stringify(updated));
  } catch (error) {
    console.error('Failed to save history meta:', error);
    throw error;
  }
}

/**
 * 规范化历史记录设置
 */
export function normalizeHistorySettings(data: unknown): HistorySettings {
  if (!data || typeof data !== 'object') {
    return { ...DEFAULT_HISTORY_SETTINGS };
  }

  const candidate = data as Partial<HistorySettings>;

  return {
    maxRuns:
      typeof candidate.maxRuns === 'number' && candidate.maxRuns > 0
        ? candidate.maxRuns
        : DEFAULT_HISTORY_SETTINGS.maxRuns,
    maxImages:
      typeof candidate.maxImages === 'number' && candidate.maxImages > 0
        ? candidate.maxImages
        : DEFAULT_HISTORY_SETTINGS.maxImages,
    maxTotalBytes:
      typeof candidate.maxTotalBytes === 'number' && candidate.maxTotalBytes > 0
        ? candidate.maxTotalBytes
        : DEFAULT_HISTORY_SETTINGS.maxTotalBytes
  };
}

/**
 * 从 localStorage 加载历史记录设置
 */
export function loadHistorySettings(): HistorySettings {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_HISTORY_SETTINGS };
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEYS.HISTORY_SETTINGS);
    if (!saved) {
      return { ...DEFAULT_HISTORY_SETTINGS };
    }

    const parsed = JSON.parse(saved);
    return normalizeHistorySettings(parsed);
  } catch (error) {
    console.warn('Failed to load history settings:', error);
    return { ...DEFAULT_HISTORY_SETTINGS };
  }
}

/**
 * 保存历史记录设置到 localStorage
 */
export function saveHistorySettings(settings: HistorySettings): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY_SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save history settings:', error);
    throw error;
  }
}
