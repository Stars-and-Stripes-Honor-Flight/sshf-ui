import { expect, test } from '@playwright/test';

import { FLIGHT_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { expectAccessible } from '../helpers/axe.mjs';
import { enableDarkMode, expectDarkMode } from '../helpers/dark-mode.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';

test.describe('Flight roster smoke', () => {
  test.beforeEach(async ({ page }) => {
    await seedAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto(`/flights/details?id=${FLIGHT_ID}`);
  });

  test('renders roster rows from mocked flight detail', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Pat Paired' })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('link', { name: 'Uma Unpaired' })).toBeVisible();
    const umaRow = page.getByRole('link', { name: 'Uma Unpaired' }).locator('xpath=ancestor::tr[1]');
    await expect(umaRow.getByText('Needs guardian')).toBeVisible();

    await expect(page.getByRole('region', { name: 'Flight summary' })).toContainText('Unpaired');
    await expect(page.getByRole('button', { name: /issues\s+1/i })).toBeVisible();
    await expectAccessible(page);
  });
});

test.describe('Flight roster smoke in dark mode', () => {
  test.beforeEach(async ({ page }) => {
    await enableDarkMode(page);
    await seedAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto(`/flights/details?id=${FLIGHT_ID}`);
  });

  test('roster passes accessibility checks in dark mode', async ({ page }) => {
    await expectDarkMode(page);
    await expect(page.getByRole('link', { name: 'Pat Paired' })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('link', { name: 'Uma Unpaired' })).toBeVisible();
    await expectAccessible(page);
  });
});
