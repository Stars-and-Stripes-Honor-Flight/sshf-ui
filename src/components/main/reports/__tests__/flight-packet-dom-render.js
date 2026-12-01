import { cleanup, render } from '@testing-library/react';

/**
 * Testing Library leaves prior PDF mock trees in the DOM when render() is called
 * twice in one example; cleanup() keeps the tree consistent for layout assertions.
 */
export function renderFlightPacketDocument(element) {
  cleanup();
  return render(element);
}
