const THEME_KEY = 'theme';
const DARK_CLASS = 'dark';
const THEME_COLORS = { dark: '#07080b', light: '#f1f2ee' };

function readStored() {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

// Dark is the default world (Himalayan night); light is fully designed too.
export function getThemePreference() {
  if (typeof window === 'undefined') return 'dark';
  return readStored() ?? 'dark';
}

export function applyTheme(theme) {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle(DARK_CLASS, isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage blocked: theme still applies for this visit */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
  window.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
}

export function initializeTheme() {
  applyTheme(getThemePreference());
}
