import { useState } from 'react';
import { UserSettings } from '@/src/types';
import { toast } from 'sonner';

const STORAGE_KEY = 'tsr_preview_user_settings';

const DEFAULT_SETTINGS: UserSettings = {
  layoutMode: 'compact',
  names: { EN: '', TC: '', SC: '', JP: '', KR: '' }
};

function loadSettings(): UserSettings {
  try {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<UserSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        names: { ...DEFAULT_SETTINGS.names, ...(parsed.names || {}) }
      };
    }
  } catch (_) {}
  return DEFAULT_SETTINGS;
}

/** User settings, persisted in this browser's localStorage. */
export function useSettings() {
  const [userSettings, setUserSettings] = useState<UserSettings>(loadSettings);

  const saveSettings = async (settings: Partial<UserSettings>, showToast: boolean = true) => {
    setUserSettings(prev => {
      const next = { ...prev, ...settings };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (_) {
        if (showToast) toast.error("Failed to save settings");
      }
      return next;
    });
    if (showToast) toast.success("Settings saved");
  };

  return { userSettings, setUserSettings, saveSettings, loading: false };
}
