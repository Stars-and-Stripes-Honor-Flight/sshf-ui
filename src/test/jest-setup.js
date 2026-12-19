import { toHaveNoViolations } from 'jest-axe';

import { invalidateStyleRuleCache } from '@/test/css-rule-index';
import { resetEmotionCaches } from '@/test/emotion-cache-test';
import { installFastComputedStyle, invalidateComputedStyleIndex } from '@/test/fast-computed-style';

expect.extend(toHaveNoViolations);

if (typeof window !== 'undefined') {
  installFastComputedStyle(window);
}

// Emotion keeps every rule inserted for the worker's lifetime. Drop them
// after each test so the next render starts from an empty CSSOM.
afterEach(() => {
  if (typeof window !== 'undefined') {
    resetEmotionCaches();
    invalidateStyleRuleCache();
    invalidateComputedStyleIndex();
    localStorage.clear();
  }
});

function mockAssignRef(ref, node) {
  if (typeof ref === 'function') {
    ref(node);
  } else if (ref && typeof ref === 'object') {
    ref.current = node;
  }
}

function mockCreateInstantTransition(displayName) {
  const React = require('react');

  const Transition = React.forwardRef(function InstantTransition(
    {
      in: inProp = false,
      children,
      onEnter,
      onEntering,
      onEntered,
      onExit,
      onExiting,
      onExited,
      onFocus,
    },
    ref
  ) {
    const onEnterRef = React.useRef(onEnter);
    const onEnteringRef = React.useRef(onEntering);
    const onEnteredRef = React.useRef(onEntered);
    const onExitRef = React.useRef(onExit);
    const onExitingRef = React.useRef(onExiting);
    const onExitedRef = React.useRef(onExited);
    onEnterRef.current = onEnter;
    onEnteringRef.current = onEntering;
    onEnteredRef.current = onEntered;
    onExitRef.current = onExit;
    onExitingRef.current = onExiting;
    onExitedRef.current = onExited;

    const phase = React.useRef('closed');
    const toldEnter = React.useRef(false);
    const nodeRef = React.useRef(null);
    const hasOnExited = typeof onExited === 'function';
    const childRef = React.isValidElement(children) ? children.ref : null;

    const setNode = (node) => {
      nodeRef.current = node;
      mockAssignRef(ref, node);
      mockAssignRef(childRef, node);
    };

    React.useLayoutEffect(() => {
      const root = nodeRef.current;
      if (inProp) {
        phase.current = 'open';
        const dialog = root?.getAttribute?.('role') === 'dialog' ? root : root?.querySelector?.('[role="dialog"]');
        if (dialog) {
          dialog.removeAttribute('aria-hidden');
          dialog.style.visibility = '';
        }
        if (!toldEnter.current) {
          toldEnter.current = true;
          onEnterRef.current?.(root, true);
          onEnteringRef.current?.(root, true);
          onEnteredRef.current?.(root, true);
        }
        return undefined;
      }

      if (phase.current !== 'open') {
        return undefined;
      }

      toldEnter.current = false;
      const dialog = root?.getAttribute?.('role') === 'dialog' ? root : root?.querySelector?.('[role="dialog"]');
      if (dialog) {
        dialog.setAttribute('aria-hidden', 'true');
        if (typeof document !== 'undefined') {
          document.querySelectorAll('body > [aria-hidden="true"]').forEach((element) => {
            if (!element.contains(dialog) && element !== dialog) {
              element.removeAttribute('aria-hidden');
            }
          });
        }
      }

      onExitRef.current?.(root);
      onExitingRef.current?.(root);

      if (!hasOnExited) {
        phase.current = 'closed';
        return undefined;
      }

      phase.current = 'closing';
      setTimeout(() => {
        setTimeout(() => {
          if (phase.current !== 'closing') {
            return;
          }
          phase.current = 'closed';
          onExitedRef.current?.(nodeRef.current);
        }, 0);
      }, 0);
      return undefined;
    }, [inProp, hasOnExited]);

    if (!inProp && phase.current !== 'open' && phase.current !== 'closing') {
      return null;
    }

    return React.cloneElement(children, {
      ref: setNode,
      onFocus: (event) => {
        children.props.onFocus?.(event);
        onFocus?.(event);
      },
    });
  });

  Transition.displayName = displayName;
  return { __esModule: true, default: Transition };
}

/**
 * Dialogs, Drawers, and Popovers/Menus use MUI Fade, Slide, and Grow. Real
 * exit timeouts keep closed overlays mounted and cause waitFor polling to
 * spin. These stand-ins apply visibility/aria-hidden cleanup immediately and
 * complete exit callbacks on the next macrotask so waitForElementToBeRemoved
 * still observes the closing state without waiting 200-300ms per overlay.
 */
jest.mock('@mui/material/node/Fade/Fade.js', () => mockCreateInstantTransition('Fade'));
jest.mock('@mui/material/node/Slide/Slide.js', () => mockCreateInstantTransition('Slide'));
jest.mock('@mui/material/node/Grow/Grow.js', () => {
  const mocked = mockCreateInstantTransition('Grow');
  mocked.default.muiSupportAuto = true;
  return mocked;
});

/**
 * MUI TextareaAutosize mounts a hidden shadow <textarea> and calls
 * window.getComputedStyle in layout effects on every render/keystroke. In JSDOM
 * layout dimensions are 0px anyway; render a single <textarea> directly.
 */
jest.mock('@mui/material/node/TextareaAutosize/TextareaAutosize.js', () => {
  const React = require('react');

  const TextareaAutosize = React.forwardRef(function TextareaAutosize(
    { minRows, maxRows, ...other },
    ref
  ) {
    return React.createElement('textarea', {
      ...other,
      rows: other.rows ?? minRows,
      ref,
    });
  });

  return { __esModule: true, default: TextareaAutosize };
});
