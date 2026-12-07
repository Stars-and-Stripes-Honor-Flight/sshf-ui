/**
 * @jest-environment node
 *
 * Cross-site requests must not clear or replace the staff refresh cookie.
 * These tests fail while logout, refresh, and token exchange write that cookie
 * without checking the caller. They pass once those routes reject any request
 * that is not a same-origin browser call carrying the custom header below,
 * and only then clear or set the cookie.
 *
 * A plain HTML form can set Origin (the browser does) and a form body. It
 * cannot set `x-sshf-auth-request`. `Sec-Fetch-Site` is set by the browser.
 * Reject unless all of the following hold:
 * - `Origin` is present and equal to the request URL's origin
 * - `Sec-Fetch-Site` is exactly `same-origin`
 * - `x-sshf-auth-request` is exactly `1`
 * Rejection is status 403 and must not call the Google token endpoint and
 * must not emit a Set-Cookie for `sshf_refresh_token`.
 */

import { NextRequest } from 'next/server';

import { POST as logout } from '../logout/route';
import { POST as refresh } from '../refresh/route';
import { POST as exchange } from '../token/route';

const APP_ORIGIN = 'http://localhost:3000';
const REFRESH_COOKIE = 'sshf_refresh_token';
const AUTH_HEADER = 'x-sshf-auth-request';
const PLACEHOLDER_CODE = 'placeholder-authorization-code';
const PLACEHOLDER_REFRESH = 'placeholder-refresh-token';
const PLACEHOLDER_EXISTING = 'placeholder-existing-refresh';

// text/plain form encoding inserts "=" between the field name and value and
// ends the entry with CRLF. This body is valid JSON and request.json() accepts
// it, so a cross-site form can submit an authorization code.
const TEXT_PLAIN_CODE_BODY = `{"code":"${PLACEHOLDER_CODE}","pad":"="}\r\n`;

function cookieHeader(response) {
  const parts = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
  if (parts.length > 0) {
    return parts.join('\n');
  }
  return response.headers.get('set-cookie') || '';
}

function refreshCookieWritten(response) {
  return cookieHeader(response)
    .split('\n')
    .some((line) => line.toLowerCase().includes(REFRESH_COOKIE));
}

function requestFor(path, { headers = {}, body, cookie } = {}) {
  const requestHeaders = { ...headers };
  if (cookie) {
    requestHeaders.cookie = cookie;
  }
  return new NextRequest(`${APP_ORIGIN}${path}`, {
    method: 'POST',
    headers: requestHeaders,
    body,
  });
}

function allowedHeaders(extra = {}) {
  return {
    origin: APP_ORIGIN,
    'sec-fetch-site': 'same-origin',
    [AUTH_HEADER]: '1',
    ...extra,
  };
}

const rejectedRequests = [
  [
    'cross-site form POST',
    {
      origin: 'https://attacker.example',
      'sec-fetch-site': 'cross-site',
      'sec-fetch-mode': 'navigate',
      'sec-fetch-dest': 'document',
      'content-type': 'application/x-www-form-urlencoded',
    },
  ],
  [
    'same-site cross-origin form POST',
    {
      origin: 'https://staff.attacker.example',
      'sec-fetch-site': 'same-site',
      'sec-fetch-mode': 'navigate',
      'content-type': 'application/x-www-form-urlencoded',
    },
  ],
  [
    'opaque origin',
    {
      origin: 'null',
      'sec-fetch-site': 'cross-site',
      'sec-fetch-mode': 'navigate',
    },
  ],
  [
    'same-origin form without the custom header',
    {
      origin: APP_ORIGIN,
      'sec-fetch-site': 'same-origin',
      'sec-fetch-mode': 'navigate',
      'sec-fetch-dest': 'document',
      'content-type': 'application/x-www-form-urlencoded',
    },
  ],
  [
    'cross-site fetch that supplies the custom header',
    {
      origin: 'https://attacker.example',
      'sec-fetch-site': 'cross-site',
      'sec-fetch-mode': 'cors',
      [AUTH_HEADER]: '1',
      'content-type': 'application/json',
    },
  ],
  [
    'matching origin with a wrong Sec-Fetch-Site',
    {
      origin: APP_ORIGIN,
      'sec-fetch-site': 'cross-site',
      [AUTH_HEADER]: '1',
    },
  ],
  [
    'same-origin fetch with a foreign Origin',
    {
      origin: 'https://attacker.example',
      'sec-fetch-site': 'same-origin',
      [AUTH_HEADER]: '1',
    },
  ],
  [
    'custom header and Sec-Fetch-Site without Origin',
    {
      'sec-fetch-site': 'same-origin',
      [AUTH_HEADER]: '1',
    },
  ],
  [
    'custom header and Origin without Sec-Fetch-Site',
    {
      origin: APP_ORIGIN,
      [AUTH_HEADER]: '1',
    },
  ],
  [
    'Sec-Fetch-Site none',
    {
      origin: APP_ORIGIN,
      'sec-fetch-site': 'none',
      [AUTH_HEADER]: '1',
    },
  ],
  [
    'custom header with an empty value',
    {
      origin: APP_ORIGIN,
      'sec-fetch-site': 'same-origin',
      [AUTH_HEADER]: '',
    },
  ],
];

