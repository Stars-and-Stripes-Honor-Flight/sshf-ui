/* eslint-disable testing-library/no-node-access -- low-level DOM/style-sheet tests need direct element & style node access */
import React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import {
  getOriginalComputedStyle,
  installFastComputedStyle,
  invalidateComputedStyleIndex,
} from '@/test/fast-computed-style';
import { renderWithTheme } from '@/test/theme-render';

const appendedNodes = [];

function addNode(node, parent = document.body) {
  parent.appendChild(node);
  appendedNodes.push(node);
  return node;
}

function addStyle(cssText) {
  const style = document.createElement('style');
  style.textContent = cssText;
  return addNode(style, document.head);
}

afterEach(() => {
  while (appendedNodes.length > 0) {
    appendedNodes.pop().remove();
  }
  invalidateComputedStyleIndex();
});

describe('fast window.getComputedStyle', () => {
  test('is installed on window by jest-setup and installFastComputedStyle is idempotent', () => {
    const original = getOriginalComputedStyle(window);
    expect(typeof original).toBe('function');
    expect(window.getComputedStyle).not.toBe(original);

    const installed = window.getComputedStyle;
    installFastComputedStyle(window);
    expect(window.getComputedStyle).toBe(installed);
    expect(getOriginalComputedStyle(window)).toBe(original);
  });

  test('matches native getComputedStyle on MUI and Emotion sx styles', () => {
    renderWithTheme(
      <>
        <Button sx={{ position: 'sticky', pl: 2, '--Button-minHeight': '44px' }}>Save</Button>
        <Box data-testid="box" sx={{ display: 'flex', visibility: 'visible', pl: 3 }}>
          Box content
        </Box>
      </>
    );

    const original = getOriginalComputedStyle(window);
    const button = screen.getByRole('button', { name: 'Save' });
    const box = screen.getByTestId('box');

    const fastBtn = window.getComputedStyle(button);
    const nativeBtn = original.call(window, button);
    expect(fastBtn.position).toBe(nativeBtn.position);
    expect(fastBtn.paddingLeft).toBe(nativeBtn.paddingLeft);
    expect(fastBtn.display).toBe(nativeBtn.display);
    expect(fastBtn.visibility).toBe(nativeBtn.visibility);
    expect(fastBtn.getPropertyValue('--Button-minHeight')).toBe(
      nativeBtn.getPropertyValue('--Button-minHeight')
    );

    const fastBox = window.getComputedStyle(box);
    const nativeBox = original.call(window, box);
    expect(fastBox.display).toBe(nativeBox.display);
    expect(fastBox.visibility).toBe(nativeBox.visibility);
    expect(fastBox.paddingLeft).toBe(nativeBox.paddingLeft);
  });

  test('matches native getComputedStyle across selectors, @media, inline style, !important, and unset', () => {
    addStyle(`
      .alpha { padding-left: 8px; padding-right: 10px; color: rgb(1, 2, 3); }
      .alpha.beta { padding-left: 12px; }
      .parent .child { margin-top: 6px; }
      .attr-box[data-open="true"] { display: flex; }
      .btn-target:disabled { opacity: 0.4; }
      @media screen {
        .screen-only { padding-top: 14px; }
      }
      @media print {
        .screen-only { padding-top: 99px; }
      }
      @media (min-width: 900px) {
        .wide-only { padding-bottom: 24px; }
      }
      .important-box { padding-left: 20px !important; }
      .unset-box { padding-right: unset; }
    `);

    const parent = addNode(document.createElement('div'));
    parent.className = 'parent';

    const child = document.createElement('div');
    child.className = 'alpha beta child attr-box screen-only wide-only unset-box';
    child.dataset.open = 'true';
    child.style.paddingLeft = '4px';
    parent.appendChild(child);

    const importantEl = addNode(document.createElement('div'));
    importantEl.className = 'important-box';
    importantEl.style.paddingLeft = '2px';

    const button = addNode(document.createElement('button'));
    button.className = 'btn-target';
    button.disabled = true;

    const original = getOriginalComputedStyle(window);

    const fastChild = window.getComputedStyle(child);
    const nativeChild = original.call(window, child);
    expect(fastChild.paddingLeft).toBe(nativeChild.paddingLeft);
    expect(fastChild.paddingLeft).toBe('4px');
    expect(fastChild.paddingRight).toBe(nativeChild.paddingRight);
    expect(fastChild.marginTop).toBe(nativeChild.marginTop);
    expect(fastChild.display).toBe(nativeChild.display);
    expect(fastChild.paddingTop).toBe(nativeChild.paddingTop);
    expect(fastChild.paddingBottom).toBe(nativeChild.paddingBottom);
    expect(fastChild.color).toBe(nativeChild.color);

    const fastImportant = window.getComputedStyle(importantEl);
    const nativeImportant = original.call(window, importantEl);
    expect(fastImportant.paddingLeft).toBe(nativeImportant.paddingLeft);
    expect(fastImportant.getPropertyPriority('padding-left')).toBe(
      nativeImportant.getPropertyPriority('padding-left')
    );

    const fastBtn = window.getComputedStyle(button);
    const nativeBtn = original.call(window, button);
    expect(fastBtn.opacity).toBe(nativeBtn.opacity);
  });

  test('matches native visibility and inheritance for display: none, [hidden], and visibility: hidden', () => {
    addStyle(`
      .is-hidden { display: none; }
      .invisible-parent { visibility: hidden; color: rgb(10, 20, 30); }
    `);

    const classHidden = addNode(document.createElement('button'));
    classHidden.className = 'is-hidden';
    classHidden.textContent = 'Class hidden';

    const inlineHidden = addNode(document.createElement('button'));
    inlineHidden.style.display = 'none';
    inlineHidden.textContent = 'Inline hidden';

    const attrHidden = addNode(document.createElement('button'));
    attrHidden.hidden = true;
    attrHidden.textContent = 'Attr hidden';

    const visParent = addNode(document.createElement('div'));
    visParent.className = 'invisible-parent';
    const visChild = document.createElement('button');
    visChild.textContent = 'Invisible child';
    visParent.appendChild(visChild);

    const original = getOriginalComputedStyle(window);
    for (const el of [classHidden, inlineHidden, attrHidden, visChild]) {
      const fast = window.getComputedStyle(el);
      const native = original.call(window, el);
      expect(fast.display).toBe(native.display);
      expect(fast.visibility).toBe(native.visibility);
      expect(fast.color).toBe(native.color);
      expect(el).not.toBeVisible();
    }

    const visibleBtn = addNode(document.createElement('button'));
    visibleBtn.textContent = 'Visible';
    expect(visibleBtn).toBeVisible();
  });

  test('reflects dynamic class toggles and newly appended stylesheets', () => {
    const el = addNode(document.createElement('div'));
    expect(window.getComputedStyle(el).paddingLeft).toBe('');

    addStyle('.late-rule { padding-left: 18px; }');
    el.className = 'late-rule';
    expect(window.getComputedStyle(el).paddingLeft).toBe('18px');

    el.className = '';
    expect(window.getComputedStyle(el).paddingLeft).toBe('');

    invalidateComputedStyleIndex();
    el.className = 'late-rule';
    expect(window.getComputedStyle(el).paddingLeft).toBe('18px');
  });

  test('resolves matching class accurately alongside many unrelated rules', () => {
    const noiseRules = Array.from(
      { length: 300 },
      (_, index) => `.css-noise-${index} { margin-left: ${index}px; }`
    ).join('\n');
    addStyle(`${noiseRules}\n.target-rule { padding-left: 16px; }`);

    const target = addNode(document.createElement('div'));
    target.className = 'target-rule';

    const original = getOriginalComputedStyle(window);
    expect(window.getComputedStyle(target).paddingLeft).toBe('16px');
    expect(window.getComputedStyle(target).paddingLeft).toBe(
      original.call(window, target).paddingLeft
    );
  });

  test('delegates pseudo-element queries without differing from native behavior', () => {
    const el = addNode(document.createElement('div'));
    const original = getOriginalComputedStyle(window);

    let nativeThrew = false;
    try {
      original.call(window, el, '::before');
    } catch {
      nativeThrew = true;
    }

    let fastThrew = false;
    try {
      window.getComputedStyle(el, '::before');
    } catch {
      fastThrew = true;
    }

    expect(fastThrew).toBe(nativeThrew);
  });
});
