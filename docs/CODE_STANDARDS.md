# SSHF Code Standards

Pairs with [UI standards](UI_STANDARDS.md) and [`.cursor/rules/ui-ux-standards.mdc`](../.cursor/rules/ui-ux-standards.mdc). Those cover what screens look like; this covers how the code is built.

- **Cursor rule:** [`.cursor/rules/code-standards.mdc`](../.cursor/rules/code-standards.mdc) is the short, imperative version. It applies when you edit `src/app/**`, `src/components/**`, or `src/lib/**`. This document holds the full guidance.

## 1. Theme tokens only
- No raw colors in components: no hex, rgb(), rgba() or hsl(). Use palette keys ('primary.main', 'error.text', theme.vars.palette.*).
- If a color has no token, add one in src/styles/theme for both light and dark, then use it. No module-level color constants like ROSTER_DARK_PRIMARY.
- Handle dark mode in the theme (colorSchemes, theme.applyStyles('dark', ...), component styleOverrides), not with theme.palette.mode === 'dark' branches in components.
- Spacing uses theme units (p: 2, gap: 1.5, theme.spacing()), never '16px'. Sizes come from theme control sizes. Breakpoints use theme.breakpoints / { xs, md }, never hardcoded @media queries.
- To style a MUI component the same way everywhere, use the theme's components.<Mui...>.styleOverrides or variants, not repeated sx.

## 2. Shared layout components before one-off sx
- Check src/components/core (and its grid kit) first. Extend a shared component with a prop before writing new layout.
- Use the shared pieces: page container, flex row / responsive stack, DialogActionBar (Cancel left, primary right, helper line below), ListSummaryPager, and the FormTextField / FormSelectField / FormCheckboxField wrappers.
- Local sx is fine for a one-off tweak of 1–3 properties. A multi-property layout block that already exists elsewhere means use or extract the shared component.

## 3. When to extract a shared component
Extract when any of these is true:
- The same structure or sx block is in 2+ places, or you're about to copy it a second time.
- It encodes a standard from UI_STANDARDS.md (button order, pager placement, field height).
- A fix to it would otherwise be repeated in several files.
Keep it small: one job, clear props, theme tokens inside, a JSDoc line, in src/components/core. Two simple components beat one with ten flags. Add it to the shared-components table in docs/UI_STANDARDS.md.

## 4. Playwright screenshots vs. jsdom unit tests
- jsdom has no layout engine. Widths, wrapping, overflow, clipping, sticky positioning, on-screen order and computed contrast aren't real there. Don't write jest tests that assert percentages, pixel sizes, hex values or "doesn't overflow".
- Check those in Playwright at 1280x800 and 390 wide, light and dark, using bounding boxes, scrollWidth <= clientWidth and computed styles, with screenshots for review.
- Keep jest for behavior: rendering, props, roles and labels, a11y names, state, handlers and formatting.
- Keep the Playwright smoke job at about 130s or less. Add layout checks to existing specs rather than new long flows.

## Before you finish
- No new raw colors or px spacing (lint passes).
- Reused or extended a shared component where one fits, and named any new one in the PR.
- Layout changes verified in Playwright at 1280 and 390, light and dark.