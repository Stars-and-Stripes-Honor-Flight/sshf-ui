'use client';

import * as React from 'react';

export const STICKY_HEADER_SHOW_THRESHOLD_PX = 120;
export const STICKY_HEADER_HIDE_THRESHOLD_PX = 80;

export function useStickyHeaderVisibility() {
  const [isVisible, setIsVisible] = React.useState(false);
  const isVisibleRef = React.useRef(false);

  React.useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || window.pageYOffset;
      const nextVisible = isVisibleRef.current
        ? scrollY >= STICKY_HEADER_HIDE_THRESHOLD_PX
        : scrollY > STICKY_HEADER_SHOW_THRESHOLD_PX;

      if (nextVisible !== isVisibleRef.current) {
        isVisibleRef.current = nextVisible;
        setIsVisible(nextVisible);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return isVisible;
}
