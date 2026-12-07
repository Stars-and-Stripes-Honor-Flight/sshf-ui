/**
 * @jest-environment node
 *
 * Staff pages must refuse to be embedded. Next.js 15.5.29 sends framing headers
 * only when next.config `headers()` (or middleware) supplies them, and this
 * server is the process Cloud Run runs. These requests are cross-site iframe
 * navigations, the same request a third-party page makes when it embeds a
 * review screen.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Agent } from 'undici';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

const DOCUMENT_PATHS = [
  '/',
  '/auth/domain/sign-in',
  '/review/applications',
  '/review/applications/detail?id=review-app-1',
  '/veterans',
];

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function headerValue(response, name) {
  return response.headers.get(name) || '';
}

describe('document responses forbid framing', () => {
  let child;
  let baseUrl;
  let serverLogs = '';
  const agent = new Agent();

  beforeAll(async () => {
    const port = await freePort();
    baseUrl = `http://127.0.0.1:${port}`;
    const nextBin = path.join(repoRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
    child = spawn(process.execPath, [nextBin, 'dev', '-H', '127.0.0.1', '-p', String(port)], {
      cwd: repoRoot,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        NODE_ENV: 'development',
        NEXT_TELEMETRY_DISABLED: '1',
        NEXT_PUBLIC_API_URL: 'http://127.0.0.1:9',
        NEXT_PUBLIC_GOOGLE_CLIENT_ID: 'test-google-client-id',
        NEXT_PUBLIC_ENVIRONMENT: 'Test',
      },
    });

    const append = (chunk) => {
      serverLogs += chunk.toString();
      if (serverLogs.length > 30000) {
        serverLogs = serverLogs.slice(-30000);
      }
    };
    child.stdout.on('data', append);
    child.stderr.on('data', append);

    const started = Date.now();
    let ready = false;
    while (Date.now() - started < 120000) {
      if (child.exitCode != null) {
        throw new Error(`next dev exited ${child.exitCode}\n${serverLogs}`);
      }
      try {
        const response = await fetch(`${baseUrl}/`, { dispatcher: agent });
        if (response.status < 500) {
          ready = true;
          break;
        }
      } catch {
        // Server is still binding.
      }
      await new Promise((resolve) => {
        setTimeout(resolve, 400);
      });
    }
    if (!ready) {
      throw new Error(`next dev did not become ready\n${serverLogs}`);
    }
  }, 150000);

  afterAll(async () => {
    if (child && child.pid) {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        child.kill('SIGTERM');
      }
    }
    child?.stdout?.destroy();
    child?.stderr?.destroy();
    await new Promise((resolve) => {
      if (!child || child.exitCode != null) {
        resolve();
        return;
      }
      const timer = setTimeout(resolve, 3000);
      child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    await agent.close();
  });

  test.each(DOCUMENT_PATHS)(
    'GET %s as a cross-site iframe sends X-Frame-Options DENY and frame-ancestors none',
    async (documentPath) => {
      const response = await fetch(`${baseUrl}${documentPath}`, {
        dispatcher: agent,
        redirect: 'follow',
        headers: {
          'Sec-Fetch-Dest': 'iframe',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'cross-site',
        },
      });

      expect(response.status).toBe(200);
      expect(headerValue(response, 'content-type')).toMatch(/text\/html/i);

      const frameOptions = headerValue(response, 'x-frame-options');
      expect(frameOptions).toMatch(/^DENY$/i);

      const policy = headerValue(response, 'content-security-policy');
      expect(policy).toMatch(/frame-ancestors\s+'none'/i);
    },
    60000
  );

  test('a top-level navigation to the review screen also forbids framing', async () => {
    const response = await fetch(`${baseUrl}/review/applications/detail?id=review-app-1`, {
      dispatcher: agent,
      redirect: 'manual',
    });

    expect(response.status).toBe(200);
    expect(headerValue(response, 'x-frame-options')).toMatch(/^DENY$/i);
    expect(headerValue(response, 'content-security-policy')).toMatch(/frame-ancestors\s+'none'/i);
  }, 60000);
});
