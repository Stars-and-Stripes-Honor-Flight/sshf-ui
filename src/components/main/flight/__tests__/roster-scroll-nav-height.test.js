import React from 'react';
import { render } from '@testing-library/react';

import { FlightDetailsGrid } from '../flight-details-grid';
import { mockViewport, readyPair } from '@/app/(main)/flights/details/test-fixtures/roster-screen-fixture';

function rect(top) {
  return {
    x: 0,
    y: top,
    top,
    left: 0,
    right: 0,
    bottom: top,
    width: 0,
    height: 0,
    toJSON() {
      return {};
    },
  };
}

/**
 * The nav height variable is set on body (vertical-layout). The grid's wheel
 * handler must read that same element. A reader that misses it falls back to
 * 56 and treats a header that is already stuck at 61px as still unstuck, which
 * preventDefault's the wheel and traps scrolling inside the grid.
 */
describe('roster wheel handler and --MainNav-height', () => {
  let chrome;
  let originalRect;

  beforeEach(() => {
    mockViewport(1280);
    chrome = document.createElement('div');
    document.body.appendChild(chrome);
    document.documentElement.style.removeProperty('--MainNav-height');
    document.body.style.setProperty('--MainNav-height', '61px');
    originalRect = Element.prototype.getBoundingClientRect;
  });

  afterEach(() => {
    Element.prototype.getBoundingClientRect = originalRect;
    chrome.remove();
    document.body.style.removeProperty('--MainNav-height');
  });

  function renderGrid() {
    render(
      <FlightDetailsGrid
        pairs={[readyPair]}
        onUpdate={jest.fn()}
        nameFilter=""
        statusFilter="all"
        busFilter="all"
        flightId="flight-340"
        flightName="Fall 2026 Flight"
        stickyChromeRef={{ current: chrome }}
        stickyChromeHeight={80}
      />
    );
    return document.querySelector('[data-scroll-container="true"]');
  }

  test('reads the 61px height from body when deciding how far to nudge the page', () => {
    Element.prototype.getBoundingClientRect = function getRect() {
      if (this === chrome) {
        return rect(200);
      }
      return originalRect.call(this);
    };
    const scrollBy = jest.spyOn(window, 'scrollBy').mockImplementation(() => {});
    const scroller = renderGrid();

    scroller.dispatchEvent(new WheelEvent('wheel', { deltaY: 1000, cancelable: true, bubbles: true }));

    expect(scrollBy).toHaveBeenCalledWith(0, 200 - 61);
    scrollBy.mockRestore();
  });

  test('does not trap the wheel once the sticky toolbar has reached the real header', () => {
    Element.prototype.getBoundingClientRect = function getRect() {
      if (this === chrome) {
        return rect(61);
      }
      return originalRect.call(this);
    };
    const scrollBy = jest.spyOn(window, 'scrollBy').mockImplementation(() => {});
    const scroller = renderGrid();
    const event = new WheelEvent('wheel', { deltaY: 80, cancelable: true, bubbles: true });

    scroller.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(scrollBy).not.toHaveBeenCalled();
    scrollBy.mockRestore();
  });
});
