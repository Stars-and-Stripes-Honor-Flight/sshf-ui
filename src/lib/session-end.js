'use client';

export const SESSION_END_EVENT = 'auth:sessionEnd';

/** Fired whenever local credentials are cleared (sign-out, 401, failed refresh). */
export function notifySessionEnd() {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(SESSION_END_EVENT));
}

export function subscribeSessionEnd(listener) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(SESSION_END_EVENT, listener);
  window.addEventListener('auth:tokenRefreshFailed', listener);
  return () => {
    window.removeEventListener(SESSION_END_EVENT, listener);
    window.removeEventListener('auth:tokenRefreshFailed', listener);
  };
}