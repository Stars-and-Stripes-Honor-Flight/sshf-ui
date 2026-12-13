/* eslint-disable testing-library/no-manual-cleanup -- helper resets DOM between back-to-back renders in one example */
import { cleanup, render } from '@testing-library/react';

/**
 * Flight packet layout tests call render() twice in one example; cleanup keeps the
 * DOM tree consistent for row/cell assertions.
 */
export function renderFlightPacketDocument(element) {
  cleanup();
  return render(element);
}