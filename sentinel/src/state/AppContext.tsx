import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { configureMock } from '@/api';
import { STORAGE_KEYS, readJSON, removeKey, writeJSON } from '@/lib/storage';
import type { TimeRange } from '@/types';

export interface Preferences {
  timeRange: TimeRange;
  surface: 'navy' | 'graphite';
  density: 'comfortable' | 'compact';
  reducedMotion: boolean;
  pageSize: 25 | 50 | 100;
  /** Analyst the demo user acts as (used as the author of notes and changes). */
  analystId: string;
  /** Demo control: make every read request fail so error states can be seen. */
  simulateFailure: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  timeRange: '24h',
  surface: 'navy',
  density: 'comfortable',
  reducedMotion: false,
  pageSize: 25,
  analystId: 'an-01',
  simulateFailure: false,
};

interface AppContextValue {
  prefs: Preferences;
  setPref: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  resetPrefs: () => void;
  /** Bumps whenever data should be refetched. */
  refreshKey: number;
  refresh: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(() => ({
    ...DEFAULT_PREFERENCES,
    ...readJSON<Partial<Preferences>>(STORAGE_KEYS.prefs, {}),
  }));
  const [refreshKey, setRefreshKey] = useState(0);

  // Applied during render so the very first request already honours the setting.
  configureMock({ fail: prefs.simulateFailure });

  useEffect(() => {
    writeJSON(STORAGE_KEYS.prefs, prefs);
    const root = document.documentElement;
    root.dataset.surface = prefs.surface;
    root.dataset.density = prefs.density;
    root.dataset.motion = prefs.reducedMotion ? 'reduced' : 'full';
  }, [prefs]);

  const setPref = useCallback<AppContextValue['setPref']>((key, value) => {
    setPrefs((current) => ({ ...current, [key]: value }));
    if (key === 'simulateFailure') setRefreshKey((n) => n + 1);
  }, []);

  const resetPrefs = useCallback(() => {
    removeKey(STORAGE_KEYS.prefs);
    setPrefs(DEFAULT_PREFERENCES);
    setRefreshKey((n) => n + 1);
  }, []);

  const refresh = useCallback(() => setRefreshKey((n) => n + 1), []);

  const value = useMemo(() => ({ prefs, setPref, resetPrefs, refreshKey, refresh }), [prefs, setPref, resetPrefs, refreshKey, refresh]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
