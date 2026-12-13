import { test, expect } from '@playwright/test';

import { paths } from '../../src/paths.js';
import { installMockApi } from '../helpers/mock-api.mjs';
import { clearAuthenticatedSession, seedAuthenticatedSession } from '../helpers/auth.mjs';
import { expectAccessible } from '../helpers/axe.mjs';

test.describe('Auth smoke', () => {
  test('redirects unauthenticated visitors to domain sign-in', async ({ page }) => {
    await clearAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto('/');

    await expect(page).toHaveURL(
      (url) => new URL(url).pathname === paths.auth.domain.signIn
    );
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByRole('button', { name: /continue with google/i })).toBeVisible();
  });

  test('sign-in screen passes automated accessibility checks', async ({ page }) => {
    await clearAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto(paths.auth.domain.signIn);

    await expectAccessible(page);
  });

  test('authenticated session reaches home search', async ({ page }) => {
    await seedAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Search', level: 2 })).toBeVisible();
    await expect(
      page.getByRole('textbox', { name: 'Search veterans and guardians' })
    ).toBeVisible();
  });
});