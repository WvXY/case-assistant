import { useState } from 'react';
import { toast } from 'sonner';
import type { UserSettings } from '@/src/types';
import { colorPreferences } from '@/src/lib/tabThemes';
import { getSavedSettings, SETTINGS_STORAGE_KEY } from '@/src/lib/customization';

function loadSettings(): UserSettings {
  const saved = getSavedSettings();
  return {
    layoutMode: 'compact',
    ...saved,
    ...colorPreferences(saved),
    names: { EN: '', TC: '', SC: '', JP: '', KR: '', ...saved.names },
  };
}

/** Preview changes while editing; only report success after a successful write. */
export function useSettings() {
  const [userSettings, setUserSettings] = useState(loadSettings);
  const saveSettings = (settings: UserSettings) => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      toast.success('Settings saved');
    } catch {
      toast.error('Could not save settings. Check your browser storage.');
    }
  };
  return { userSettings, setUserSettings, saveSettings };
}
