import { test, expect } from '@playwright/test';

import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';
import { expectAccessible } from '../helpers/axe.mjs';

test.describe('Home search smoke', () => {
  test.beforeEach(async ({ page }) => {
    await seedAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto('/');
  });

  test('runs a structured search and shows fixture results', async ({ page }) => {
    const searchBox = page.getByRole('textbox', { name: 'Search veterans and guardians' });
    await searchBox.fill('Example');
    await page.getByRole('button', { name: 'Search', exact: true }).click();

    await expect(page.getByRole('link', { name: 'Alex Example' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Blair Example' })).toBeVisible();
  });

  test('search home section passes accessibility checks after results load', async ({ page }) => {
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Alex Example' })).toBeVisible();

    await expectAccessible(page, {
      include: ['section[aria-label="Record search"]'],
    });
  });
});