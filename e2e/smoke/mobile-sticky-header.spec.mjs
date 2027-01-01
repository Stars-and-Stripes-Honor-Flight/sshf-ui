import { test, expect } from '@playwright/test';

import { VETERAN_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { enableDarkMode } from '../helpers/dark-mode.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';

test('mobile veteran sticky name bar leaves the app header clickable', async ({ page }) => {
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
    await page.evaluate(() => window.scrollTo(0, 200));

    const stickyBar = page.getByTestId('sticky-header-bar');
    await expect(stickyBar).toBeVisible();
    await stickyBar.evaluate((node) =>
      Promise.all(node.getAnimations().map((animation) => animation.finished))
    );

    if (index === 0 && process.env.STICKY_HEADER_SCREENSHOT_PATH) {
      await page.screenshot({
        path: process.env.STICKY_HEADER_SCREENSHOT_PATH,
        fullPage: false,
      });
    }

    await expect
      .poll(async () => {
        const [stickyBarBox, appHeaderBox] = await Promise.all([
          stickyBar.boundingBox(),
          page.getByTestId('main-nav-header').boundingBox(),
        ]);
        if (!stickyBarBox || !appHeaderBox) {
          return Number.NEGATIVE_INFINITY;
        }
        return stickyBarBox.y - (appHeaderBox.y + appHeaderBox.height);
      })
      .toBeGreaterThanOrEqual(0);

    if (state.colorScheme === 'dark') {
      await expect(page.locator('html')).toHaveClass(/(^|\s)dark(\s|$)/);
    } else {
      await expect(page.locator('html')).not.toHaveClass(/(^|\s)dark(\s|$)/);
    }

    if (state.width === 390) {
      await page.getByRole('button', { name: 'Open navigation' }).click();
      await expect(page.getByRole('button', { name: 'Close navigation' })).toBeVisible();
      await page.getByRole('button', { name: 'Close navigation' }).click();
      await expect(page.getByRole('button', { name: 'Close navigation' })).toBeHidden();
    }
  }
});
