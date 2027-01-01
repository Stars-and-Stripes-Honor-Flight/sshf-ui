import { test, expect } from '@playwright/test';

import { FLIGHT_ID, GUARDIAN_ID, VETERAN_ID } from '../fixtures/records.mjs';
import { seedAuthenticatedSession } from '../helpers/auth.mjs';
import { installMockApi } from '../helpers/mock-api.mjs';

const pages = [
  {
    name: 'veteran edit',
    path: `/veterans/details?id=${VETERAN_ID}`,
    ready: (page) => page.getByRole('button', { name: 'Save Changes' }),
  },
  {
    name: 'guardian edit',
    path: `/guardians/details?id=${GUARDIAN_ID}`,
    ready: (page) => page.getByRole('button', { name: 'Save Changes' }),
  },
  {
    name: 'Flight Details',
    path: `/flights/details?id=${FLIGHT_ID}`,
    ready: (page) => page.getByRole('link', { name: 'Pat Paired' }),
  },
];

const viewports = [
  { width: 390, height: 844, colorScheme: 'light' },
  { width: 1280, height: 800, colorScheme: 'light' },
  { width: 390, height: 844, colorScheme: 'dark' },
  { width: 1280, height: 800, colorScheme: 'dark' },
];

test('sticky record headers cover the app header in one opaque, flush stack', async ({ page }) => {
  await seedAuthenticatedSession(page);
  await installMockApi(page);
  await page.addInitScript(() => {
    if (!window.localStorage.getItem('mui-mode')) {
      window.localStorage.setItem('mui-mode', 'light');
    }
  });

  let hasNavigated = false;
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ colorScheme: viewport.colorScheme });

    for (const route of pages) {
      if (hasNavigated) {
        await page.evaluate((mode) => window.localStorage.setItem('mui-mode', mode), viewport.colorScheme);
      }
      await page.goto(route.path);
      hasNavigated = true;
      await expect(route.ready(page)).toBeVisible({ timeout: 20_000 });

      const sectionNav = page.getByRole('navigation', { name: 'Form sections' });
      const hasSectionNav = (await sectionNav.count()) > 0;
      if (route.name === 'veteran edit' && viewport.width === 390 && viewport.colorScheme === 'light') {
        if (process.env.STICKY_HEADER_BEFORE_SCREENSHOT_PATH) {
          await page.screenshot({
            path: process.env.STICKY_HEADER_BEFORE_SCREENSHOT_PATH,
            fullPage: false,
          });
        }
      }

      await page.evaluate((hasSectionNav) => {
        if (hasSectionNav) {
          const nav = document.querySelector('[aria-label="Form sections"]');
          const stickyTop = Number.parseFloat(getComputedStyle(nav).top) || 0;
          window.scrollTo(0, window.scrollY + nav.getBoundingClientRect().top - stickyTop);
          return;
        }

        const roster = [...document.querySelectorAll('[data-roster-sticky-unit="true"]')].find(
          (node) =>
            getComputedStyle(node).display !== 'none' &&
            getComputedStyle(node).position === 'sticky'
        );
        if (roster && window.innerWidth >= 900) {
          const stickyTop = Number.parseFloat(getComputedStyle(roster).top) || 0;
          window.scrollTo(0, window.scrollY + roster.getBoundingClientRect().top - stickyTop);
          return;
        }

        window.scrollTo(0, 200);
      }, hasSectionNav);

      const stickyBar = page.getByTestId('sticky-header-bar');
      await expect(stickyBar).toBeVisible();
      await stickyBar.evaluate((node) =>
        Promise.all(node.getAnimations().map((animation) => animation.finished))
      );

      const stack = await page.evaluate(() => {
        const sticky = document.querySelector('[data-testid="sticky-header-bar"]');
        const appHeader = document.querySelector('[data-testid="main-nav-header"]');
        const navigation = document.querySelector('[aria-label="Form sections"]');
        const roster = [...document.querySelectorAll('[data-roster-sticky-unit="true"]')].find(
          (node) =>
            getComputedStyle(node).display !== 'none' &&
            getComputedStyle(node).position === 'sticky'
        );
        const stickyBox = sticky.getBoundingClientRect();
        const appHeaderBox = appHeader.getBoundingClientRect();
        const color = getComputedStyle(sticky);
        const rgbaMatch = color.backgroundColor.match(
          /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$/
        );

        return {
          stickyTop: stickyBox.top,
          stickyBottom: stickyBox.bottom,
          stickyHeight: stickyBox.height,
          stickyZIndex: Number(color.zIndex),
          backgroundColor: color.backgroundColor,
          backgroundAlpha: rgbaMatch
            ? Number(rgbaMatch[1])
            : color.backgroundColor.startsWith('rgb(')
              ? 1
              : null,
          backdropFilter: color.backdropFilter,
          appHeaderTop: appHeaderBox.top,
          appHeaderBottom: appHeaderBox.bottom,
          appHeaderHeight: appHeaderBox.height,
          appHeaderZIndex: Number(getComputedStyle(appHeader).zIndex),
          navigationTop: navigation?.getBoundingClientRect().top ?? null,
          rosterTop: roster?.getBoundingClientRect().top ?? null,
        };
      });

      expect(stack.stickyTop).toBe(0);
      expect(stack.appHeaderTop).toBe(0);
      expect(stack.stickyZIndex).toBeGreaterThan(stack.appHeaderZIndex);
      expect(Math.abs(stack.stickyHeight - stack.appHeaderHeight)).toBeLessThanOrEqual(1);
      expect(stack.backgroundAlpha).toBe(1);
      expect(stack.backdropFilter).toBe('none');

      if (hasSectionNav) {
        expect(Math.abs(stack.navigationTop - stack.stickyBottom)).toBeLessThanOrEqual(1);
      } else if (route.name === 'Flight Details' && viewport.width >= 900) {
        expect(Math.abs(stack.rosterTop - stack.stickyBottom)).toBeLessThanOrEqual(1);
      }

      if (
        route.name === 'veteran edit' &&
        viewport.width === 390 &&
        viewport.colorScheme === 'light' &&
        process.env.STICKY_HEADER_AFTER_SCREENSHOT_PATH
      ) {
        await page.screenshot({
          path: process.env.STICKY_HEADER_AFTER_SCREENSHOT_PATH,
          fullPage: false,
        });
      }

      if (viewport.colorScheme === 'dark') {
        await expect(page.locator('html')).toHaveClass(/(^|\s)dark(\s|$)/);
      } else {
        await expect(page.locator('html')).not.toHaveClass(/(^|\s)dark(\s|$)/);
      }
    }
  }
});
