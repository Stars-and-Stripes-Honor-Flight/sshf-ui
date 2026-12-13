import { test, expect } from '@playwright/test';

import { GUARDIAN_ID, PAIR_SEARCH_VETERAN_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { createMockApiState, installMockApi } from '../helpers/mock-api.mjs';

test.describe('Guardian pairing smoke', () => {
  test('pairs a veteran from the dialog and saves', async ({ page }) => {
    await seedAuthenticatedSession(page);
    const state = createMockApiState();
    await installMockApi(page, state);

    await page.goto(`/guardians/details?id=${GUARDIAN_ID}`);
    await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Manage Pairing', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Veteran Pairing Management' })
    ).toBeVisible();

    await page.getByPlaceholder('Search veterans by last name...').fill('Taylor');
    await expect(page.getByText('Taylor Example')).toBeVisible({ timeout: 15_000 });

    await page.getByText('Taylor Example').click();
    await page.getByRole('button', { name: /^Apply \(\d+\)$/ }).click();

    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText(/guardian updated successfully/i)).toBeVisible({ timeout: 15_000 });

    const pairings = state.lastGuardianUpdate?.veteran?.pairings ?? [];
    expect(pairings.some((entry) => entry.id === PAIR_SEARCH_VETERAN_ID)).toBe(true);
  });
});