export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'tiffinledger:v1:theme';
const CUSTOMER_NAME_STORAGE_KEY = 'tiffinledger:v1:customerName';

export function getInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Fallback to light
  }
  return 'light';
}

export function applyTheme(theme: ThemeMode): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#0B1117' : '#14532D');
    }
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function loadCustomerName(): string {
  try {
    return localStorage.getItem(CUSTOMER_NAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveCustomerName(name: string): void {
  try {
    localStorage.setItem(CUSTOMER_NAME_STORAGE_KEY, name.trim().slice(0, 80));
  } catch {
    // Ignore storage errors
  }
}
