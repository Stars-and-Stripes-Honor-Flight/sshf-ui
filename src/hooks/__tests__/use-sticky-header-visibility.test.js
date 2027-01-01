import { renderHook, act } from '@testing-library/react';

import {
  STICKY_HEADER_HIDE_THRESHOLD_PX,
  STICKY_HEADER_SHOW_THRESHOLD_PX,
  useStickyHeaderVisibility,
} from '@/hooks/use-sticky-header-visibility';

describe('useStickyHeaderVisibility', () => {
  afterEach(() => {
    Object.defineProperty(window, 'scrollY', {
      value: 0,
      writable: true,
      configurable: true,
    });
  });

  test('shows above 120px, stays visible at 90px on the way up, and hides below 80px', () => {
    expect(STICKY_HEADER_SHOW_THRESHOLD_PX).toBe(120);
    expect(STICKY_HEADER_HIDE_THRESHOLD_PX).toBe(80);
    const { result } = renderHook(() => useStickyHeaderVisibility());

    const setScrollY = (scrollY) => {
      Object.defineProperty(window, 'scrollY', { value: scrollY, configurable: true });
      act(() => {
        window.dispatchEvent(new Event('scroll'));
      });
    };

    setScrollY(121);
    expect(result.current).toBe(true);
    setScrollY(90);
    expect(result.current).toBe(true);
    setScrollY(79);
    expect(result.current).toBe(false);
  });
});