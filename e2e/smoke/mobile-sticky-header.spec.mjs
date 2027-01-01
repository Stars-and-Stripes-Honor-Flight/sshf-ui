import { test, expect } from '@playwright/test';

import { VETERAN_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';

test('mobile veteran sticky name bar leaves the app header clickable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAuthenticatedSession(page);
  await installMockApi(page);
  await page.goto(`/veterans/details?id=${VETERAN_ID}`);

  await expect(page.getByRole('button', { name: 'Save Changes' })).toBeVisible({
    timeout: 20_000,
  });
  await page.evaluate(() => window.scrollTo(0, 200));

  const stickyBar = page.getByTestId('sticky-header-bar');
  await expect(stickyBar).toBeVisible();

  const stickyBarBox = await stickyBar.boundingBox();
  const appHeaderBox = await page.getByTestId('main-nav-header').boundingBox();
  expect(stickyBarBox.y).toBeGreaterThanOrEqual(appHeaderBox.y + appHeaderBox.height);

  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(page.getByRole('button', { name: 'Close navigation' })).toBeVisible();
});
