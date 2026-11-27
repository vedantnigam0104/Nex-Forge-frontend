import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppSettings } from '@/types';
import { DEFAULT_SETTINGS } from '@/config/assistant';

interface SettingsStore {
  settings: AppSettings;
  update: (patch: Partial<AppSettings>) => void;
  reset: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      update: (patch) => set((state) => ({ settings: { ...state.settings, ...patch } })),
      reset: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    {
      name: 'dev-assistant.settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ settings: state.settings }),
      // Fill in any setting that was added after the user's data was saved.
      merge: (persisted, current) => {
        const saved = (persisted as { settings?: Partial<AppSettings> } | undefined)?.settings;
        return { ...current, settings: { ...DEFAULT_SETTINGS, ...saved } };
      },
    }
  )
);

export const useSettings = <T,>(selector: (s: SettingsStore) => T): T =>
  useSettingsStore(selector);
