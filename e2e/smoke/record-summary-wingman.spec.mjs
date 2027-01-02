/* eslint-disable testing-library/prefer-screen-queries */

import { expect, test } from '@playwright/test';

import { E2E_API_ORIGIN } from '../constants.mjs';
import { GUARDIAN_ID, VETERAN_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { createMockApiState, installMockApi } from '../helpers/mock-api.mjs';
import { catalogFixture } from '../../src/test/home-search-fixtures.js';

const records = [
  { name: 'guardian', id: GUARDIAN_ID, metadataId: 'guardian-info' },
  { name: 'veteran', id: VETERAN_ID, metadataId: 'veteran-info' },
];

async function setLayout(page, metadataId, expectedStacked) {
  const metadataCard = page.locator(`#${metadataId}`);
  const metadataColumn = metadataCard.locator('xpath=..');
  const summaryRow = metadataColumn.locator('xpath=..');
  const statusHeading = page.getByText('Good to Fly Status', { exact: true });
  const statusCard = statusHeading.locator(
    'xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " MuiCard-root ")]'
  );

  const [metadataBounds, statusBounds] = await Promise.all([
    metadataCard.boundingBox(),
    statusCard.boundingBox(),
  ]);
  expect(metadataBounds).not.toBeNull();
  expect(statusBounds).not.toBeNull();

  if (expectedStacked) {
    expect(statusBounds.y).toBeGreaterThanOrEqual(metadataBounds.y + metadataBounds.height - 1);
    expect(statusBounds.width).toBeGreaterThanOrEqual(metadataBounds.width - 2);
    const rowWidth = await summaryRow.evaluate((element) => element.getBoundingClientRect().width);
    expect(metadataBounds.width).toBeGreaterThan(rowWidth * 0.8);
    const viewportWidth = page.viewportSize().width;
    expect(metadataBounds.x + metadataBounds.width).toBeLessThanOrEqual(viewportWidth + 1);
    expect(statusBounds.x + statusBounds.width).toBeLessThanOrEqual(viewportWidth + 1);
  } else {
    expect(Math.abs(statusBounds.y - metadataBounds.y)).toBeLessThan(2);
    expect(statusBounds.x).toBeGreaterThan(metadataBounds.x);
  }
}

async function expectUnclipped(locator) {
  await expect(locator).toBeVisible();
  const clipped = await locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const style = window.getComputedStyle(parent);
      const parentRect = parent.getBoundingClientRect();
      if (['hidden', 'clip'].includes(style.overflowX) && (rect.left < parentRect.left || rect.right > parentRect.right)) {
        return true;
      }
      if (['hidden', 'clip'].includes(style.overflowY) && (rect.top < parentRect.top || rect.bottom > parentRect.bottom)) {
        return true;
      }
    }
    return false;
  });
  expect(clipped).toBe(false);
}

async function openWingman(page, isMobile) {
  await page.getByRole('button', { name: 'Wingman' }).click();
  const panel = isMobile
    ? page.getByRole('dialog', { name: 'Wingman assistant' })
    : page.getByRole('complementary', { name: 'Wingman assistant' });
  await expect(panel).toBeVisible();
  return panel;
}

async function closeWingman(panel) {
  await panel.getByRole('button', { name: /^close( wingman)?$/i }).click();
  await expect(panel).toBeHidden();
}

for (const record of records) {
  for (const colorScheme of ['light', 'dark']) {
    test(`${record.name} summary remains usable with Wingman across viewports (${colorScheme})`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.emulateMedia({ colorScheme });
      await page.addInitScript((scheme) => window.localStorage.setItem('mui-mode', scheme), colorScheme);
      await seedAuthenticatedSession(page);
      const state = createMockApiState();
      state.guardian.medical.form = false;
      state.guardian.flight.training = 'None';
      await installMockApi(page, state);
      await page.route(`${E2E_API_ORIGIN}/search/catalog`, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(catalogFixture({ features: { interpret: true } })),
        });
      });

      await page.goto(
        record.name === 'guardian' ? `/guardians/details?id=${record.id}` : `/veterans/details?id=${record.id}`
      );
      const metadataCard = page.locator(`#${record.metadataId}`);
      await expect(metadataCard).toBeVisible({ timeout: 30_000 });
      await expect(page.getByRole('button', { name: 'Wingman' })).toBeVisible({ timeout: 15_000 });

      await setLayout(page, record.metadataId, false);
      const panel = await openWingman(page, false);
      if (colorScheme === 'light') {
        await page.screenshot({ path: testInfo.outputPath(`${record.name}-desktop-open.png`) });
      }
      await setLayout(page, record.metadataId, true);

      const medicalLevel = record.name === 'guardian' ? 'Medical Level: A' : 'Medical Level: 1';
      await expectUnclipped(metadataCard.getByText(medicalLevel, { exact: true }));
      await expectUnclipped(metadataCard.locator('label:visible').filter({ hasText: 'Application Date' }));
      await expectUnclipped(metadataCard.locator('input[type="date"]:visible'));
      await expectUnclipped(page.getByText('Medical form not completed', { exact: true }));
      if (record.name === 'guardian') {
        await expectUnclipped(page.getByText('Training not completed', { exact: true }));
      }
      await closeWingman(panel);
      await setLayout(page, record.metadataId, false);

      await page.setViewportSize({ width: 390, height: 844 });
      await setLayout(page, record.metadataId, true);
      const mobilePanel = await openWingman(page, true);
      await setLayout(page, record.metadataId, true);
      await closeWingman(mobilePanel);
      await setLayout(page, record.metadataId, true);
    });
  }
}
