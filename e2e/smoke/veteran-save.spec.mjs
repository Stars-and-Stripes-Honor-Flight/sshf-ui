import { test, expect } from '@playwright/test';

import { VETERAN_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { createMockApiState, installMockApi } from '../helpers/mock-api.mjs';
test.describe('Veteran edit smoke', () => {
  test('edits call notes and saves via mocked API', async ({ page }) => {
    await seedAuthenticatedSession(page);
    const state = createMockApiState();
    await installMockApi(page, state);

    await page.goto(`/veterans/details?id=${VETERAN_ID}`);

    await expect(page.getByRole('button', { name: 'Save Changes' })).toBeVisible();

    const notes = page.locator('textarea[name="call.notes"]');
    await notes.scrollIntoViewIfNeeded();
    await notes.fill('E2E call center note from smoke test.');

    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText(/updated successfully/i)).toBeVisible({ timeout: 15_000 });

    expect(state.lastVeteranUpdate?.call?.notes).toBe('E2E call center note from smoke test.');
  });
});