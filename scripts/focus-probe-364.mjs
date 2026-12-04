/**
 * Playwright probe: roster mobile edit sheet focus after close paths (390×844).
 * Fictional flight-362 data only; mock API on 9999, Next on 3020.
 */
import { spawn } from 'node:child_process';
import http from 'node:http';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const REPO = '/agent/repos/sshf-ui';
const MOCK_PORT = 9999;
const NEXT_PORT = 3020;
const FLIGHT_ID = 'flight-362';

const fixtureUrl = pathToFileURL(
  path.join(REPO, 'src/app/(main)/flights/details/test-fixtures/roster-screen-fixture.js')
).href;

const { flightDetailsPayload, assignmentPayload } = await import(fixtureUrl);

const MOCK = {
  permissions: {
    permissions: ['records:read', 'records:write', 'flights:manage', 'exports:read', 'flights:read'],
    roles: ['admin'],
    hasAccess: true,
    evaluatedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  },
  flight: {
    _id: FLIGHT_ID,
    _rev: '1-rev',
    type: 'Flight',
    name: 'Fall 2026 Flight',
    flight_date: '2026-10-17',
    capacity: 40,
    completed: false,
  },
  details: flightDetailsPayload,
  assignments: assignmentPayload,
};

function startMockApi() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${MOCK_PORT}`);
    const cors = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    };
    const json = (code, body) => {
      res.writeHead(code, cors);
      res.end(JSON.stringify(body));
    };
    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      res.end();
      return;
    }
    if (url.pathname === '/user/permissions') return json(200, MOCK.permissions);
    if (url.pathname === '/openapi.json') return json(200, { info: { version: 'probe' } });
    if (url.pathname === '/flights') return json(200, [MOCK.flight]);
    if (url.pathname === `/flights/${FLIGHT_ID}`) return json(200, MOCK.flight);
    if (url.pathname === `/flights/${FLIGHT_ID}/detail`) return json(200, MOCK.details);
    if (url.pathname === `/flights/${FLIGHT_ID}/assignments`) return json(200, MOCK.assignments);
    if (url.pathname.match(/^\/veterans\/[^/]+\/seat$/) && req.method === 'PATCH') {
      return json(200, { _id: 'vet-ada', _rev: '2-vet', type: 'Veteran', flight: { seat: '9Z' } });
    }
    if (url.pathname.startsWith('/veterans/') && (req.method === 'PUT' || req.method === 'PATCH')) {
      return json(200, { _id: 'vet-ada', _rev: '2-vet', type: 'Veteran' });
    }
    if (url.pathname.startsWith('/guardians/') && (req.method === 'PUT' || req.method === 'PATCH')) {
      return json(200, { _id: 'grd-gus', _rev: '2-grd', type: 'Guardian' });
    }
    json(404, { message: 'not found', path: url.pathname });
  });
  return new Promise((resolve) => server.listen(MOCK_PORT, '127.0.0.1', () => resolve(server)));
}

function waitForUrl(url, attempts = 120) {
  return new Promise((resolve, reject) => {
    let n = 0;
    const tick = () => {
      http
        .get(url, (res) => {
          res.resume();
          resolve();
        })
        .on('error', () => {
          n += 1;
          if (n >= attempts) reject(new Error(`timeout ${url}`));
          else setTimeout(tick, 500);
        });
    };
    tick();
  });
}

const DESCRIBE_ACTIVE = `() => {
  const el = document.activeElement;
  if (el == null) return { kind: 'null' };
  if (el === document.body) return { kind: 'body', tag: 'BODY' };
  const label = el.getAttribute('aria-label');
  const role = el.getAttribute('role');
  const tag = el.tagName;
  const text = (el.innerText || el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 60);
  return { kind: 'element', tag, role, ariaLabel: label, text };
}`;

async function waitForRoster(page) {
  try {
    await page.getByRole('button', { name: 'Edit Ada Example' }).waitFor({ timeout: 90000 });
  } catch (err) {
    const debug = {
      url: page.url(),
      title: await page.title(),
      snippet: await page.locator('body').innerText().then((t) => t.slice(0, 500)).catch(() => ''),
    };
    throw new Error(`roster never loaded: ${JSON.stringify(debug)}`);
  }
}

function rosterSheet(page) {
  return page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: /Edit Ada/i }) });
}

async function openAdaSheet(page) {
  const edit = page.getByRole('button', { name: 'Edit Ada Example' });
  await edit.click({ force: true });
  await page.getByRole('dialog').waitFor();
  await page.getByLabel('Veteran Seat').waitFor();
  return edit;
}

async function dirtySeat(page) {
  const seat = page.getByLabel('Veteran Seat');
  await seat.click();
  await seat.fill('9Z');
  await seat.blur();
}

async function clickScrim(page) {
  const scrim = page.getByRole('dialog').locator(':scope > div').first();
  await scrim.click({ position: { x: 24, y: 24 }, force: true });
}

async function readActive(page) {
  await page.waitForTimeout(400);
  return page.evaluate(DESCRIBE_ACTIVE);
}

async function wireAuthAndApi(context) {
  await context.addInitScript(() => {
    localStorage.setItem('google-access-token', 'probe-token');
    localStorage.setItem('google-token-expiry', String(Date.now() + 7200000));
    localStorage.setItem('google-has-refresh-session', '1');
    const style = document.createElement('style');
    style.textContent = 'nextjs-portal { display: none !important; pointer-events: none !important; }';
    document.documentElement.appendChild(style);
  });
  await context.route(/googleapis\.com\/oauth2\/v3\/userinfo/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        sub: 'probe-user',
        email: 'probe@example.invalid',
        given_name: 'Probe',
        family_name: 'User',
        picture: '',
      }),
    })
  );
  await context.route(/\/api\/auth\/refresh/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ accessToken: 'probe-token', expiresIn: 7200 }),
    })
  );
  await context.route(`http://127.0.0.1:${MOCK_PORT}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/user/permissions') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK.permissions) });
    }
    if (url.pathname === `/flights/${FLIGHT_ID}/detail`) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK.details) });
    }
    if (url.pathname === `/flights/${FLIGHT_ID}`) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK.flight) });
    }
    if (url.pathname === `/flights/${FLIGHT_ID}/assignments`) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK.assignments) });
    }
  return route.continue();
  });
}

