import {
  WINGMAN_BANNED_COPY,
  WINGMAN_CHIP_SECTION,
  WINGMAN_CLEAR_CONVERSATION,
  WINGMAN_DISCLAIMER,
  WINGMAN_EMPTY_VISIBLE,
  WINGMAN_EXAMPLES,
  WINGMAN_INTRO_BODY,
  WINGMAN_INTRO_DISMISS,
  WINGMAN_INTRO_TITLE,
  WINGMAN_PLACEHOLDER,
  WINGMAN_WELCOME,
} from '@/test/wingman-fixtures';

const STATIC_COPY = [
  WINGMAN_DISCLAIMER,
  WINGMAN_WELCOME,
  WINGMAN_INTRO_TITLE,
  WINGMAN_INTRO_BODY,
  WINGMAN_INTRO_DISMISS,
  WINGMAN_PLACEHOLDER,
  WINGMAN_CLEAR_CONVERSATION,
  WINGMAN_CHIP_SECTION,
  WINGMAN_EMPTY_VISIBLE,
  'Close',
  'Close Wingman',
  'Send',
  'Edit question',
  'Ask Wingman a question',
  ...WINGMAN_EXAMPLES,
];

function pushCopy(parts, value) {
  if (typeof value === 'string' && value.trim()) {
    parts.push(value.trim());
  }
}

export function expectNoBannedWingmanCopy(container) {
  for (const text of STATIC_COPY) {
    expect(text).not.toMatch(WINGMAN_BANNED_COPY);
  }

  const parts = [];
  const clone = container.cloneNode(true);
  clone.querySelectorAll('[data-testid="wingman-announcer"]').forEach((node) => node.remove());
  clone.querySelectorAll('li').forEach((item) => {
    if (item.getAttribute('data-testid') !== 'wingman-greeting') {
      item.remove();
    }
  });
  pushCopy(parts, clone.textContent);

  container.querySelectorAll('button, [aria-label], [placeholder], [title]').forEach((node) => {
    pushCopy(parts, node.getAttribute('aria-label'));
    pushCopy(parts, node.getAttribute('placeholder'));
    pushCopy(parts, node.getAttribute('title'));
    if (node.tagName === 'BUTTON') {
      pushCopy(parts, node.textContent);
    }
  });

  expect(parts.join('\n')).not.toMatch(WINGMAN_BANNED_COPY);
}

export function expectGreetingIsNotLive(greeting, conversation) {
  expect(
    greeting.querySelector('[role="status"], [role="alert"], [role="note"], [aria-live]:not([aria-live="off"])')
  ).toBeNull();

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

export function observeAnnouncerMutations() {
  const mutations = [];
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      const target = record.target;
      const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
      if (element?.closest?.('[data-testid="wingman-announcer"]')) {
        mutations.push(record);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  return {
    mutations,
    disconnect() {
      observer.disconnect();
    },
  };
}
