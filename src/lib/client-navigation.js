'use client';

/** @type {((href: string) => void) | null} */
let navigatePush = null;

/**
 * Registers the App Router `push` used for in-app navigation from plain anchors
 * (e.g. roster name links that intentionally avoid `next/link` prefetch observers).
 * @param {(href: string) => void | null} push
 */
export function registerClientNavigate(push) {
  navigatePush = push;
}

function shouldDelegateToBrowser(event) {
  return (
  !event ||
  event.defaultPrevented ||
  event.button !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.altKey ||
  event.shiftKey
  );
}

/**
 * Client navigates when a registrar is present; otherwise the anchor behaves normally.
 * @param {string} href
 * @param {import('react').MouseEvent<HTMLAnchorElement>} [event]
 */
export function clientNavigateTo(href, event) {
  if (shouldDelegateToBrowser(event)) {
    return;
  }
  if (navigatePush) {
    event.preventDefault();
    navigatePush(href);
  }
}