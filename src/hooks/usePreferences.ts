import { useCallback, useEffect, useState } from 'react';
import { loadPreferences, savePreferences } from '../lib/storage';
import type { UserPreferences } from '../types/game';

export function usePreferences() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.dataset.contrast = preferences.highContrast ? 'high' : 'normal';
    savePreferences(preferences);
  }, [preferences]);

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const toggleHighContrast = useCallback(() => {
    setPreferences((prev) => ({
      ...prev,
      highContrast: !prev.highContrast,
    }));
  }, []);

  return {
    preferences,
    toggleTheme,
    toggleHighContrast,
  };
}
