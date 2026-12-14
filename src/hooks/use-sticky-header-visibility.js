'use client';

import * as React from 'react';

/** Matches veteran/guardian edit form sticky header reveal threshold. */
export const STICKY_HEADER_SCROLL_THRESHOLD_PX = 100;

export function useStickyHeaderVisibility(thresholdPx = STICKY_HEADER_SCROLL_THRESHOLD_PX) {
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || window.pageYOffset;
      setIsVisible(scrollY > thresholdPx);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [thresholdPx]);

  return isVisible;
}