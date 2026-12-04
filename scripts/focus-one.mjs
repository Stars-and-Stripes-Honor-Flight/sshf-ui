import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import http from 'node:http';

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
  if (url.pathname.match(/^\/veterans\/[^/]+\/seat$/)) return json(200, {});
  json(404, {});
});
await new Promise((r) => mockServer.listen(MOCK_PORT, '127.0.0.1', r));

const next = spawn('npm', ['run', 'start', '--', '-p', String(NEXT_PORT)], {
  cwd: REPO,
  env: { ...process.env, NEXT_PUBLIC_API_URL: `http://127.0.0.1:${MOCK_PORT}` },
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 2500));

const browser = await chromium.launch();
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
const page = await context.newPage();
await page.goto(`http://127.0.0.1:${NEXT_PORT}/flights/details?id=${FLIGHT_ID}`, { timeout: 60000 });
await page.getByRole('button', { name: 'Edit Ada Example' }).waitFor({ timeout: 60000 });
await page.getByRole('button', { name: 'Edit Ada Example' }).click({ force: true });
await page.getByLabel('Veteran Seat').fill('9Z');
await page.getByLabel('Close', { exact: true }).click({ force: true });
await page.getByRole('button', { name: 'Discard Changes' }).click({ force: true });
await page.waitForTimeout(1200);
const active = await page.evaluate(() => {
  const el = document.activeElement;
  return {
    path: 'discard_close_icon_then_discard',
    tag: el?.tagName,
    ariaLabel: el?.getAttribute?.('aria-label'),
    isBody: el === document.body,
  };
});
console.log(JSON.stringify(active, null, 2));
await browser.close();
next.kill();
mockServer.close();