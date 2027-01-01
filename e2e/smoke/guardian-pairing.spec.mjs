import { expect, test } from '@playwright/test';

import { GUARDIAN_ID, PAIR_SEARCH_VETERAN_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { createMockApiState, installMockApi } from '../helpers/mock-api.mjs';

test.describe('Guardian pairing smoke', () => {
  test('pairs a veteran from the dialog and saves', async ({ page }) => {
    await seedAuthenticatedSession(page);
    const state = createMockApiState();
    await installMockApi(page, state);

    await page.goto(`/guardians/details?id=${GUARDIAN_ID}`);
    await expect(page.getByRole('button', { name: 'Save Changes' })).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Manage Pairing', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Veteran Pairing Management' })).toBeVisible();

    await page.getByPlaceholder('Search veterans by last name...').fill('Taylor');
    await expect(page.getByText('Taylor Example')).toBeVisible({ timeout: 15_000 });

    await page.getByText('Taylor Example').click();
    await page.getByRole('button', { name: /^Apply \(\d+\)$/ }).click();

    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText(/guardian updated successfully/i)).toBeVisible({ timeout: 15_000 });

    const pairings = state.lastGuardianUpdate?.veteran?.pairings ?? [];
    expect(pairings.some((entry) => entry.id === PAIR_SEARCH_VETERAN_ID)).toBe(true);
  });

  test('opens and closes the pairing dialog from the keyboard and returns focus', async ({ page }) => {
    await seedAuthenticatedSession(page);
    await installMockApi(page);

    await page.goto(`/guardians/details?id=${GUARDIAN_ID}`);
    await expect(page.getByRole('button', { name: 'Save Changes' })).toBeVisible({ timeout: 30_000 });

    const nav = page.getByRole('navigation', { name: 'Main' });
    await nav.getByRole('link', { name: 'Dashboard' }).focus();
    await page.keyboard.press('Tab');
    await expect(nav.getByRole('link', { name: 'Veterans & Guardians' })).toBeFocused();

    const managePairing = page.getByRole('button', { name: 'Manage Pairing', exact: true });
    await managePairing.focus();
    await page.keyboard.press('Enter');

    const dialog = page.getByRole('dialog', { name: 'Veteran Pairing Management' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Veteran Pairing Management' })).toBeVisible();

    // MUI focuses the dialog container on open. Wait for that specific node so
    // Tab cannot fire while focus is still on document.body.
    await expect
      .poll(async () =>
        dialog.evaluate((node) => {
          const active = document.activeElement;
          return Boolean(
            active &&
              active !== document.body &&
              (active === node || node.contains(active) || active === node.parentElement)
          );
        })
      )
      .toBe(true);
    await page.keyboard.press('Tab');
    await expect
      .poll(async () =>
        dialog.evaluate((node) => {
          const active = document.activeElement;
          return Boolean(active && (active === node || node.contains(active)));
        })
      )
      .toBe(true);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(managePairing).toBeFocused();
  });
});
