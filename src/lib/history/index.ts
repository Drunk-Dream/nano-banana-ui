// 历史记录核心 API
import type {
  HistoryRun,
  HistoryImageMeta,
  HistoryMetaV1,
  HistoryStats,
  HistorySettings,
  HistoryFullImage,
  HistoryThumbImage
} from './types';
import { loadHistoryMeta, saveHistoryMeta, loadHistorySettings } from './storage';
import {
  isIndexedDBAvailable,
  putFullImage,
  putThumbImage,
  getFullImage,
  getThumbImage,
  deleteFullImage,
  deleteThumbImage,
  bulkDeleteImages,
  clearAll as clearAllIDB
} from './idb';

/**
 * 解析 data URL
 */
function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return null;
  }
  return {
    mimeType: match[1],
    base64: match[2]
  };
}

/**
 * Base64 转 Blob
 */
function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}

/**
 * 生成缩略图
 */
async function generateThumbnail(
  blob: Blob,
  maxSize: number = 256
): Promise<{ blob: Blob; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);

    img.onload = () => {
      URL.revokeObjectURL(url);

      // 计算缩略图尺寸
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxSize) {
          height = (height * maxSize) / width;
          width = maxSize;
        }
      } else {
        if (height > maxSize) {
          width = (width * maxSize) / height;
          height = maxSize;
        }
      }

      // 创建 canvas
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // 转换为 WebP
      canvas.toBlob(
        (thumbBlob) => {
          if (!thumbBlob) {
            reject(new Error('Failed to create thumbnail blob'));
            return;
          }
          resolve({
            blob: thumbBlob,
            mimeType: 'image/webp'
          });
        },
        'image/webp',
        0.75
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

/**
 * 生成唯一 ID
 */
function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * 添加一次生成记录
 */
export async function addRun(params: {
  prompt: string;
  model: string;
  aspectRatio: string;
  imageSize?: string;
  images: string[]; // data URLs
}): Promise<{ success: boolean; error?: string }> {
  if (!isIndexedDBAvailable()) {
    return { success: false, error: 'IndexedDB 不可用' };
  }

  try {
    const runId = generateId();
    const createdAt = Date.now();
    const imageIds: string[] = [];
    const imageMetas: HistoryImageMeta[] = [];

    // 处理每张图片
    for (const dataUrl of params.images) {
      const parsed = parseDataUrl(dataUrl);
      if (!parsed) {
        console.warn('Failed to parse data URL, skipping');
        continue;
      }

      const imageId = generateId();
      const fullBlob = base64ToBlob(parsed.base64, parsed.mimeType);

      // 保存完整图片
      const fullImage: HistoryFullImage = {
        id: imageId,
        runId,
        createdAt,
        mimeType: parsed.mimeType,
        blob: fullBlob
      };
      await putFullImage(fullImage);

      // 生成并保存缩略图
      try {
        const { blob: thumbBlob, mimeType: thumbMimeType } = await generateThumbnail(fullBlob);
        const thumbImage: HistoryThumbImage = {
          id: imageId,
          mimeType: thumbMimeType,
          blob: thumbBlob
        };
        await putThumbImage(thumbImage);

        // 记录元数据
        imageMetas.push({
          id: imageId,
          runId,
          createdAt,
          mimeType: parsed.mimeType,
          byteSize: fullBlob.size,
          thumbMimeType,
          thumbByteSize: thumbBlob.size
        });
      } catch (thumbError) {
        console.warn('Failed to generate thumbnail:', thumbError);
        // 即使缩略图失败,也保存元数据
        imageMetas.push({
          id: imageId,
          runId,
          createdAt,
          mimeType: parsed.mimeType,
          byteSize: fullBlob.size
        });
      }

      imageIds.push(imageId);
    }

    if (imageIds.length === 0) {
      return { success: false, error: '没有成功保存任何图片' };
    }

    // 创建 run 记录
    const run: HistoryRun = {
      id: runId,
      createdAt,
      prompt: params.prompt,
      model: params.model,
      aspectRatio: params.aspectRatio,
      imageSize: params.imageSize,
      imageIds
    };

    // 更新元数据
    const meta = loadHistoryMeta();
    meta.runsById[runId] = run;
    meta.runOrder.unshift(runId);

    for (const imageMeta of imageMetas) {
      meta.imagesById[imageMeta.id] = imageMeta;
      meta.imageOrder.unshift(imageMeta.id);
    }

    // 检查是否需要清理
    const settings = loadHistorySettings();
    await pruneIfNeeded(meta, settings);

    saveHistoryMeta(meta);

    return { success: true };
  } catch (error) {
    console.error('Failed to add run:', error);
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      // 尝试清理后重试
      try {
        const meta = loadHistoryMeta();
        const settings = loadHistorySettings();
        await pruneOldest(meta, settings, 5);
        saveHistoryMeta(meta);
        return { success: false, error: '存储空间不足,已清理部分历史记录,请重试' };
      } catch {
        return { success: false, error: '存储空间不足' };
      }
    }
    return { success: false, error: error instanceof Error ? error.message : '未知错误' };
  }
}

