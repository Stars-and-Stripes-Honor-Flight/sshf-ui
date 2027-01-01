import { test, expect } from '@playwright/test';

import { VETERAN_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { enableDarkMode } from '../helpers/dark-mode.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';

test('veteran sticky name bar replaces the app header top slot compactly', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => window.localStorage.setItem('mui-mode', 'light'));
  await seedAuthenticatedSession(page);
  await installMockApi(page);
  await page.goto(`/veterans/details?id=${VETERAN_ID}`);

  const states = [
    { width: 390, height: 844, colorScheme: 'light' },
    { width: 1280, height: 800, colorScheme: 'light' },
    { width: 390, height: 844, colorScheme: 'dark' },
    { width: 1280, height: 800, colorScheme: 'dark' },
  ];
  let currentColorScheme = 'light';

  for (const [index, state] of states.entries()) {
    await page.setViewportSize({ width: state.width, height: state.height });

    if (state.colorScheme !== currentColorScheme) {
      await enableDarkMode(page);
      await page.reload();
      currentColorScheme = state.colorScheme;
    }

    await expect(page.getByRole('button', { name: 'Save Changes' })).toBeVisible({
      timeout: 20_000,
    });

    if (index === 0 && process.env.STICKY_HEADER_BEFORE_SCREENSHOT_PATH) {
      await page.screenshot({
        path: process.env.STICKY_HEADER_BEFORE_SCREENSHOT_PATH,
        fullPage: false,
      });
    }

    await page.evaluate(() => {
      const navigation = document.querySelector('[aria-label="Form sections"]');
      window.scrollTo(0, window.scrollY + navigation.getBoundingClientRect().top);
    });

    const stickyBar = page.getByTestId('sticky-header-bar');
    await expect(stickyBar).toBeVisible();
    await stickyBar.evaluate((node) =>
      Promise.all(node.getAnimations().map((animation) => animation.finished))
    );

    const stack = await page.evaluate(() => {
      const sticky = document.querySelector('[data-testid="sticky-header-bar"]');
      const appHeader = document.querySelector('[data-testid="main-nav-header"]');
      const navigation = document.querySelector('[aria-label="Form sections"]');
      const stickyBox = sticky.getBoundingClientRect();
      const appHeaderBox = appHeader.getBoundingClientRect();
      const navigationBox = navigation.getBoundingClientRect();

      return {
        stickyTop: stickyBox.top,
        stickyBottom: stickyBox.bottom,
        stickyZIndex: Number(getComputedStyle(sticky).zIndex),
        appHeaderTop: appHeaderBox.top,
        appHeaderBottom: appHeaderBox.bottom,
        appHeaderZIndex: Number(getComputedStyle(appHeader).zIndex),
        navigationTop: navigationBox.top,
      };
    });

    expect(stack.stickyTop).toBe(0);
    expect(stack.appHeaderTop).toBe(0);
    expect(stack.stickyZIndex).toBeGreaterThan(stack.appHeaderZIndex);
    expect(Math.abs(stack.navigationTop - Math.max(stack.appHeaderBottom, stack.stickyBottom))).toBeLessThanOrEqual(1);

    if (index === 0 && process.env.STICKY_HEADER_AFTER_SCREENSHOT_PATH) {
      await page.screenshot({
        path: process.env.STICKY_HEADER_AFTER_SCREENSHOT_PATH,
        fullPage: false,
      });
    }

    if (state.colorScheme === 'dark') {
      await expect(page.locator('html')).toHaveClass(/(^|\s)dark(\s|$)/);
    } else {
      await expect(page.locator('html')).not.toHaveClass(/(^|\s)dark(\s|$)/);
    }

  }
});
