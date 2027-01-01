import { WINGMAN_BANNED_COPY } from '@/test/wingman-fixtures';

export function expectNoBannedWingmanCopy(container) {
  const clone = container.cloneNode(true);
  clone.querySelectorAll('[data-testid="wingman-announcer"]').forEach((node) => node.remove());
  expect(clone.textContent).not.toMatch(WINGMAN_BANNED_COPY);
}

export function expectGreetingIsNotLive(greeting, conversation) {
  let current = greeting;
  while (current) {
    const role = current.getAttribute('role');
    expect(role).not.toBe('status');
    expect(role).not.toBe('alert');
    expect(role).not.toBe('note');
    const live = current.getAttribute('aria-live');
    expect(live === null || live === 'off').toBe(true);
    if (current === conversation) {
      break;
    }
    current = current.parentElement;
  }
}

export function follows(before, after) {
  return Boolean(before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING);
}