async function discardUnsaved(page) {
  await page.getByRole('button', { name: 'Discard Changes' }).click({ force: true });
  await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 10000 });
}

async function main() {
  const mockServer = await startMockApi();
  const next = spawn('npm', ['run', 'start', '--', '-p', String(NEXT_PORT)], {
    cwd: REPO,
    env: {
      ...process.env,
      NEXT_PUBLIC_API_URL: `http://127.0.0.1:${MOCK_PORT}`,
    },
    stdio: 'pipe',
  });
  await waitForUrl(`http://127.0.0.1:${NEXT_PORT}/`, 120);

  let browser;
  const results = {};

  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await wireAuthAndApi(context);
    const page = await context.newPage();

    const runScenario = async (name, fn) => {
      try {
        await page.goto(`http://127.0.0.1:${NEXT_PORT}/flights/details?id=${FLIGHT_ID}`, {
          waitUntil: 'domcontentloaded',
          timeout: 120000,
        });
        await waitForRoster(page);
        results[name] = await fn(page);
      } catch (err) {
        results[name] = { error: String(err) };
      }
    };

    await runScenario('discard_via_scrim_pointer', async (page) => {
      await openAdaSheet(page);
      await dirtySeat(page);
      await clickScrim(page);
      await page.getByRole('button', { name: 'Discard Changes' }).waitFor({ timeout: 10000 });
      await discardUnsaved(page);
      return readActive(page);
    });

    await runScenario('discard_via_close_icon_pointer', async (page) => {
      await openAdaSheet(page);
      await dirtySeat(page);
      await rosterSheet(page).getByRole('button', { name: 'Close' }).click({ force: true });
      await discardUnsaved(page);
      return readActive(page);
    });

    await runScenario('discard_via_footer_cancel_pointer', async (page) => {
      await openAdaSheet(page);
      await dirtySeat(page);
      await rosterSheet(page).getByRole('button', { name: 'Cancel', exact: true }).click({ force: true });
      await discardUnsaved(page);
      return readActive(page);
    });

    await runScenario('discard_via_scrim_key', async (page) => {
      await openAdaSheet(page);
      await dirtySeat(page);
      await page.getByRole('dialog').press('Escape');
      await page.getByRole('button', { name: 'Discard Changes' }).waitFor({ timeout: 10000 });
      await discardUnsaved(page);
      return readActive(page);
    });

    await runScenario('clean_escape', async (page) => {
      await openAdaSheet(page);
      await page.getByRole('dialog').press('Escape');
      await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 10000 });
      return readActive(page);
    });

    await runScenario('clean_scrim_pointer', async (page) => {
      await openAdaSheet(page);
      await clickScrim(page);
      await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 10000 });
      return readActive(page);
    });

    await runScenario('save_dirty', async (page) => {
      await openAdaSheet(page);
      await dirtySeat(page);
      await rosterSheet(page).getByRole('button', { name: 'Save', exact: true }).click({ force: true });
      await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 15000 });
      return readActive(page);
    });

    // Resize while dirty
    const resizeContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await wireAuthAndApi(resizeContext);
    const resizePage = await resizeContext.newPage();
    await resizePage.goto(`http://127.0.0.1:${NEXT_PORT}/flights/details?id=${FLIGHT_ID}`, {
      waitUntil: 'domcontentloaded',
      timeout: 120000,
    });
    await waitForRoster(resizePage);
    await openAdaSheet(resizePage);
    await dirtySeat(resizePage);
    const seatBefore = await resizePage.getByLabel('Veteran Seat').inputValue();
    await resizePage.setViewportSize({ width: 950, height: 844 });
    await resizePage.waitForTimeout(800);
    const sheetOpen = await resizePage.getByRole('heading', { name: /Edit Ada/i }).isVisible().catch(() => false);
    const dialogCount = await resizePage.getByRole('dialog').count();
    const desktopTable = await resizePage.locator('[data-scroll-container="true"]').count();
    const pageText = await resizePage.locator('body').innerText();
    results.resize_past_900_dirty = {
      seatTypedWhileMobile: seatBefore,
      sheetHeadingVisibleAfterResize: sheetOpen,
      dialogRoleCount: dialogCount,
      desktopScrollContainerCount: desktopTable,
      pageIncludes9Z: pageText.includes('9Z'),
      pageIncludes1A: pageText.includes('1A'),
      editLost: !sheetOpen && !pageText.includes('9Z'),
    };
    await resizeContext.close();
    await context.close();

    const outPath = '/cursor/stores/bot/pr364-probe/focus-probe-364-results.json';
    writeFileSync(outPath, JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally {
    if (browser) await browser.close();
    next.kill('SIGTERM');
    mockServer.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});