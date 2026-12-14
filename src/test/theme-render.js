import React from 'react';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';

import { createTheme } from '@/styles/theme/create-theme';

const theme = createTheme({ primaryColor: 'honorFlightBlue', direction: 'ltr' });

export function renderWithTheme(ui) {
  return render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
}

export function rerenderWithTheme(view, ui) {
  view.rerender(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
}

/**
 * Emotion rules that target the element. `media` is the @media condition
 * (`min-width: 0px`, `min-width: 900px`, …) or null for an unwrapped rule.
 * JSDOM getComputedStyle ignores @media, so responsive sx has to be read here.
 */
export function emotionCss(element) {
  const classes = [...element.classList];
  const rules = [];

  const visit = (rule, media) => {
    if (rule.cssRules) {
      const condition = rule.conditionText || rule.media?.mediaText || media;
      [...rule.cssRules].forEach((child) => visit(child, condition));
      return;
    }
    const text = rule.cssText || '';
    if (classes.some((cls) => text.includes(`.${cls}`))) {
      rules.push({ media: media || null, text });
    }
  };

  for (const sheet of [...element.ownerDocument.styleSheets]) {
    let cssRules;
    try {
      cssRules = [...sheet.cssRules];
    } catch {
      continue;
    }
    cssRules.forEach((rule) => visit(rule, null));
  }

  return rules;
}

function cssPropertyName(name) {
  if (name.startsWith('--')) {
    return name;
  }
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function declaredValue(cssText, property) {
  const pattern = new RegExp(`(?:^|[;{]\\s*)${property}\\s*:\\s*([^;}]+)`, 'i');
  const match = cssText.match(pattern);
  return match ? match[1].trim() : undefined;
}

function valueAt(rules, property, mediaIncludes) {
  const matches = rules.filter((rule) => rule.media && rule.media.replace(/\s/g, '').includes(mediaIncludes));
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const value = declaredValue(matches[index].text, property);
    if (value) {
      return value;
    }
  }
  return undefined;
}

/**
 * Values declared for `name` at min-width 0 (xs), 600 (sm), and 900 (md).
 * xs falls back to an unwrapped rule when there is no min-width:0 rule.
 */
export function responsiveToken(element, name) {
  const property = cssPropertyName(name);
  const rules = emotionCss(element);
  const unwrapped = rules.filter((rule) => !rule.media);
  let xs;
  for (let index = unwrapped.length - 1; index >= 0; index -= 1) {
    const value = declaredValue(unwrapped[index].text, property);
    if (value) {
      xs = value;
      break;
    }
  }
  const atZero = valueAt(rules, property, 'min-width:0px');
  if (atZero) {
    xs = atZero;
  }
  return {
    xs,
    sm: valueAt(rules, property, 'min-width:600px'),
    md: valueAt(rules, property, 'min-width:900px'),
  };
}
