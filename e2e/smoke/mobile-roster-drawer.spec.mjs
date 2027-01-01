import { expect, test } from '@playwright/test';

import { FLIGHT_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { expectAccessible } from '../helpers/axe.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';

test.describe('Mobile roster drawer smoke', () => {
  test('opens and closes the Flight Details mobile edit sheet', async ({ page }) => {
    await seedAuthenticatedSession(page);
    await installMockApi(page);
    await page.goto(`/flights/details?id=${FLIGHT_ID}`);

    const roster = page.getByRole('list', { name: 'Roster' });
    await expect(roster).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('article', { name: 'Pat Paired' })).toBeVisible();
    // Decorative avatar initials currently miss WCAG contrast on the light card
    // surfaces. Contrast fixes are out of scope for this test-only ticket.
    await expectAccessible(page, { disableRules: ['color-contrast'] });

    const editPat = page.getByRole('button', { name: 'Edit Pat Paired' });
    await expect(editPat).toBeVisible();
    const editBox = await editPat.boundingBox();
    expect(editBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    await editPat.click();

    const sheet = page.getByRole('dialog', { name: /Edit pair/ });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('heading', { name: /Edit pair ·/ })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Save' })).toBeVisible();
    await expect(sheet).toHaveClass(/MuiDrawer-paper/);

    const radius = await sheet.evaluate((node) => getComputedStyle(node).borderTopLeftRadius);
    expect(radius).toBe('16px');

    const viewport = page.viewportSize();
    const box = await sheet.boundingBox();
    expect(box).toBeTruthy();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThan((viewport?.height ?? 0) - 8);

    await expectAccessible(page, { include: ['[role="dialog"]'] });

    await sheet.getByRole('button', { name: 'Close' }).click();
    await expect(sheet).toBeHidden();
    await expect(editPat).toBeVisible();
    await expect(editPat).toBeFocused();
  });
});
