// Sent by the app's own auth calls. A plain HTML form cannot set custom headers,
// and a cross-origin fetch that sets one must pass a CORS preflight these routes
// never grant.
export const AUTH_REQUEST_HEADER = 'x-sshf-auth-request';
export const AUTH_REQUEST_HEADER_VALUE = '1';

export const SAME_ORIGIN_AUTH_HEADERS = Object.freeze({
  [AUTH_REQUEST_HEADER]: AUTH_REQUEST_HEADER_VALUE,
});

function firstHeaderValue(headers, name) {
  const value = headers.get(name);
  if (!value) {
    return '';
  }
  return value.split(',')[0].trim();
}

function originOf(value) {
  try {
    return new URL(value).origin;
  } catch {
    return '';
  }
}

// Behind Cloud Run, request.url carries the server's bind address, so the public
// origin is rebuilt from the Host / X-Forwarded-* headers. A victim's browser
// cannot set those headers on a cross-site request.
function expectedOrigins(request) {
  const origins = new Set();
  const urlOrigin = originOf(request.url);
  if (urlOrigin) {
    origins.add(urlOrigin);
  }

  const proto = (
    firstHeaderValue(request.headers, 'x-forwarded-proto')
    || (urlOrigin ? new URL(urlOrigin).protocol.slice(0, -1) : '')
  ).toLowerCase();

  if (proto === 'http' || proto === 'https') {
    for (const host of [
      firstHeaderValue(request.headers, 'x-forwarded-host'),
      firstHeaderValue(request.headers, 'host'),
    ]) {
      if (!host) {
        continue;
      }
      const forwardedOrigin = originOf(`${proto}://${host}`);
      if (forwardedOrigin) {
        origins.add(forwardedOrigin);
      }
    }
  }

  return origins;
}

export function isSameOriginAuthRequest(request) {
  const headers = request?.headers;
  if (!headers || typeof headers.get !== 'function') {
    return false;
  }

  if (headers.get(AUTH_REQUEST_HEADER) !== AUTH_REQUEST_HEADER_VALUE) {
    return false;
  }

  if (headers.get('sec-fetch-site') !== 'same-origin') {
    return false;
  }

  const origin = headers.get('origin');
  if (!origin || origin === 'null') {
    return false;
  }

  return expectedOrigins(request).has(origin);
}