describe('cross-site refresh cookie writes', () => {
  const originalFetch = global.fetch;
  const originalClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const originalSecret = process.env.GOOGLE_CLIENT_SECRET;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'placeholder-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'placeholder-oauth-client';
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalClientId === undefined) {
      delete process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    } else {
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = originalClientId;
    }
    if (originalSecret === undefined) {
      delete process.env.GOOGLE_CLIENT_SECRET;
    } else {
      process.env.GOOGLE_CLIENT_SECRET = originalSecret;
    }
  });

  function expectUntouched(response) {
    expect({
      status: response.status,
      refreshCookie: cookieHeader(response),
      googleCalled: global.fetch.mock.calls.length,
    }).toEqual({
      status: 403,
      refreshCookie: '',
      googleCalled: 0,
    });
  }

  describe('logout', () => {
    test.each(rejectedRequests)('%s does not clear the refresh cookie', async (_label, headers) => {
      const response = await logout(
        requestFor('/api/auth/logout', {
          headers,
          body: 'x=1',
        })
      );
      expectUntouched(response);
    });

    test('a same-origin call with the custom header still clears the refresh cookie', async () => {
      const response = await logout(
        requestFor('/api/auth/logout', {
          headers: allowedHeaders(),
          cookie: `${REFRESH_COOKIE}=${PLACEHOLDER_EXISTING}`,
        })
      );
      const setCookie = cookieHeader(response).toLowerCase();

      expect(response.status).toBe(200);
      expect(setCookie).toContain(REFRESH_COOKIE);
      expect(setCookie).toMatch(/max-age=0|expires=thu, 01 jan 1970/);
      expect(global.fetch).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    test.each(rejectedRequests)(
      '%s does not clear the refresh cookie when the browser did not send one',
      async (_label, headers) => {
        const response = await refresh(
          requestFor('/api/auth/refresh', {
            headers,
            body: 'x=1',
          })
        );
        expectUntouched(response);
      }
    );

    test('a cross-site POST that presents a refresh cookie does not exchange or replace it', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: 'placeholder-access-token',
          refresh_token: PLACEHOLDER_REFRESH,
          expires_in: 3600,
          token_type: 'Bearer',
        }),
      });

      const response = await refresh(
        requestFor('/api/auth/refresh', {
          headers: {
            origin: 'https://attacker.example',
            'sec-fetch-site': 'cross-site',
            'sec-fetch-mode': 'navigate',
            'content-type': 'application/x-www-form-urlencoded',
          },
          cookie: `${REFRESH_COOKIE}=${PLACEHOLDER_EXISTING}`,
          body: 'x=1',
        })
      );

      expectUntouched(response);
      expect(refreshCookieWritten(response)).toBe(false);
    });

    test('a cross-site POST does not clear the cookie when token refresh would fail', async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: 'invalid_grant' }),
      });

      const response = await refresh(
        requestFor('/api/auth/refresh', {
          headers: {
            origin: 'https://attacker.example',
            'sec-fetch-site': 'cross-site',
            'content-type': 'application/json',
            [AUTH_HEADER]: '1',
          },
          cookie: `${REFRESH_COOKIE}=${PLACEHOLDER_EXISTING}`,
          body: '{}',
        })
      );

      expectUntouched(response);
    });

    test('a cross-site POST does not clear the cookie when the token endpoint throws', async () => {
      global.fetch.mockRejectedValue(new Error('network down'));

      const response = await refresh(
        requestFor('/api/auth/refresh', {
          headers: {
            origin: 'https://attacker.example',
            'sec-fetch-site': 'cross-site',
          },
          cookie: `${REFRESH_COOKIE}=${PLACEHOLDER_EXISTING}`,
        })
      );

      expectUntouched(response);
    });

    test('a same-origin call with the custom header still refreshes from the cookie', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: 'placeholder-access-token',
          refresh_token: PLACEHOLDER_REFRESH,
          expires_in: 3600,
          token_type: 'Bearer',
        }),
      });

      const response = await refresh(
        requestFor('/api/auth/refresh', {
          headers: allowedHeaders({ 'content-type': 'application/json' }),
          cookie: `${REFRESH_COOKIE}=${PLACEHOLDER_EXISTING}`,
          body: '{}',
        })
      );
      const body = await response.json();
      const setCookie = cookieHeader(response);

      expect(response.status).toBe(200);
      expect(body.accessToken).toBe('placeholder-access-token');
      expect(setCookie).toContain(`${REFRESH_COOKIE}=${PLACEHOLDER_REFRESH}`);
      expect(JSON.stringify(body)).not.toContain(PLACEHOLDER_REFRESH);
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('token exchange', () => {
    test.each(rejectedRequests)('%s does not replace the refresh cookie', async (_label, headers) => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: 'placeholder-access-token',
          refresh_token: PLACEHOLDER_REFRESH,
          expires_in: 3600,
          token_type: 'Bearer',
        }),
      });

      const response = await exchange(
        requestFor('/api/auth/token', {
          headers: {
            ...headers,
            'content-type': headers['content-type'] || 'text/plain',
          },
          body: TEXT_PLAIN_CODE_BODY,
        })
      );

      expectUntouched(response);
      expect(refreshCookieWritten(response)).toBe(false);
    });

    test('a same-origin call with the custom header still stores the refresh cookie', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          access_token: 'placeholder-access-token',
          refresh_token: PLACEHOLDER_REFRESH,
          expires_in: 3600,
          token_type: 'Bearer',
        }),
      });

      const response = await exchange(
        requestFor('/api/auth/token', {
          headers: allowedHeaders({ 'content-type': 'application/json' }),
          body: JSON.stringify({ code: PLACEHOLDER_CODE }),
        })
      );
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.accessToken).toBe('placeholder-access-token');
      expect(body.hasRefreshSession).toBe(true);
      expect(body.refreshToken).toBeUndefined();
      expect(cookieHeader(response)).toContain(`${REFRESH_COOKIE}=${PLACEHOLDER_REFRESH}`);
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });
  });
});