/**
 * 删除单张图片
 */
export async function deleteImage(imageId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const meta = loadHistoryMeta();
    const imageMeta = meta.imagesById[imageId];

    if (!imageMeta) {
      return { success: false, error: '图片不存在' };
    }

    // 从 IndexedDB 删除
    await deleteFullImage(imageId);
    await deleteThumbImage(imageId);

    // 从元数据删除
    delete meta.imagesById[imageId];
    meta.imageOrder = meta.imageOrder.filter((id) => id !== imageId);

    // 从 run 中删除
    const run = meta.runsById[imageMeta.runId];
    if (run) {
      run.imageIds = run.imageIds.filter((id) => id !== imageId);

      // 如果 run 为空,删除 run
      if (run.imageIds.length === 0) {
        delete meta.runsById[run.id];
        meta.runOrder = meta.runOrder.filter((id) => id !== run.id);
      }
    }

    saveHistoryMeta(meta);

    return { success: true };
  } catch (error) {
    console.error('Failed to delete image:', error);
    return { success: false, error: error instanceof Error ? error.message : '未知错误' };
  }
}

/**
 * 清空所有历史记录
 */
export async function clearAllHistory(): Promise<{ success: boolean; error?: string }> {
  try {
    await clearAllIDB();
    saveHistoryMeta({
      version: 1,
      runOrder: [],
      imageOrder: [],
      runsById: {},
      imagesById: {},
      updatedAt: Date.now()
    });
    return { success: true };
  } catch (error) {
    console.error('Failed to clear history:', error);
    return { success: false, error: error instanceof Error ? error.message : '未知错误' };
  }
}

/**
 * 获取历史记录统计
 */
export async function getStats(): Promise<HistoryStats> {
  const meta = loadHistoryMeta();

  let estimatedBytes = 0;
  for (const image of Object.values(meta.imagesById)) {
    estimatedBytes += (image.byteSize || 0) + (image.thumbByteSize || 0);
  }

  const stats: HistoryStats = {
    totalRuns: meta.runOrder.length,
    totalImages: meta.imageOrder.length,
    estimatedBytes
  };

  // 尝试获取存储配额信息
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      if (estimate.usage !== undefined && estimate.quota !== undefined) {
        stats.storageUsage = {
          usage: estimate.usage,
          quota: estimate.quota,
          percentage: (estimate.usage / estimate.quota) * 100
        };
      }
    } catch (error) {
      console.warn('Failed to get storage estimate:', error);
    }
  }

  return stats;
}

/**
 * 检查是否需要清理并执行
 */
async function pruneIfNeeded(meta: HistoryMetaV1, settings: HistorySettings): Promise<void> {
  const needsPrune =
    meta.runOrder.length > settings.maxRuns || meta.imageOrder.length > settings.maxImages;

  if (needsPrune) {
    await pruneOldest(meta, settings);
  }
}

/**
 * 清理最旧的记录
 */
async function pruneOldest(
  meta: HistoryMetaV1,
  settings: HistorySettings,
  count?: number
): Promise<void> {
  const targetRunCount = count || settings.maxRuns;
  const targetImageCount = count || settings.maxImages;

  // 删除超出的 runs
  if (meta.runOrder.length > targetRunCount) {
    const runsToDelete = meta.runOrder.slice(targetRunCount);
    const imageIdsToDelete: string[] = [];

    for (const runId of runsToDelete) {
      const run = meta.runsById[runId];
      if (run) {
        imageIdsToDelete.push(...run.imageIds);
        delete meta.runsById[runId];
      }
    }

    meta.runOrder = meta.runOrder.slice(0, targetRunCount);

    // 删除相关图片
    if (imageIdsToDelete.length > 0) {
      await bulkDeleteImages(imageIdsToDelete);
      for (const imageId of imageIdsToDelete) {
        delete meta.imagesById[imageId];
      }
      meta.imageOrder = meta.imageOrder.filter((id) => !imageIdsToDelete.includes(id));
    }
  }

  // 删除超出的 images(如果还有)
  if (meta.imageOrder.length > targetImageCount) {
    const imagesToDelete = meta.imageOrder.slice(targetImageCount);
    await bulkDeleteImages(imagesToDelete);

    for (const imageId of imagesToDelete) {
      const imageMeta = meta.imagesById[imageId];
      if (imageMeta) {
        // 从 run 中删除
        const run = meta.runsById[imageMeta.runId];
        if (run) {
          run.imageIds = run.imageIds.filter((id) => id !== imageId);
          if (run.imageIds.length === 0) {
            delete meta.runsById[run.id];
            meta.runOrder = meta.runOrder.filter((id) => id !== run.id);
          }
        }
        delete meta.imagesById[imageId];
      }
    }

    meta.imageOrder = meta.imageOrder.slice(0, targetImageCount);
  }
}

/**
 * 导出 IDB 函数供组件使用
 */
export { getFullImage, getThumbImage, isIndexedDBAvailable };

/**
 * 获取元数据
 */
export function getMeta(): HistoryMetaV1 {
  return loadHistoryMeta();
}
