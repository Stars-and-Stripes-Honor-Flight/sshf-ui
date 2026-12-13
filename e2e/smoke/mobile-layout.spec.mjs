import { test, expect } from '@playwright/test';

import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';

test.describe('Mobile layout smoke', () => {
  test('home search fits the viewport without horizontal overflow', async ({ page }) => {
    await seedAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Search', level: 2 })).toBeVisible();

    const overflow = await page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth - root.clientWidth;
    });

    expect(overflow).toBeLessThanOrEqual(1);

    const navToggle = page.getByRole('button', { name: /open navigation|menu/i }).first();
    if (await navToggle.isVisible()) {
      await navToggle.click();
    }

    const overflowAfterNav = await page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth - root.clientWidth;
    });
    expect(overflowAfterNav).toBeLessThanOrEqual(1);
  });
});