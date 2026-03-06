import { writable } from 'svelte/store';

export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'nano-banana-theme';

export const themeMode = writable<ThemeMode>('system');

let mediaQuery: MediaQueryList | null = null;
let mediaListener: ((e: MediaQueryListEvent) => void) | null = null;

function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;

  const isDark =
    mode === 'dark' ||
    (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
}

export function setThemeMode(mode: ThemeMode): void {
  themeMode.set(mode);

  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch (e) {
    console.warn('Failed to save theme to localStorage:', e);
  }

  applyTheme(mode);

  // Unbind previous listener
  if (mediaListener && mediaQuery) {
    mediaQuery.removeEventListener('change', mediaListener);
    mediaListener = null;
  }

  // Bind listener only for system mode
  if (mode === 'system' && typeof window !== 'undefined') {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaListener = () => applyTheme('system');
    mediaQuery.addEventListener('change', mediaListener);
  }
}

let initialized = false;

export function initTheme(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  let savedMode: ThemeMode = 'system';

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      savedMode = saved;
    }
  } catch (e) {
    console.warn('Failed to read theme from localStorage:', e);
  }

  setThemeMode(savedMode);
}
