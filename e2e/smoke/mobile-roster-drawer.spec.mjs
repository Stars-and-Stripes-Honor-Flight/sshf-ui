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
    // Temporary: remove when the dark-mode contrast theme fix lands (Refs #466)
    await expectAccessible(page, {
      contrastExclude: ['ul[aria-label="Roster"] .MuiAvatar-root[aria-hidden="true"]'],
    });

    const editPat = page.getByRole('button', { name: 'Edit Pat Paired' });
    await expect(editPat).toBeVisible();
    const editBox = await editPat.boundingBox();
    expect(editBox?.width ?? 0).toBeGreaterThanOrEqual(44);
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

    await expect
      .poll(async () => {
        const viewport = page.viewportSize();
        const box = await sheet.boundingBox();
        if (!box || !viewport) {
          return Number.POSITIVE_INFINITY;
        }
        return Math.abs(box.y + box.height - viewport.height);
      })
      .toBeLessThanOrEqual(8);

    await sheet.evaluate((node) =>
      Promise.all(node.getAnimations({ subtree: true }).map((animation) => animation.finished))
    );

    await expectAccessible(page, { include: ['[role="dialog"]'] });

    await sheet.getByRole('button', { name: 'Close' }).click();
    await expect(sheet).toBeHidden();
    await expect(editPat).toBeVisible();
    await expect(editPat).toBeFocused();
  });
});
