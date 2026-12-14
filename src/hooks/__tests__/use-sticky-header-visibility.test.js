import { renderHook, act } from '@testing-library/react';

import {
  STICKY_HEADER_SCROLL_THRESHOLD_PX,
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

  test('uses the shared 100px threshold', () => {
    expect(STICKY_HEADER_SCROLL_THRESHOLD_PX).toBe(100);

    const { result } = renderHook(() => useStickyHeaderVisibility());

    Object.defineProperty(window, 'scrollY', { value: 50, configurable: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(result.current).toBe(false);

    Object.defineProperty(window, 'scrollY', { value: 150, configurable: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(result.current).toBe(true);
  });
});