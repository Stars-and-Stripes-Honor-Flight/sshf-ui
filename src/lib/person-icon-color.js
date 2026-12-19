const FALLBACK = {
  light: {
    veteran: '#4f73c9',
    guardian: '#c45c5c',
  },
  dark: {
    veteran: '#b5ccf6',
    guardian: '#ff9999',
  },
};

/**
 * Veteran / guardian role icon color from the theme, with a contrast-safe fallback
 * when a screen renders outside the app ThemeProvider.
 * @param {import('@mui/material/styles').Theme | undefined} theme
 * @param {'veteran' | 'guardian'} role
 */
export function personIconColor(theme, role) {
  const fromTheme = theme?.palette?.person?.[role];
  if (fromTheme) {
    return fromTheme;
  }
  const mode = theme?.palette?.mode === 'dark' ? 'dark' : 'light';
  return FALLBACK[mode][role];
}
