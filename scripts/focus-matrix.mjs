import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { writeFileSync } from 'node:fs';

const REPO = '/agent/repos/sshf-ui';
const MOCK_PORT = 9999;
const NEXT_PORT = 3020;
const FLIGHT_ID = 'flight-362';

const { flightDetailsPayload, assignmentPayload } = await import(
  pathToFileURL(
    path.join(REPO, 'src/app/(main)/flights/details/test-fixtures/roster-screen-fixture.js')
  ).href
);

const MOCK = {
  permissions: {
    permissions: ['records:read', 'records:write', 'flights:manage'],
    roles: ['admin'],
    hasAccess: true,
    evaluatedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  },
  flight: { _id: FLIGHT_ID, _rev: '1', type: 'Flight', name: 'Fall 2026', flight_date: '2026-10-17', capacity: 40, completed: false },
  details: flightDetailsPayload,
  assignments: assignmentPayload,
};

const mockServer = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${MOCK_PORT}`);
  const cors = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const json = (c, b) => { res.writeHead(c, cors); res.end(JSON.stringify(b)); };
  if (url.pathname === '/user/permissions') return json(200, MOCK.permissions);
  if (url.pathname === `/flights/${FLIGHT_ID}/detail`) return json(200, MOCK.details);
  if (url.pathname === `/flights/${FLIGHT_ID}`) return json(200, MOCK.flight);
  if (url.pathname === `/flights/${FLIGHT_ID}/assignments`) return json(200, MOCK.assignments);
  if (url.pathname.match(/^\/veterans\/[^/]+\/seat$/)) return json(200, { _id: 'vet-ada', _rev: '2' });
  json(404, {});
});
await new Promise((r) => mockServer.listen(MOCK_PORT, '127.0.0.1', r));

const next = spawn('npm', ['run', 'start', '--', '-p', String(NEXT_PORT)], {
  cwd: REPO,
  env: { ...process.env, NEXT_PUBLIC_API_URL: `http://127.0.0.1:${MOCK_PORT}` },
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 2500));

const describeActive = `() => {
  const el = document.activeElement;
  if (el == null) return { kind: 'null' };
  if (el === document.body) return { kind: 'body', tag: 'BODY' };
  return { kind: 'element', tag: el.tagName, ariaLabel: el.getAttribute('aria-label'), role: el.getAttribute('role') };
}`;

async function setupContext(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => {
    localStorage.setItem('google-access-token', 'probe-token');
    localStorage.setItem('google-token-expiry', String(Date.now() + 7200000));
    localStorage.setItem('google-has-refresh-session', '1');
  });
  await context.route(/googleapis\.com\/oauth2\/v3\/userinfo/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ sub: 'p', email: 'p@example.invalid', given_name: 'P', family_name: 'U' }),
    })
  );
  await context.route(/\/api\/auth\/refresh/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ accessToken: 'probe-token', expiresIn: 7200 }) })
  );
  return context;
}

async function loadRoster(page) {
  await page.goto(`http://127.0.0.1:${NEXT_PORT}/flights/details?id=${FLIGHT_ID}`, { timeout: 60000 });
  await page.getByRole('button', { name: 'Edit Ada Example' }).waitFor({ timeout: 60000 });
}

async function openDirty(page) {
  await page.getByRole('button', { name: 'Edit Ada Example' }).click({ force: true });
  const seat = page.getByLabel('Veteran Seat');
  await seat.click();
  await seat.fill('9Z');
  await seat.blur();
}

async function clickScrim(page) {
  await page.getByRole('dialog').locator(':scope > div').first().click({ position: { x: 30, y: 30 }, force: true });
}

async function readActive(page) {
  await page.waitForTimeout(800);
  return page.evaluate(describeActive);
}

const browser = await chromium.launch();
const results = {};

async function run(name, fn) {
  const context = await setupContext(browser);
  const page = await context.newPage();
  try {
    await loadRoster(page);
    results[name] = await fn(page);
  } catch (e) {
    results[name] = { error: String(e) };
  }
  await context.close();
}

await run('discard_scrim_pointer', async (page) => {
  await openDirty(page);
  await clickScrim(page);
  await page.getByRole('button', { name: 'Discard Changes' }).click({ force: true });
  await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 15000 });
  return readActive(page);
});

await run('discard_close_icon_pointer', async (page) => {
  await openDirty(page);
  await page.getByLabel('Close', { exact: true }).click({ force: true });
  await page.getByRole('button', { name: 'Discard Changes' }).click({ force: true });
  await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 15000 });
  return readActive(page);
});

await run('discard_escape_key', async (page) => {
  await openDirty(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Discard Changes' }).click({ force: true });
  await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 15000 });
  return readActive(page);
});

await run('clean_escape', async (page) => {
  await page.getByRole('button', { name: 'Edit Ada Example' }).click({ force: true });
  await page.keyboard.press('Escape');
  await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 15000 });
  return readActive(page);
});

await run('clean_scrim_pointer', async (page) => {
  await page.getByRole('button', { name: 'Edit Ada Example' }).click({ force: true });
  await clickScrim(page);
  await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 15000 });
  return readActive(page);
});

await run('save_dirty', async (page) => {
  await openDirty(page);
  await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).scrollIntoViewIfNeeded();
  await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click({ force: true });
  await page.getByRole('heading', { name: /Edit Ada/i }).waitFor({ state: 'detached', timeout: 20000 });
  return readActive(page);
});

const rcx = await setupContext(browser);
const rp = await rcx.newPage();
await loadRoster(rp);
await openDirty(rp);
const typed = await rp.getByLabel('Veteran Seat').inputValue();
await rp.setViewportSize({ width: 950, height: 844 });
await rp.waitForTimeout(800);
const bodyText = await rp.locator('body').innerText();
results.resize_past_900_dirty = {
  seatTypedWhileMobile: typed,
  sheetVisible: await rp.getByRole('heading', { name: /Edit Ada/i }).isVisible().catch(() => false),
  desktopGrid: await rp.locator('[data-scroll-container="true"]').count(),
  pageIncludes9Z: bodyText.includes('9Z'),
  editLost: !(await rp.getByRole('heading', { name: /Edit Ada/i }).isVisible().catch(() => false)) && !bodyText.includes('9Z'),
};
await rcx.close();

writeFileSync('/cursor/stores/bot/pr364-probe/focus-probe-364-results.json', JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));

await browser.close();
next.kill();
mockServer.close();