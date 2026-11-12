/**
 * Thin, failure-tolerant wrapper around localStorage.
 * Keys are versioned so a future schema change can migrate or discard old data.
 */
export const STORAGE_KEYS = {
  prefs: 'sentinel:prefs:v1',
  incidents: 'sentinel:incidents:v1',
} as const;

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* storage unavailable: nothing to remove */
  }
}
