import { expect } from '@playwright/test';

/**
 * Force MUI's persisted color scheme to dark before the app hydrates.
 * InitColorSchemeScript reads `mui-mode` and applies the `dark` class on `<html>`.
 */
export async function enableDarkMode(page) {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    window.localStorage.setItem('mui-mode', 'dark');
  });
}

export async function expectDarkMode(page) {
  await expect(page.locator('html')).toHaveClass(/(^|\s)dark(\s|$)/);
}
