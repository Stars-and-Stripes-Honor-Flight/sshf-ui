'use client';

import * as React from 'react';

import { useMainNavHeightPx } from '@/hooks/use-main-nav-height';

export const APP_HEADER_HEIGHT_VAR = '--AppHeader-height';

/**
 * Publish the measured app header height, including the environment banner
 * and the header's 1px border. MainNav owns the measurement: the header node
 * (`[data-testid="main-nav-header"]`) wraps both the banner and the border.
 */
export function useAppHeaderHeight() {
  const heightPx = useMainNavHeightPx();

  React.useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(APP_HEADER_HEIGHT_VAR, `${heightPx}px`);

    return () => {
      root.style.removeProperty(APP_HEADER_HEIGHT_VAR);
    };
  }, [heightPx]);

  return heightPx;
}
