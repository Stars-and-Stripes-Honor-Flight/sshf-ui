'use client';

import * as React from 'react';

const MAIN_NAV_HEADER_SELECTOR = '[data-testid="main-nav-header"]';

/** Fallback when the header node is missing (e.g. isolated grid tests). */
export function readMainNavHeightPx() {
  if (typeof document !== 'undefined') {
    const header = document.querySelector(MAIN_NAV_HEADER_SELECTOR);
    if (header) {
      const measured = Math.round(header.getBoundingClientRect().height);
      if (measured > 0) {
        return measured;
      }
    }

    const raw = getComputedStyle(document.body).getPropertyValue('--MainNav-height').trim();
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return 56;
}

/** Live height of the sticky app bar (banner + padded bar), for roster/toolbar offset math. */
export function useMainNavHeightPx() {
  const [heightPx, setHeightPx] = React.useState(56);

  React.useLayoutEffect(() => {
    const header = document.querySelector(MAIN_NAV_HEADER_SELECTOR);

    const update = () => {
      setHeightPx(readMainNavHeightPx());
    };

    update();

    if (!header || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(update);
    observer.observe(header);
    window.addEventListener('resize', update);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  return heightPx;
}