import { render } from '@testing-library/react';
import Button from '@mui/material/Button';

function emotionRuleCount() {
  let count = 0;
  for (const node of document.querySelectorAll('style[data-emotion]')) {
    try {
      count += node.sheet?.cssRules?.length || 0;
    } catch {
      // Ignore sheets the browser will not expose.
    }
  }
  return count;
}

test('a rendered MUI control inserts emotion rules', () => {
  render(<Button>One</Button>);
  expect(emotionRuleCount()).toBeGreaterThan(0);
});

test('the next test does not inherit emotion rules from the previous one', () => {
  expect(emotionRuleCount()).toBe(0);
  render(<Button>Two</Button>);
  expect(emotionRuleCount()).toBeGreaterThan(0);
});
