# SSHF UI/UX Standards

This document is the reference for how new and changed screens in the SSHF UI should look and behave. It collects the patterns that the UX issues [#323](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/323) through [#342](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/342) settle screen by screen, plus the roster work in [#215](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/215) and [#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350), and the copy, form, and accessibility decisions in [#274](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/274), [#278](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/278), [#324](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/324), and [#348](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/348). The goal is that new screens, and agents working on them, don't drift. See [Source issues](#source-issues) for the full list.

- **Cursor rule:** [`.cursor/rules/ui-ux-standards.mdc`](../.cursor/rules/ui-ux-standards.mdc) is the short, imperative version. It applies automatically when you edit `src/app/**` or `src/components/**`. This document holds the rationale, examples, component names, and the per-screen checklist.
- **Tracking issue:** [#343](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/343).
- **Status:** Most of the source issues are still open. Where the current code doesn't yet meet a standard, this document says so (see [Known gaps in current code](#known-gaps-in-current-code)). Update this document as those issues land.

Stack, auth, API access, and test conventions are covered elsewhere ([`.cursor/index.mdc`](../.cursor/index.mdc), [`.cursor/rules/`](../.cursor/rules/), [`AGENTS.md`](../AGENTS.md)) and are not repeated here.

---

## Ground rules

1. **Two viewports and two themes, every time.** Every UI change must work at **desktop 1280×800** and **mobile 390px** wide, and must be checked in **both Light Mode and Dark Mode**. Staff use the app heavily on phones, at the airport, on the bus, and at events, so mobile is not a secondary target.
2. **Reuse before you build.** Extend the shared components listed below instead of writing a one-off table, toolbar, filter, or form field. One-off variants are the main source of drift.
3. **MUI 6 `Grid2` only.** Use `size={{ xs, md }}`. Legacy v5 props (`xs={12} md={6}`) are silently ignored by `Grid2` and cause the column bug in [#338](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/338).
4. **Fictional data only.** Mockups, screenshots, fixtures, and PR comments must use made-up people. Never post real veteran or guardian personal information to GitHub, and never collect, display, or log SSNs.
5. **Domain display rules apply everywhere.** Bus colors are 1 Red, 2 White, 3 Blue, 4 Green, 5 Gold, so `Alpha4` displays as **Alpha Green**. "Medical Team" is a guardian crew position, not a separate person type. See [`AGENTS.md`](../AGENTS.md#domain-facts-display-and-copy).
6. **Current copy wins over older mockups.** Say **"See Medical"**, never "See Doc" ([#274](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/274)). Don't show the legacy **Media Waiver** or **Medical Waiver Received** fields ([#278](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/278)). Some earlier mockups (the [#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350) and [#338](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/338) images) still use the old labels; this wording overrides them. These rules apply to user-visible labels only. API field names such as `flight_training_see_doc` stay as the contract defines them.
7. **Theme-aware surfaces in dark mode.** Do not hardcode light-only hex fills (`#fff`, `#f0f6ff`, `#fff8f7`, `#e8f5e9`, and similar) or `*.50` / `*.100` palette shades for surfaces, pills, rows, or banners. Use `alpha(theme.palette.<role>.main, …)` with semantic tokens (`background.paper`, `divider`, `text.primary`, `action.selected`). Because `dark.palette.primary.main` stays **Honor Flight Navy** (`#003e80`) for filled buttons, use **`honorFlightBlue[300]`** (`#66a3ff`, helpers in [`roster-accessible-primary.js`](../src/components/main/flight/roster-accessible-primary.js)) for links, outlined buttons, active tabs, and pressed toggles in dark mode (~7.4:1 contrast on the app background).

---

## Shared components to reuse

Extend these rather than creating new variants. Paths are relative to the repository root.

| Component                                                               | Path                                                                                                                                                                                                        | Use it for                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTable`                                                             | [`src/components/core/data-table.js`](../src/components/core/data-table.js)                                                                                                                                 | The base table: columns, row click, selection. Pass `stickyTop` to pin the header to the page scroll at md and up (no inner scroller). Search and Waitlist render it through the grid kit.                                                                                                     |
| `DialogActionBar`                                                       | [`src/components/core/dialog-action-bar.js`](../src/components/core/dialog-action-bar.js)                                                                                                                   | Dialog footers: Cancel on the left, primary action on the right, with optional helper text on its own line below the button row.                                                                                                                                                                                  |
| `FilterButton`, `FilterPopover`                                         | [`src/components/core/filter-button.js`](../src/components/core/filter-button.js)                                                                                                                           | Filter controls that show their current value (`Status: Active`).                                                                                                                                                                                                               |
| `HistoryDialog`                                                         | [`src/components/core/history-dialog.js`](../src/components/core/history-dialog.js)                                                                                                                         | Record change history. Opened from `HistoryButton` (`src/components/main/shared/history-button.js`).                                                                                                                                                                                                                                                                              |
| `StickyHeader`                                                          | [`src/components/main/shared/sticky-header.js`](../src/components/main/shared/sticky-header.js)                                                                                                             | The opaque name/status bar that takes over the app-header top slot while scrolling; its height matches the measured app header, and section navigation pins immediately below. Flight Details uses the same shell for its sticky flight header.                                                                                                                                                                                                                         |
| `stickyHeaderBarSurfaceSx`                                              | [`src/components/main/shared/sticky-header-surface.js`](../src/components/main/shared/sticky-header-surface.js)                                                                                             | Background styling for sticky header surfaces. Use it for any new sticky surface so they stay consistent.                                                                                                                                                                                                                                                                         |
| `FormTextField`                                                         | [`src/components/main/shared/form-text-field.js`](../src/components/main/shared/form-text-field.js)                                                                                                         | Labeled text, multiline, and phone inputs wired to react-hook-form.                                                                                                                                                                                                                                                                                                               |
| `FormSelectField`                                                       | [`src/components/main/shared/form-select-field.js`](../src/components/main/shared/form-select-field.js)                                                                                                     | Labeled selects wired to react-hook-form.                                                                                                                                                                                                                                                                                                                                         |
| `FormCheckboxField`                                                     | [`src/components/main/shared/form-checkbox-field.js`](../src/components/main/shared/form-checkbox-field.js)                                                                                                 | Labeled checkboxes wired to react-hook-form.                                                                                                                                                                                                                                                                                                                                      |
| `FormSectionHeader`                                                     | [`src/components/main/shared/form-section-header.js`](../src/components/main/shared/form-section-header.js)                                                                                                 | The icon-and-title header at the top of each form section card.                                                                                                                                                                                                                                                                                                                   |
| `ListPageLayout`                                                        | [`src/components/main/layout/list-page-layout.js`](../src/components/main/layout/list-page-layout.js)                                                                                                       | The outer shell for list pages: title, description, and `headerActions` for create buttons.                                                                                                                                                                                                                                                                                       |
| `ListSummaryPager`                                                      | [`src/components/core/list-summary-pager.js`](../src/components/core/list-summary-pager.js)                                                                                                                 | Summary text on the left and pagination on the right in one row at md+, stacked on xs (Waitlist showing row and top pager).                                                                                                                                                                                                                                                       |
| `PersonalInformationCard`                                               | [`src/components/main/shared/personal-information-card.js`](../src/components/main/shared/personal-information-card.js)                                                                                     | The shared Personal Information section (name, birth date, gender) for Veteran and Guardian forms. Add type-specific fields through **optional slot props**, following the existing `shirtSizeOptions` and `nicknameGridProps` props, rather than forking the card per person type. [#276](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/276) depends on this. |
| `useUnsavedChanges`                                                     | [`src/hooks/use-unsaved-changes.js`](../src/hooks/use-unsaved-changes.js)                                                                                                                                   | Tracks a form's dirty state and intercepts navigation away from it. Required on every create and edit form (§4).                                                                                                                                                                                                                                                                  |
| `UnsavedChangesDialog`                                                  | [`src/components/core/unsaved-changes-dialog.js`](../src/components/core/unsaved-changes-dialog.js)                                                                                                         | The confirm-or-discard dialog that pairs with `useUnsavedChanges`.                                                                                                                                                                                                                                                                                                                |
| `StatusChip`                                                            | [`src/components/main/shared/status-chip.js`](../src/components/main/shared/status-chip.js)                                                                                                                 | Status display that pairs color with a text label.                                                                                                                                                                                                                                                                                                                                |
| `RosterFilterToggleButton`                                              | [`src/components/main/flight/roster-filter-toggle-button.js`](../src/components/main/flight/roster-filter-toggle-button.js)                                                                                 | The **checkbox-inside-outlined-button** pattern for boolean filter and status toggles (toolbar filters, Mail Call **Received** / **Adopted**, Training Check-In drawer toggles). Do not use bare checkboxes or one-off pill styles for these.                                                                                                                                     |
| `GridShell`, `GridChrome`                                               | [`src/components/core/grid/grid-shell.js`](../src/components/core/grid/grid-shell.js), [`grid-chrome.js`](../src/components/core/grid/grid-chrome.js)                                                       | The list-grid shell. `GridChrome` sticks under the app header at md and up (`top: var(--AppHeader-height)`) and stays in normal flow below 900px. It publishes `--GridChrome-height` on the shell, not on `documentElement`.                                                                                                                                                      |
| `GridToolbar`, `GridSearchField`, `GridResultStrip`, `GridFiltersSheet` | [`src/components/core/grid/`](../src/components/core/grid/) | Shared toolbar, debounced search, result count, and the filters sheet. Heights come from `theme.controls`. |
| `GridSegmentedToggle` | [`src/components/core/grid/grid-segmented-toggle.js`](../src/components/core/grid/grid-segmented-toggle.js) | Compact segmented switcher (`Veterans \| Guardians`). Exported from [`index.js`](../src/components/core/grid/index.js). See [Control sizes](#control-sizes). |
| `GridPagination` | [`src/components/core/grid/grid-pagination.js`](../src/components/core/grid/grid-pagination.js) | Shared list pagination wrapping MUI `TablePagination` and `GridPaginationActions`. Rows per page are 25 / 50 / 100. Used by Waitlist and Recent Activity. |
| `GridCardList`, `GridEmptyState`, `GridSkeleton`                        | [`src/components/core/grid/`](../src/components/core/grid/)                                                                                                                                                 | Card list (`ul`/`li`) below 900px, empty state, and skeleton loading state.                                                                                                                                                                                                                                                                                                       |
| `useAppHeaderHeight`, `useDebouncedValue`, `useGridControls`, `useGridPagination`, `useRequestSeq` | [`src/hooks/use-app-header-height.js`](../src/hooks/use-app-header-height.js), [`use-debounced-value.js`](../src/hooks/use-debounced-value.js), [`use-grid-controls.js`](../src/hooks/use-grid-controls.js), [`use-grid-pagination.js`](../src/hooks/use-grid-pagination.js), [`use-request-seq.js`](../src/hooks/use-request-seq.js) | `MainNav` publishes `--AppHeader-height` from the measured header (environment banner and border included). Debounce defaults to 250ms. Grid search, filters, view, and page live in the URL via `router.replace(..., { scroll: false })`. `useGridPagination` keeps a pending page reset so a rows-per-page change fetches offset 0 before the URL page updates. `useRequestSeq` ignores a stale list response after a newer request has started. |

The form wrappers each render their own `Grid2` item and pass `gridProps` through to it, so `gridProps` must use the `size` API too: `gridProps={{ size: { xs: 12, md: 6 } }}`, not `gridProps={{ xs: 12, md: 6 }}`. Pass `gridProps={false}` to skip that Grid wrapper when the field already sits inside an existing Grid item, Stack, or sticky card.

**Sticky-header tables.** List pages use the shared grid kit in [§3](#3-tables-and-sticky-header-scrolling-grids): `GridChrome` plus `DataTable` `stickyTop` (page scroll, no inner scroller). The Flight Details roster keeps the bounded scroller from [#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/340) and [#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350), with the name column unpinned. Don't add a new sticky-table variant.

## Control sizes

Use the theme tokens. Do not hard-code control heights, font sizes, or radii in a screen.

Tokens live on `theme.controls` ([`src/styles/theme/controls.js`](../src/styles/theme/controls.js)) and as CSS variables on `html` (`--Control-height`, `--Control-fontSize`, `--Control-fontWeight`, `--Control-fontWeightSelected`, `--Control-paddingInline`, `--Control-radius`, `--Control-height-compact`). `--Control-height` is 44px below 900px and 40px from the `md` breakpoint up.

`GridSegmentedToggle` ([`src/components/core/grid/grid-segmented-toggle.js`](../src/components/core/grid/grid-segmented-toggle.js), also exported from [`src/components/core/grid/index.js`](../src/components/core/grid/index.js)) is the segmented control. `GridSearchField` and `GridFiltersButton` use the same tokens.

Page-header buttons stay on MUI `Button` `sizeMedium`, which uses the 40px desktop height at every breakpoint so those actions do not jump to 44px on a phone. Dialog buttons are 40px on desktop and 44px below md. Form fields stay at the 40px input height. Toolbar controls use the responsive height.

| Control | Desktop height | Mobile height | Font size | Weight | Padding | Radius | Min touch target |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `GridSegmentedToggle` | 40px | 44px | 0.875rem (14px) | 500, 600 selected | 15px inline | 8px | 44px |
| `GridFiltersButton`, toolbar `Select`, `GridSearchField` | 40px | 44px | 0.875rem (14px) | 500 | 15px inline | 8px | 44px |
| Compact toolbar variant (`heightCompact`) | 36px | 44px | 0.875rem (14px) | 500, 600 selected | 15px inline | 8px | 44px |
| `Button` `sizeMedium` (page header, dialogs) | 40px | 40px | 0.875rem (14px) | theme default | theme default | 8px | 40px |
| `IconButton` `sizeMedium` | 40px | 40px | n/a | n/a | n/a | 8px | 40px |
| Outlined input / text field | 40px | 40px | theme input size | theme default | 12px inline | 8px | 40px |

---

## 1. Navigation and page chrome

Source issues: [#323](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/323), [#331](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/331), [#341](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/341). Sidebar config: [`src/components/main/layout/config.js`](../src/components/main/layout/config.js).

**Standards**

- Keep the sidebar **flat and single-level**. Avoid:
  - groups that have only one child,
  - dead-end "Details" items (detail pages are reached from their list),
  - a **Settings** item.
- Call the people area **"Veterans & Guardians"**, never "People". Volunteers think of these as two distinct roles.
- Keep **Reports** (one item, at `/reports`) and **Ad-hoc Query** (under Tools) in the sidebar. `/exports/*` redirects to `/reports`.
- Put profile/account and **Sign out** in the **top-right avatar menu** (`src/components/main/layout/user-popover/user-popover.js`).
- Give detail pages **lightweight breadcrumbs**, for example `Flights / Spring 2027 / Roster`. Take route targets from `@/paths`, never string literals.
- Put **create actions** such as `+ New Veteran` in the list page header (`ListPageLayout`'s `headerActions`), not in the sidebar.

**Why.** A "Details" nav item with no record selected leads nowhere. One-child groups add a click and hide the destination. Account settings are a per-user concern, so they belong with the user's avatar. Breadcrumbs give a way back to the list without relying on browser history.

**Example sidebar**

```text
Veterans & Guardians
Flights
Waitlist
Application Review
Recent Activity
Reports
Tools ▸ Ad-hoc Query
```

---

## 2. List screens, search, and toolbars

Source issues: [#329](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/329), [#332](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/332), [#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/340), [#342](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/342).

**Standards**

- Use a **single-row toolbar inside the list card**. Don't stack separate search and filter bands.
- **Search input:**
  - `fullWidth` or flex-grow. Never the browser's default width of about 20 characters, which is why the Search placeholder is clipped today.
  - A leading **`MagnifyingGlass`** icon in `InputAdornment position="start"` (`@phosphor-icons/react/dist/ssr/MagnifyingGlass`; match Veterans & Guardians search, e.g. `size={18}` on roster `TextField`s or `fontSize="var(--icon-fontSize-md)"` on `OutlinedInput`).
  - A short, clear placeholder, such as `Search by last name or phone`.
  - An `×` clear button.
- **Left side:** a segmented **View/Type switcher** when the screen has modes (for example the roster's `Ops | Caller | Medical | …`). These are view modes, not filters.
- **Right side:** inline dropdowns for high-frequency filters that show their current value (`Status: Active ▾`), or one **`Filters (n)`** popover with labeled controls.
  - Apply simple picks instantly. Don't require an extra "Apply" click.
  - **No layout shift** when async options (such as the flight list) load. Reserve the space.
  - Don't change filter values silently. If one filter changes another (picking a Flight resets Status), show a hint.
- **Below the toolbar:** removable active-filter chips (`Bus: Alpha Green ×`) and a result count.

**Why.** Two stacked bands push results below the fold on a phone. A filter that shows its value tells you what you are looking at without opening it. Silent resets make a user think the data is wrong.

**Example layout**

```text
Toolbar:  [Ops|Caller|Medical]  [ Search by last name or phone   × ]  [Status: Active ▾]  [Filters (2)]
Chips:    Bus: Alpha Green ×   Flight: Spring 2027 ×                                   142 results
Body:     table (desktop) / stacked cards (mobile)
```

### Roster toolbar and status-issue chips

Source issues: [#215](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/215), [#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/340), [#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350). Mockups: [#215 early](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/215-early-after.png), [#215 filtered](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/215-filtered-after.png), [#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/340-after.png).

The generic list rules above still apply to the Flight Details roster. The roster adds these specific rules:

- **One toolbar row, in this order:** the view switcher, then **`Issues | All`**, then search, then **Bus**.
  - `Issues | All` is the primary control. Make it a segmented control, not a dropdown.
- **Status-issue chips:**
  - **Single-select.** Tapping the active chip clears it.
  - Show **only the issue types present on this flight**, each with a **count**, in **plain ops wording** (for example "No guardian", "Missing waiver"), sorted by **count, highest first**.
  - Collapse overflow into a **`+N more`** chip.
  - **No Guardian is one of the chips.** Don't add a separate "No Guardian" toggle.
  - **Save the selection per flight.** If the saved type no longer exists on that flight, quietly reset to no selection rather than showing an empty roster.
  - While a chip is active, show a **result strip**: `Showing N … · Clear`.
  - **Don't reuse the removable filter-chip style** (`Bus: Alpha Green ×`) for issue chips. Issue chips are a selectable set of choices, not a list of applied filters to remove.

**Why.** On event day, the roster's main job is "who still needs attention?". Putting `Issues | All` first, and listing only the issues that exist, ranked by count, answers that in one tap. Single-select keeps the result strip's count unambiguous. Saving per flight means a coordinator moving between two flights doesn't lose their place.

```text
Toolbar:  [Ops|Caller|Medical]  [Issues | All]  [ Search name   × ]  [Bus: All ▾]
Chips:    (No guardian 6)  (Missing waiver 4)  (No bus 3)  (+2 more)
Strip:    Showing 6 with no guardian · Clear
```

### Roster filters, role cues, and Training Check-In ([#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350))

- Use **`RosterFilterToggleButton`** for view-context filters (for example **Guardians focus**, **Veterans focus**, **Missing mail only**) and for inline mail/training boolean cells.
- Show **Veteran** and **Guardian** with the shared roster icons (not spelled-out `Guardian` chips or `Veteran:` text prefixes): Veteran — `MedalMilitary` fill from `palette.person.veteran`; Guardian — `User` regular from `palette.person.guardian`; each wrapped in a `Tooltip` with matching `aria-label` (same as `flight-details-grid.js` / Training Check-In queue and drawer).
- **Training Check-In:** desktop uses a **split pane** (queue + form always visible); **omit close `X`** on desktop. Mobile uses a **drawer**; keep **close `X`** to dismiss back to the queue.
- **Caller / assigned-to:** trim whitespace-only API values; show muted **`Unassigned`** on read-only cells and `placeholder="Unassigned"` on editable veteran fields. Never render an empty outlined chip or a blank unlabeled box.
- **Compact table cells:** short placeholders (`04A`, not `e.g., 04A`); size **Bus** and **Group** columns with `whiteSpace: 'nowrap'` for real values (`Alpha Green`, `923-3`).
- On mobile Mail Call, lay out paired filter toggles with **flex + wrap** (`flex: 1 1 auto`) so long labels do not overflow at 390px.

---

## 3. Tables and sticky-header scrolling grids

Source issues: [#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/340), [#381](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/381), [#382](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/382).

**Standards**

- **List grids use the shared kit** under `src/components/core/grid/` (see the [shared components table](#shared-components-to-reuse)). Waitlist, Search, and Activity Log are on it. Application Review still needs to move over. The History dialog uses a sticky in-dialog table header (#387).
  - `MainNav` measures the header, including the environment banner and its border, and publishes `--AppHeader-height`.
  - `GridChrome` is `position: sticky; top: var(--AppHeader-height)` at md and up (`>=900px`). Below 900px it is static. Nothing in the grid sticks on a phone or tablet except the app header.
  - `DataTable` `stickyTop` pins the column header to the page scroll directly under the chrome (`top: calc(var(--AppHeader-height) + var(--GridChrome-height))`). No inner scroller and no `overflow` ancestor on these tables.
  - Below 900px, render `GridCardList` (`ul`/`li`) instead of the table.
  - `GridFiltersSheet` is a bottom sheet below 900px and a dialog at md and up. Show a `Filters (n)` button only when controls actually live in that sheet.
  - Search, filters, view, and page live in the URL through `useGridControls` (`router.replace(..., { scroll: false })`).
- The header surface is **solid and opaque** `background.paper`, never semi-transparent, with a subtle bottom shadow. Text and controls meet 4.5:1 in light and dark mode. In dark mode, use `#93c5fd` where `primary.light` falls short.
- Set z-index so the chrome and column header sit **below** the main nav and **above** row content, and so menus and popovers render above the sticky header.
- Keyboard focus uses `scroll-margin-top` of header plus chrome so focus is never hidden behind the sticky bar.
- **Flight Details roster** ([#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/340), [#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350)): keep the bounded grid scroller. The **Veteran/Guardian name column stays unpinned**. Do not refactor that roster onto this kit in the Waitlist change.
- Screens still to move onto the kit:
  - Application Review (`src/components/main/review/review-applications-view.js`)

**Why.** Without a sticky header, users lose track of which column is which partway down a 100-row roster. A translucent header lets row text show through and become unreadable. A table that scrolls inside a page that also scrolls traps the scroll wheel and thumb, which is especially bad on a phone.

---

## 4. Detail forms and section cards (Veteran, Guardian, Review)

Source issues: [#327](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/327), [#335](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/335), [#338](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/338), [#339](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/339).

**Standards**

- Always use MUI 6 **`Grid2` with `size={{ xs, md }}`**. Never the legacy `xs` / `md` props.
- **Uniform 40px single-line inputs** (`size="small"`) across TextField, Select, Autocomplete, and date pickers.
- **Flat, single-border section cards.** No `elevation={2}` cards nested inside cards.
- **3-band section anatomy**, in this order:
  1. **Top band:** structured fields in a proportional 12-column grid.
     - Short picks and codes (Branch, Gender, Shirt Size, State, ZIP): 2–3 columns.
     - Medium fields (Name, Rank, Email, Phone, Dates): 4–6 columns.
  2. **Middle band** (only if the section has one): grouped toggles and checklists in a theme-aware soft well (`#f9fafb` in light mode, a subtle light overlay in dark mode), clustered by meaning (for example _Mobility Equipment_ and _Forms & Clearances_).
  3. **Bottom band:** full-width (12-column) Notes fields, `multiline`, 3–4 rows by default, vertically resizable, with a gentle placeholder. A subtle divider separates it from the bands above.
- On long forms, add **sticky section jump links** and **scroll-to-first-error** on submit.
- Use `FormTextField`, `FormSelectField`, `FormCheckboxField`, `FormSectionHeader`, and `PersonalInformationCard` for **both create and edit flows**. No one-off inline fields. Add type-specific fields to `PersonalInformationCard` through optional slot props, not a fork.
- **Guard unsaved changes** ([#348](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/348)). Every create and edit form uses `useUnsavedChanges` (`src/hooks/use-unsaved-changes.js`) with `UnsavedChangesDialog` (`src/components/core/unsaved-changes-dialog.js`), so leaving a dirty form asks before discarding.
- For discrete scales, use **stepped segmented selectors** (Medical/Mobility Level, [#339](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/339)) instead of cryptic short-code text inputs.

**Why.** Mixed input heights make a form look broken and hard to scan. Nested elevated cards add visual noise without adding grouping. Putting fields in a predictable order (structured, then toggles, then notes) lets volunteers who edit dozens of records a day find fields by position.

**Example**

```jsx
import Grid from '@mui/material/Grid2';

<Grid container spacing={2}>
  <FormTextField control={control} name="name.first" label="First Name" gridProps={{ size: { xs: 12, md: 5 } }} />
  <FormTextField control={control} name="name.last" label="Last Name" gridProps={{ size: { xs: 12, md: 5 } }} />
  <FormSelectField
    control={control}
    name="shirt.size"
    label="Shirt Size"
    options={SHIRT_SIZES}
    gridProps={{ size: { xs: 6, md: 2 } }}
  />
</Grid>;
```

The 40px input height belongs in the shared wrappers, not at each call site. [#335](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/335) makes the wrappers default to `size="small"` and pass `size` through. Until then, `FormTextField` drops extra props such as `size` (see [Known gaps](#known-gaps-in-current-code)). Don't work around this at call sites.

**Unsaved-changes wiring** (as on the Veteran, Guardian, and Flight detail pages):

```jsx
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { UnsavedChangesDialog } from '@/components/core/unsaved-changes-dialog';

const {
  handleNavigation: handleGoBack,
  unsavedChangesDialogOpen,
  handleDiscardChanges,
  handleCloseDialog,
  entityType,
} = useUnsavedChanges({ isDirty, onNavigate: baseHandleGoBack, entityType: 'veteran' });

<UnsavedChangesDialog
  open={unsavedChangesDialogOpen}
  onClose={handleCloseDialog}
  onDiscard={handleDiscardChanges}
  entityType={entityType}
/>;
```

The hook also guards in-app links and `beforeunload` while the form is dirty. Browser Back is not intercepted.

Don't do this. `Grid2` ignores the `xs` / `md` props, so every item collapses to its content width:

```jsx
<Grid xs={12} md={6}>…</Grid>
<FormTextField gridProps={{ xs: 12, md: 6 }} … />
```

---

## 5. Reports and exports

Source issues: [#334](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/334), [#341](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/341). Background: [`docs/REPORTS_PAGE_PLAN.md`](REPORTS_PAGE_PLAN.md).

**Standards**

- All flight and operational reports live under the unified **`/reports`** area. Flight Details gets a single **`Reports for this flight ▾`** menu.
- Each report shows:
  - a **preview** (using the sticky-header table from §3),
  - any **warnings** (for example, "3 veterans have no guardian assigned"),
  - **Export CSV / Export PDF / Print** actions, showing only the formats that report actually supports.
- Actions stay **disabled until required parameters are selected** (for example a Flight), with helper copy that explains why. Never send a request that will return 400.
- **Ad-hoc Query** stays a separate tool under Tools, with a link from Reports.

**Why.** Downloading a CSV blind and finding it empty, or the wrong flight, wastes time on event day. A preview and record count catch that before the download.

---

## 6. Mobile-first and responsive (390px target)

**Standards**

Every new or updated screen must work cleanly at **390px** wide:

- full-width, stacked inputs
- a **sticky bottom Save/Cancel bar** on long forms
- **bottom-sheet Filters** on list and roster screens
- **stacked cards** for dense tables (optionally with a `Cards / Table` toggle)
- tap targets of **at least 44px on mobile** (desktop checkbox targets may be **40px**)
- **no horizontal page overflow**

UX mockups for new features include both **desktop (1280×800)** and **mobile (390×844)** views, using fictional data only.

**Why.** Many staff only have a phone during flights and events. A popover sized for desktop, or a table that scrolls sideways, is effectively unusable there.

---

## 7. States, copy, and accessibility

Source issues: [#274](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/274), [#278](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/278), [#324](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/324), [#326](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/326), [#336](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/336).

**Standards**

- Use consistent **loading skeletons**, **empty states** that offer a next action, and **error banners** across screens. Error copy is plain and safe; never show raw backend errors or stack traces.
- A **disabled button always comes with plain helper copy** explaining what's required. A hover-only tooltip doesn't count, because touch devices can't show it.
- Use accessible labels:
  - `aria-label` on icon-only buttons
  - `<InputLabel>` or `label` on every input (no unlabeled dropdowns)
  - full keyboard navigation and a visible focus ring
  - text, icons, and focus rings meet **accessible contrast** in both light and dark mode ([#324](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/324))
  - status is **never shown by color alone**; pair color with text or an icon
- **Dark mode colors** ([#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350), [#373](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/373)): verify every UI change in **light and dark** at 1280×800 and 390px. Follow Ground rule §7: no hardcoded light-only fills; use `alpha(theme.palette.<role>.main, …)` and semantic tokens. For interactive **outlined** primary chrome in dark mode, use `roster-accessible-primary.js` (`honorFlightBlue[300]`) so text and borders stay readable while contained buttons keep Honor Flight Navy.
- **Empty and unassigned values:** trim whitespace-only strings from the API before display. Show muted **Unassigned** (or a short placeholder on editable fields). Do not use empty chips or blank inputs without a label/placeholder.
- **Role cues:** use the shared Veteran and Guardian icons with tooltips and `aria-label`s (see [§2 roster](#roster-filters-role-cues-and-training-check-in-350)) instead of spelling out role names beside person names.
- **Copy:**
  - Say **"See Medical"**, never "See Doc" ([#274](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/274)). This includes `aria-label`s and column headers.
  - Don't show the legacy **Media Waiver** or **Medical Waiver Received** fields ([#278](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/278)).
  - Some earlier mockups (#350, #338) still use the old labels. This wording overrides them.
- Domain display rules from `AGENTS.md` still apply: bus colors (Alpha4 → Alpha **Green**), and never display SSNs.

**Examples**

- Empty state: "No veterans match these filters." with a **Clear filters** button, not just "No VeteransAndGuardians Found".
- Disabled action: an **Export CSV** button that's disabled, with "Select a flight to export." shown beneath it.

---

## Per-screen checklist

Run this before you finish any UI change and say in the PR which items you checked. It matches the checklist in the Cursor rule.

- [ ] Sidebar and page chrome follow §1, and breadcrumbs are present on detail pages
- [ ] Toolbar is a single row, search is full width, filters show their values, and the layout doesn't shift
- [ ] Tables follow §3. List pages use the shared grid kit (`GridChrome`, `DataTable` `stickyTop`, cards below 900px). The Flight Details roster keeps its bounded scroller. Don't add a new sticky-table variant.
- [ ] `Grid2 size={{…}}` only; 40px inputs; flat cards; 3-band sections
- [ ] Create and edit forms use `useUnsavedChanges` and `UnsavedChangesDialog`
- [ ] Reports actions are disabled with helper copy until params are set
- [ ] Works at 390px: no horizontal overflow, bottom-sheet filters, sticky save bar
- [ ] Loading, empty, and error states, plus accessible labels and contrast
- [ ] Checked in **Light Mode and Dark Mode** at 1280×800 and 390px; no hardcoded light-only surface hex or `*.50`/`*.100` fills; outlined primary chrome readable in dark mode (`honorFlightBlue[300]` where applicable)

Also confirm:

- [ ] Checked at both 1280×800 and 390px (both themes)
- [ ] Shared components reused, with no new one-off variant
- [ ] Only fictional data in screenshots, mockups, and fixtures
- [ ] Bus colors and other `AGENTS.md` domain rules applied to every label
- [ ] "See Medical" wording, and no legacy Media Waiver or Medical Waiver Received fields
- [ ] Roster changes follow the roster toolbar and status-issue chip rules in §2
- [ ] Boolean roster filters/toggles use `RosterFilterToggleButton`; Veteran/Guardian role icons (not spelled-out labels); Training desktop split-pane has no close `X`; unassigned/empty cells handled per §2 and §7

---

## Known gaps in current code

This list is from a code read in December 2026 of the Search and Veteran detail screens. Each gap is tracked by the issue shown; fix it there, not ad hoc.

| Gap                                                                                                                                                                                                                                                  | Where                                                                                   | Tracked in                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sidebar still has one-child groups, "Veteran Details" / "Guardian Details" / "Flight Details" items, create items, a separate Exports group, and a Settings item                                                                                     | `src/components/main/layout/config.js`                                                  | [#323](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/323), [#331](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/331), [#341](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/341)                                                                               |
| No breadcrumbs on detail pages                                                                                                                                                                                                                       | app-wide                                                                                | [#323](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/323)                                                                                                                                                                                                                                           |
| List-grid kit is in place. Waitlist and Search use it. Activity Log, Application Review, and the History dialog still scroll their column headers away. The Flight Details roster keeps its bounded scroller. Search paging (`Showing N of M`) waits on the API. | `src/components/core/grid/`, `src/components/main/waitlist/waitlist-view.js`, `src/components/main/search/search-page-view.js` | [#381](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/381), [#383](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/383), [#384](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/384), [#387](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/387) |
| `stickyHeaderBarSurfaceSx` goes semi-transparent (42% plus blur) when the environment banner shows                                                                                                                                                   | `src/components/main/shared/sticky-header-surface.js`                                   | [#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/340)                                                                                                                                                                                                                                           |
| Legacy `xs` / `md` props on `Grid2` (about 156 uses in 10 files), including `gridProps={{ xs, md }}` on shared form fields. #338 relies on the fixed wrappers from #335 for the 40px height rather than setting it at each call site.                | Veteran, Guardian, and Flight create/edit forms; shared cards                           | [#338](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/338)                                                                                                                                                                                                                                           |
| Shared form wrappers don't default to `size="small"` (40px), and `FormTextField` accepts but ignores extra props such as `size`. #335 owns this as an acceptance criterion: the wrappers default to `size="small"` and actually pass `size` through. | `src/components/main/shared/form-text-field.js`, `form-select-field.js`                 | [#335](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/335)                                                                                                                                                                                                                                           |
| Create forms aren't guarded by `useUnsavedChanges` / `UnsavedChangesDialog` (only the Veteran, Guardian, and Flight detail pages are)                                                                                                                | Veteran, Guardian, and Flight create forms                                              | [#348](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/348)                                                                                                                                                                                                                                           |
| Roster "See doc" `aria-label`                                                                                                                                                                                                                        | `src/components/main/flight/roster-cell-renderers.js`                                   | [#274](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/274)                                                                                                                                                                                                                                           |
| Nested `elevation={2}` section cards                                                                                                                                                                                                                 | `src/components/main/veteran/*-section.js`, `src/components/main/guardian/*-section.js` | [#338](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/338)                                                                                                                                                                                                                                           |
| No section jump links or scroll-to-first-error                                                                                                                                                                                                       | Veteran and Guardian edit forms                                                         | [#327](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/327)                                                                                                                                                                                                                                           |
| Generic "No … Found" empty state with no next action; spinner instead of skeleton on detail pages                                                                                                                                                    | `src/app/(main)/veterans/details/page.js`     | [#336](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/336)                                                                                                                                                                                                                                           |

---

## Source issues

| Issue                                                                        | Topic                                                                    | Sections          |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------- |
| [#215](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/215) | Roster: filter by status issue type (flight-scoped chips)                | §2 (roster)       |
| [#274](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/274) | Rename "See Doc" to "See Medical"                                        | Ground rules, §7  |
| [#276](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/276) | Move guardian veteran status and service details to Personal Information | Shared components |
| [#278](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/278) | Hide legacy waiver checkboxes                                            | Ground rules, §7  |
| [#323](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/323) | Simplify sidebar navigation, remove dead-end Details pages               | §1                |
| [#324](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/324) | Accessibility gaps in shared form fields, nav, sign-in                   | §7                |
| [#326](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/326) | Sign-in layout, dark-mode color, error page copy                         | §7                |
| [#327](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/327) | Section jump links and scroll-to-first-error                             | §4                |
| [#329](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/329) | Group and filter the Flights list                                        | §2                |
| [#330](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/330) | Break up Flight Details into sections/tabs                               | §2, §3            |
| [#331](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/331) | Remove Settings from sidebar; profile in avatar menu                     | §1                |
| [#332](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/332) | Waitlist readability, Activate helper copy, pagination                   | §2, §7            |
| [#334](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/334) | Record count or preview before CSV download                              | §5                |
| [#335](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/335) | Standardize create forms on shared form fields                           | §4                |
| [#336](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/336) | Standardize error and empty states                                       | §7                |
| [#338](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/338) | Grid2 column bug; unify form sections                                    | §4                |
| [#339](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/339) | Stepped mobility selector                                                | §4                |
| [#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/340) | Roster toolbar; reusable sticky-header grid                              | §2 (roster), §3   |
| [#341](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/341) | Unified Reports area with preview and multi-format export                | §1, §5            |
| [#342](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/342) | Search placeholder and unified filter toolbar                            | §2                |
| [#348](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/348) | Unsaved-changes guard on create forms and logout                         | §4                |
| [#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350) | Training Check-In Mode on the Flight Details roster                      | §2 (roster)       |
| [#373](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/373) | Dark-mode checkbox wells, tap targets, and guardian row wrapping         | §4, §6, §7        |

---

## Mockups

Mockups live on the [`docs/ux-mockups` branch](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/tree/docs/ux-mockups/docs/ux-mockups), under `docs/ux-mockups/`. Each one has a desktop (`-after.png`) and a mobile (`-after-mobile.png`) view, and all use fictional data. Issues [#346](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/346), [#347](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/347), [#349](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/349), [#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350), and [#215](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/215) embed theirs in the issue body.

| Issue                                                                                                       | Desktop                                                                                                                                                                                                                                                                                                                                                                                   | Mobile                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [#323](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/323) Sidebar navigation             | [323-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/323-after.png)                                                                                                                                                                                                                                                             | [323-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/323-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#326](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/326) Sign-in and error pages        | [326-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/326-after.png)                                                                                                                                                                                                                                                             | [326-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/326-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#327](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/327) Jump links                     | [327-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/327-after.png)                                                                                                                                                                                                                                                             | [327-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/327-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#329](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/329) Flights list                   | [329-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/329-after.png)                                                                                                                                                                                                                                                             | [329-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/329-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#330](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/330) Flight Details sections        | [330-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/330-after.png)                                                                                                                                                                                                                                                             | [330-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/330-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#332](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/332) Waitlist                       | [332-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/332-after.png)                                                                                                                                                                                                                                                             | [332-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/332-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#334](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/334) Export preview                 | [334-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/334-after.png)                                                                                                                                                                                                                                                             | [334-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/334-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#338](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/338) Form sections                  | [338-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/338-after.png)                                                                                                                                                                                                                                                             | [338-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/338-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#339](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/339) Mobility selector              | [339-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/339-after.png)                                                                                                                                                                                                                                                             | [339-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/339-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#340](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/340) Roster toolbar and sticky grid | [340-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/340-after.png)                                                                                                                                                                                                                                                             | [340-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/340-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#341](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/341) Unified Reports                | [341-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/341-after.png)                                                                                                                                                                                                                                                             | [341-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/341-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#342](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/342) Search toolbar                 | [342-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/342-after.png)                                                                                                                                                                                                                                                             | [342-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/342-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#346](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/346) Ad-hoc Query builder           | [346-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/346-after.png)                                                                                                                                                                                                                                                             | [346-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/346-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#347](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/347) Application Review queue       | [347-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/347-after.png)                                                                                                                                                                                                                                                             | [347-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/347-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#349](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/349) Quick Jump palette             | [349-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/349-after.png)                                                                                                                                                                                                                                                             | [349-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/349-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#350](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/350) Training Check-In Mode         | [350-after.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/350-after.png)                                                                                                                                                                                                                                                             | [350-after-mobile.png](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/350-after-mobile.png)                                                                                                                                                                                                                                                                    |
| [#215](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/issues/215) Roster status chips            | [early](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/215-early-after.png), [filtered](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/215-filtered-after.png), [late](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/215-late-after.png) | [early](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/215-early-after-mobile.png), [filtered](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/215-filtered-after-mobile.png), [late](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-ui/blob/docs/ux-mockups/docs/ux-mockups/215-late-after-mobile.png) |

When you add a mockup, put desktop and mobile PNGs on the `docs/ux-mockups` branch using the same naming scheme, and use fictional data only.
