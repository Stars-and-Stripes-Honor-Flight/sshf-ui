/**
 * @jest-environment node
 */

import { NextRequest } from 'next/server';

import {
  AUTH_REQUEST_HEADER,
  SAME_ORIGIN_AUTH_HEADERS,
  isSameOriginAuthRequest,
} from '../same-origin-request';

const PUBLIC_ORIGIN = 'https://sshf-ui.example.run.app';

function requestAt(url, headers) {
  return new NextRequest(url, { method: 'POST', headers });
}

describe('isSameOriginAuthRequest', () => {
  test('the client header constant is the one the routes require', () => {
    expect(SAME_ORIGIN_AUTH_HEADERS).toEqual({ [AUTH_REQUEST_HEADER]: '1' });
  });

  test('accepts a same-origin call whose Origin matches the request URL', () => {
    const request = requestAt('http://localhost:3000/api/auth/logout', {
      origin: 'http://localhost:3000',
      'sec-fetch-site': 'same-origin',
      ...SAME_ORIGIN_AUTH_HEADERS,
    });

    expect(isSameOriginAuthRequest(request)).toBe(true);
  });

  test('accepts the public origin behind a TLS-terminating proxy', () => {
    const request = requestAt('http://0.0.0.0:8080/api/auth/refresh', {
      host: 'sshf-ui.example.run.app',
      'x-forwarded-proto': 'https',
      origin: PUBLIC_ORIGIN,
      'sec-fetch-site': 'same-origin',
      ...SAME_ORIGIN_AUTH_HEADERS,
    });

    expect(isSameOriginAuthRequest(request)).toBe(true);
  });

  test('accepts uppercase X-Forwarded-Proto behind a reverse proxy', () => {
    const request = requestAt('http://0.0.0.0:8080/api/auth/refresh', {
      host: 'sshf-ui.example.run.app',
      'x-forwarded-proto': 'HTTPS',
      origin: PUBLIC_ORIGIN,
      'sec-fetch-site': 'same-origin',
      ...SAME_ORIGIN_AUTH_HEADERS,
    });

    expect(isSameOriginAuthRequest(request)).toBe(true);
  });

  test('accepts matching Host when X-Forwarded-Host is an internal hop', () => {
    const request = requestAt('http://0.0.0.0:8080/api/auth/refresh', {
      host: 'sshf-ui.example.run.app',
      'x-forwarded-host': 'internal-gateway.local',
      'x-forwarded-proto': 'https',
      origin: PUBLIC_ORIGIN,
      'sec-fetch-site': 'same-origin',
      ...SAME_ORIGIN_AUTH_HEADERS,
    });

    expect(isSameOriginAuthRequest(request)).toBe(true);
  });

  test('rejects a public-origin call that omits Sec-Fetch-Site', () => {
    const request = requestAt('http://0.0.0.0:8080/api/auth/refresh', {
      host: 'sshf-ui.example.run.app',
      'x-forwarded-proto': 'https',
      origin: PUBLIC_ORIGIN,
      ...SAME_ORIGIN_AUTH_HEADERS,
    });

    expect(isSameOriginAuthRequest(request)).toBe(false);
  });

  test('rejects a foreign Origin even when the forwarded host matches', () => {
    const request = requestAt('http://0.0.0.0:8080/api/auth/logout', {
      host: 'sshf-ui.example.run.app',
      'x-forwarded-proto': 'https',
      origin: 'https://attacker.example',
      'sec-fetch-site': 'same-origin',
      ...SAME_ORIGIN_AUTH_HEADERS,
    });

    expect(isSameOriginAuthRequest(request)).toBe(false);
  });

  test('rejects a cross-site form post to the public origin', () => {
    const request = requestAt('http://0.0.0.0:8080/api/auth/logout', {
      host: 'sshf-ui.example.run.app',
      'x-forwarded-proto': 'https',
      origin: 'https://attacker.example',
      'sec-fetch-site': 'cross-site',
      'content-type': 'application/x-www-form-urlencoded',
    });

    expect(isSameOriginAuthRequest(request)).toBe(false);
  });

  test('rejects a forwarded protocol that is not http or https', () => {
    const request = requestAt('http://0.0.0.0:8080/api/auth/logout', {
      host: 'sshf-ui.example.run.app',
      'x-forwarded-proto': 'javascript',
      origin: 'javascript://sshf-ui.example.run.app',
      'sec-fetch-site': 'same-origin',
      ...SAME_ORIGIN_AUTH_HEADERS,
    });

    expect(isSameOriginAuthRequest(request)).toBe(false);
  });

  test('rejects a custom header value other than 1', () => {
    const request = requestAt('http://localhost:3000/api/auth/logout', {
      origin: 'http://localhost:3000',
      'sec-fetch-site': 'same-origin',
      [AUTH_REQUEST_HEADER]: 'true',
    });

    expect(isSameOriginAuthRequest(request)).toBe(false);
  });

  test('rejects a missing request', () => {
    expect(isSameOriginAuthRequest(undefined)).toBe(false);
  });
});
