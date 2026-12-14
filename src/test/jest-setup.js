import { toHaveNoViolations } from 'jest-axe';

import { invalidateStyleRuleCache } from '@/test/css-rule-index';
import { resetEmotionCaches } from '@/test/emotion-cache-test';

expect.extend(toHaveNoViolations);

// Emotion keeps every rule inserted for the worker's lifetime. Drop them
// after each test so the next render starts from an empty CSSOM.
afterEach(() => {
  resetEmotionCaches();
  invalidateStyleRuleCache();
});

/**
 * Dialogs use MUI Fade. The exit timeout keeps a closed dialog in the
 * document, which is why production dialogs used to set
 * `TransitionProps={{ timeout: 0 }}`. Modal learns that the transition
 * finished only from onEntered/onExited, and it attaches those handlers
 * after the first render. This stand-in hides the closing dialog and the
 * modal's aria-hidden siblings immediately, then notifies Modal after the
 * closing click returns so the node is still mounted for
 * waitForElementToBeRemoved. Theme styles are unchanged.
 */
jest.mock('@mui/material/node/Fade/Fade.js', () => {
  const React = require('react');

  const Fade = React.forwardRef(function Fade({ in: inProp = false, children, onEnter, onEntered, onExited, onFocus }, ref) {
    const onEnterRef = React.useRef(onEnter);
    const onEnteredRef = React.useRef(onEntered);
    const onExitedRef = React.useRef(onExited);
    onEnterRef.current = onEnter;
    onEnteredRef.current = onEntered;
    onExitedRef.current = onExited;
    const phase = React.useRef('closed');
    const toldEnter = React.useRef(false);
    const nodeRef = React.useRef(null);
    const hasOnEnter = typeof onEnter === 'function';
    const hasOnExited = typeof onExited === 'function';
    const setNode = (node) => {
      nodeRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };

    React.useLayoutEffect(() => {
      if (inProp) {
        phase.current = 'open';
        const root = nodeRef.current;
        const dialog = root?.getAttribute?.('role') === 'dialog' ? root : root?.querySelector?.('[role="dialog"]');
        if (dialog) {
          dialog.removeAttribute('aria-hidden');
          dialog.style.visibility = '';
        }
        if (!toldEnter.current && hasOnEnter) {
          toldEnter.current = true;
          onEnterRef.current?.();
          onEnteredRef.current?.();
        }
        return undefined;
      }
      if (phase.current !== 'open') {
        return undefined;
      }
      const root = nodeRef.current;
      const dialog = root?.getAttribute?.('role') === 'dialog' ? root : root?.querySelector?.('[role="dialog"]');
      if (dialog) {
        dialog.setAttribute('aria-hidden', 'true');
        document.querySelectorAll('body > [aria-hidden="true"]').forEach((element) => {
          if (!element.contains(dialog) && element !== dialog) {
            element.removeAttribute('aria-hidden');
          }
        });
      }
      if (!hasOnExited) {
        return undefined;
      }
      phase.current = 'closing';
      setTimeout(() => {
        setTimeout(() => {
          if (phase.current !== 'closing') {
            return;
          }
          phase.current = 'closed';
          onExitedRef.current?.();
        }, 0);
      }, 0);
      return undefined;
    }, [inProp, hasOnEnter, hasOnExited]);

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

  return { __esModule: true, default: Fade };
});
