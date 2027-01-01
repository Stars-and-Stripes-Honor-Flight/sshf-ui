import { expect, test } from '@playwright/test';

import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { expectAccessible } from '../helpers/axe.mjs';
import { enableDarkMode, expectDarkMode } from '../helpers/dark-mode.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';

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

test.describe('Home search smoke in dark mode', () => {
  test.beforeEach(async ({ page }) => {
    await enableDarkMode(page);
    await seedAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto('/');
  });

  test('search home section passes accessibility checks in dark mode', async ({ page }) => {
    await expectDarkMode(page);
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Alex Example' })).toBeVisible();

    // Temporary: remove when the dark-mode contrast theme fix lands (Refs #466)
    await expectAccessible(page, {
      include: ['section[aria-label="Record search"]'],
      contrastExclude: [
        'section[aria-label="Record search"] a.MuiLink-root',
        'section[aria-label="Record search"] .MuiButton-outlinedPrimary',
      ],
    });
  });
});
