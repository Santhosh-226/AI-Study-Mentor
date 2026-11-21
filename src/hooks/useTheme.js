import { useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'asm-theme';

/**
 * Persistent light/dark theme toggle.
 * Reads the saved preference (or the OS default) on mount and
 * applies/removes the `dark` class on <html>.
 */
export function useTheme() {
  const [theme, setThemeState] = useState(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  // Bug 3 fix: listen for the custom event dispatched by useAuth when the
  // DB theme preference is synced on login. The native `storage` event only
  // fires in *other* tabs; this custom event covers the same tab.
  useEffect(() => {
    const handler = (e) => {
      const incoming = e.detail;
      if (incoming === 'light' || incoming === 'dark') {
        setThemeState(incoming);
      }
    };
    window.addEventListener('asm-theme-change', handler);
    return () => window.removeEventListener('asm-theme-change', handler);
  }, []);

  const setTheme = useCallback((next) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, setTheme, toggleTheme };
}
