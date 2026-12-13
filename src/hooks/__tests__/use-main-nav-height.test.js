import { readMainNavHeightPx } from '@/hooks/use-main-nav-height';

describe('readMainNavHeightPx', () => {
  afterEach(() => {
    document.body.style.removeProperty('--MainNav-height');
    document.querySelector('[data-testid="main-nav-header"]')?.remove();
  });

  test('measures the main nav header when present', () => {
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

    expect(readMainNavHeightPx()).toBe(73);
  });

  test('falls back to --MainNav-height on body when the header is missing', () => {
    document.body.style.setProperty('--MainNav-height', '61px');
    expect(readMainNavHeightPx()).toBe(61);
  });
});