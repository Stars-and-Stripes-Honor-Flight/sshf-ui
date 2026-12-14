import { act, render, renderHook, screen } from '@testing-library/react';

import '@testing-library/jest-dom';

import { useAppHeaderHeight } from '@/hooks/use-app-header-height';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

function HeaderProbe() {
  const height = useAppHeaderHeight();
  return <span>{height}</span>;
}

describe('useAppHeaderHeight', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('--AppHeader-height');
    document.querySelector('[data-testid="main-nav-header"]')?.remove();
  });

  test('publishes the measured header height, including a taller banner', () => {
    const header = document.createElement('header');
    header.setAttribute('data-testid', 'main-nav-header');
    document.body.appendChild(header);
    header.getBoundingClientRect = () => ({
      height: 73,
      width: 0,
      top: 0,
      left: 0,
      right: 0,
      bottom: 73,
      x: 0,
      y: 0,
      toJSON() {
        return {};
      },
    });

    render(<HeaderProbe />);

    expect(screen.getByText('73')).toBeInTheDocument();
    expect(document.documentElement.style.getPropertyValue('--AppHeader-height')).toBe('73px');
  });
});

describe('useDebouncedValue', () => {
  test('waits 250ms before publishing the next value', () => {
    jest.useFakeTimers();
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value), {
      initialProps: { value: 'A' },
    });

    expect(result.current).toBe('A');
    rerender({ value: 'Ada' });
    expect(result.current).toBe('A');

    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(result.current).toBe('Ada');
    jest.useRealTimers();
  });
});
