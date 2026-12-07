import { useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'asm-theme';
const ACCENT_STORAGE_KEY = 'asm-accent-color';
export const DEFAULT_ACCENT_COLOR = '#5365E8';

export const ACCENT_PRESETS = [
  { name: 'Blue', hex: '#5365E8' },
  { name: 'Green', hex: '#10A37F' },
  { name: 'Purple', hex: '#8B5CF6' },
  { name: 'Orange', hex: '#E8793A' },
  { name: 'Pink', hex: '#E05272' },
  { name: 'Teal', hex: '#0D9488' },
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function normalizeHex(hex) {
  if (typeof hex !== 'string') return DEFAULT_ACCENT_COLOR;
  const trimmed = hex.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : DEFAULT_ACCENT_COLOR;
}

function hexToRgb(hex) {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function adjustHex(hex, delta) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const toHex = (v) => clamp(v).toString(16).padStart(2, '0');
  return `#${toHex(r + delta)}${toHex(g + delta)}${toHex(b + delta)}`.toUpperCase();
}

function getContrastForeground(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.58 ? '#0F172A' : '#FFFFFF';
}

export function getStoredAccentColor() {
  if (typeof window === 'undefined') return DEFAULT_ACCENT_COLOR;
  try {
    const saved = localStorage.getItem(ACCENT_STORAGE_KEY);
    return saved && HEX_COLOR_RE.test(saved) ? saved.toUpperCase() : DEFAULT_ACCENT_COLOR;
  } catch {
    return DEFAULT_ACCENT_COLOR;
  }
}

export function applyAccentColor(hex) {
  if (typeof document === 'undefined') return;
  const normalized = normalizeHex(hex);
  const { r, g, b } = hexToRgb(normalized);
  const root = document.documentElement;
  root.style.setProperty('--accent', normalized);
  root.style.setProperty('--accent-rgb', `${r} ${g} ${b}`);
  root.style.setProperty('--accent-hover', adjustHex(normalized, 18));
  root.style.setProperty('--accent-active', adjustHex(normalized, -20));
  root.style.setProperty('--accent-foreground', getContrastForeground(normalized));
}

// Apply stored accent immediately on module load to prevent flash of default color
applyAccentColor(getStoredAccentColor());

/**
 * Persistent light/dark theme and dynamic accent color hook.
 * Reads saved preferences on mount and applies them to <html>.
 */
export function useTheme() {
  const [theme, setThemeState] = useState(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [accentColor, setAccentColorState] = useState(getStoredAccentColor);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    applyAccentColor(accentColor);
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, accentColor);
    } catch {}
  }, [accentColor]);

  // Listen for same-tab theme sync from useAuth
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

  // Listen for same-tab accent color updates
  useEffect(() => {
    const handler = (e) => {
      if (typeof e.detail === 'string' && HEX_COLOR_RE.test(e.detail)) {
        setAccentColorState(e.detail.toUpperCase());
      }
    };
    window.addEventListener('asm-accent-change', handler);
    return () => window.removeEventListener('asm-accent-change', handler);
  }, []);

  const setTheme = useCallback((next) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setAccentColor = useCallback((nextHex) => {
    const normalized = normalizeHex(nextHex);
    applyAccentColor(normalized);
    setAccentColorState(normalized);
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, normalized);
      window.dispatchEvent(new CustomEvent('asm-accent-change', { detail: normalized }));
    } catch {}
  }, []);

  const resetAccentColor = useCallback(() => {
    setAccentColor(DEFAULT_ACCENT_COLOR);
  }, [setAccentColor]);

  return {
    theme,
    setTheme,
    toggleTheme,
    accentColor,
    setAccentColor,
    resetAccentColor,
  };
}
