import { useEffect, useState } from 'react';
import { applyTheme, getResolvedTheme, subscribeToSystemTheme } from '@/lib/theme';
import { useSettingsStore } from '@/store/settingsStore';

export const useTheme = () => {
  const theme = useSettingsStore((s) => s.settings.theme);
  const [resolved, setResolved] = useState<'dark' | 'light'>(() => getResolvedTheme(theme));

  useEffect(() => {
    const update = () => {
      const next = getResolvedTheme(theme);
      setResolved(next);
      applyTheme(next);
    };
    update();
    if (theme === 'system') return subscribeToSystemTheme(update);
  }, [theme]);

  return { theme, resolved, setTheme: useSettingsStore.getState().update };
};
