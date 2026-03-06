// IndexedDB 封装层
import type { HistoryFullImage, HistoryThumbImage } from './types';

const DB_NAME = 'nano-banana';
const DB_VERSION = 1;
const STORE_FULL = 'history_full';
const STORE_THUMB = 'history_thumb';

let dbInstance: IDBDatabase | null = null;

/**
 * 打开 IndexedDB 数据库
 */
export async function openDB(): Promise<IDBDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error(`Failed to open IndexedDB: ${request.error?.message}`));
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(dbInstance);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // 创建 history_full store
      if (!db.objectStoreNames.contains(STORE_FULL)) {
        const fullStore = db.createObjectStore(STORE_FULL, { keyPath: 'id' });
        fullStore.createIndex('runId', 'runId', { unique: false });
        fullStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // 创建 history_thumb store
      if (!db.objectStoreNames.contains(STORE_THUMB)) {
        db.createObjectStore(STORE_THUMB, { keyPath: 'id' });
      }
    };
  });
}

/**
 * 检查 IndexedDB 是否可用
 */
export function isIndexedDBAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

/**
 * 保存完整图片
 */
export async function putFullImage(image: HistoryFullImage): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_FULL], 'readwrite');
    const store = transaction.objectStore(STORE_FULL);
    const request = store.put(image);

    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(new Error(`Failed to put full image: ${request.error?.message}`));
  });
}

/**
 * 保存缩略图
 */
export async function putThumbImage(image: HistoryThumbImage): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_THUMB], 'readwrite');
    const store = transaction.objectStore(STORE_THUMB);
    const request = store.put(image);

    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(new Error(`Failed to put thumb image: ${request.error?.message}`));
  });
}

/**
 * 获取完整图片
 */
export async function getFullImage(id: string): Promise<HistoryFullImage | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_FULL], 'readonly');
    const store = transaction.objectStore(STORE_FULL);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () =>
      reject(new Error(`Failed to get full image: ${request.error?.message}`));
  });
}

/**
 * 获取缩略图
 */
export async function getThumbImage(id: string): Promise<HistoryThumbImage | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_THUMB], 'readonly');
    const store = transaction.objectStore(STORE_THUMB);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () =>
      reject(new Error(`Failed to get thumb image: ${request.error?.message}`));
  });
}

/**
 * 删除完整图片
 */
export async function deleteFullImage(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_FULL], 'readwrite');
    const store = transaction.objectStore(STORE_FULL);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(new Error(`Failed to delete full image: ${request.error?.message}`));
  });
}

/**
 * 删除缩略图
 */
export async function deleteThumbImage(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_THUMB], 'readwrite');
    const store = transaction.objectStore(STORE_THUMB);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(new Error(`Failed to delete thumb image: ${request.error?.message}`));
  });
}

/**
 * 批量删除图片(完整图和缩略图)
 */
export async function bulkDeleteImages(ids: string[]): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_FULL, STORE_THUMB], 'readwrite');
    const fullStore = transaction.objectStore(STORE_FULL);
    const thumbStore = transaction.objectStore(STORE_THUMB);

    let completed = 0;
    const total = ids.length * 2;

    const checkComplete = () => {
      completed++;
      if (completed === total) {
        resolve();
      }
    };

    for (const id of ids) {
      const fullRequest = fullStore.delete(id);
      fullRequest.onsuccess = checkComplete;
      fullRequest.onerror = () => {
        console.warn(`Failed to delete full image ${id}`);
        checkComplete();
      };

      const thumbRequest = thumbStore.delete(id);
      thumbRequest.onsuccess = checkComplete;
      thumbRequest.onerror = () => {
        console.warn(`Failed to delete thumb image ${id}`);
        checkComplete();
      };
    }

    transaction.onerror = () => reject(new Error('Bulk delete transaction failed'));
  });
}

/**
 * 清空所有历史记录
 */
export async function clearAll(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_FULL, STORE_THUMB], 'readwrite');
    const fullStore = transaction.objectStore(STORE_FULL);
    const thumbStore = transaction.objectStore(STORE_THUMB);

    let completed = 0;

    const checkComplete = () => {
      completed++;
      if (completed === 2) {
        resolve();
      }
    };

    const fullRequest = fullStore.clear();
    fullRequest.onsuccess = checkComplete;
    fullRequest.onerror = () => reject(new Error('Failed to clear full store'));

    const thumbRequest = thumbStore.clear();
    thumbRequest.onsuccess = checkComplete;
    thumbRequest.onerror = () => reject(new Error('Failed to clear thumb store'));
  });
}

/**
 * 获取所有完整图片的 ID(按 runId 分组)
 */
export async function getAllFullImagesByRun(runId: string): Promise<HistoryFullImage[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_FULL], 'readonly');
    const store = transaction.objectStore(STORE_FULL);
    const index = store.index('runId');
    const request = index.getAll(runId);

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () =>
      reject(new Error(`Failed to get images by run: ${request.error?.message}`));
  });
}
