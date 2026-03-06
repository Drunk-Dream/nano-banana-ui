import { writable } from 'svelte/store';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration: number;
}

// Store for toast messages
export const toasts = writable<ToastMessage[]>([]);

// Map to track timeout handles by toast id
const timeoutHandles = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Add a new toast message
 * @param options - Toast configuration
 * @returns The generated toast id
 */
export function pushToast(options: {
  message: string;
  type: ToastMessage['type'];
  duration?: number;
}): string {
  const duration = options.duration ?? 4000;

  // Generate unique id - prefer crypto.randomUUID() with fallback
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;

  const toast: ToastMessage = {
    id,
    message: options.message,
    type: options.type,
    duration
  };

  // Add toast to store
  toasts.update((current) => [...current, toast]);

  // Set up auto-removal timeout
  const timeoutHandle = setTimeout(() => {
    removeToast(id);
  }, duration);

  // Track timeout handle for cleanup
  timeoutHandles.set(id, timeoutHandle);

  return id;
}

/**
 * Remove a toast message by id
 * @param id - Toast id to remove
 */
export function removeToast(id: string): void {
  // Clear timeout if exists
  const timeoutHandle = timeoutHandles.get(id);
  if (timeoutHandle) {
    clearTimeout(timeoutHandle);
    timeoutHandles.delete(id);
  }

  // Remove toast from store
  toasts.update((current) => current.filter((t) => t.id !== id));
}
