
import { useSyncExternalStore } from 'react';

export const DEFAULT_THEME = 'light';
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
  const value = hex.trim();
  return HEX_COLOR_RE.test(value)
    ? value.toUpperCase()
    : DEFAULT_ACCENT_COLOR;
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
  const clamp = (value) => Math.max(0, Math.min(255, value));
  const toHex = (value) => clamp(value).toString(16).padStart(2, '0');

  return `#${toHex(r + delta)}${toHex(g + delta)}${toHex(b + delta)}`.toUpperCase();
}

function getContrastForeground(hex) {
  const { r, g, b } = hexToRgb(hex);

  const toLinear = (value) => {
    const s = value / 255;
    return s <= 0.03928
      ? s / 12.92
      : ((s + 0.055) / 1.055) ** 2.4;
  };

  const luminance =
    0.2126 * toLinear(r) +
    0.7152 * toLinear(g) +
    0.0722 * toLinear(b);

  return luminance > 0.58 ? '#0F172A' : '#FFFFFF';
}

function applyTheme(theme) {
  if (typeof document === 'undefined') return;

  document.documentElement.classList.toggle('dark', theme === 'dark');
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
  root.style.setProperty('--accent-light', `rgba(${r}, ${g}, ${b}, 0.12)`);
  root.style.setProperty('--accent-muted', `rgba(${r}, ${g}, ${b}, 0.22)`);
}

// One shared state for all components.
let appearance = {
  theme: DEFAULT_THEME,
  accentColor: DEFAULT_ACCENT_COLOR,
};

const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return appearance;
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function setGlobalAppearance(theme, accentColor) {
  appearance = {
    theme: theme === 'dark' ? 'dark' : 'light',
    accentColor: normalizeHex(accentColor),
  };

  applyTheme(appearance.theme);
  applyAccentColor(appearance.accentColor);
  notify();
}

function updateAppearance(updates) {
  appearance = { ...appearance, ...updates };

  applyTheme(appearance.theme);
  applyAccentColor(appearance.accentColor);
  notify();
}

export function useTheme() {
  const current = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot
  );

  return {
    theme: current.theme,
    accentColor: current.accentColor,

    setTheme: (value) => {
      if (value === 'light' || value === 'dark') {
        updateAppearance({ theme: value });
      }
    },

    toggleTheme: () => {
      updateAppearance({
        theme: appearance.theme === 'dark' ? 'light' : 'dark',
      });
    },

    setAccentColor: (value) => {
      updateAppearance({ accentColor: normalizeHex(value) });
    },

    resetAccentColor: () => {
      updateAppearance({ accentColor: DEFAULT_ACCENT_COLOR });
    },
  };
}
