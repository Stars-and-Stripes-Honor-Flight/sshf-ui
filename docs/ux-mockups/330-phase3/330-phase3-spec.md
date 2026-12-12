# #330 Phase 3: Row scannability and mobile pair cards (developer spec)

Refs #330 (roster scannability) and #362 (mobile roster edit, PR #364). Follows Phase 1 (page structure) and Phase 2 (toolbar).
Mockups (fictional data, Honor Flight #99): `330-phase3-ops-desktop.png` and `330-phase3-cards-mobile.png` (left: pair cards, right: Edit pair sheet).
Baseline: Phase 1 + Phase 2 layout. Only the roster rows (desktop) and the mobile roster body change.

## In scope

### 1. Desktop Ops grid: all readiness chips when they fit, `+N` only on overflow
- The Ops view's Status column becomes **Readiness**.
- Priority/order (from #358's `getRosterReadiness`): Needs guardian → Bus mismatch → Vet Missing Mail → every other issue in the order `getPairStatusIssues` returns. No problems = one **Ready** chip.
- Label copy keeps #358's existing strings so the salvaged tests stay unchanged (Mark, 2026-12-12): **Ready**, **Needs guardian**, **Bus mismatch**, and the existing `getPairStatusIssues` labels for the rest (for example **Vet Missing Mail**, **Grd Training**, **Vet Not Confirmed**). Use the same strings in the grid, the cards and the tests.
- **Show every chip inline when there is room** (Mark, 2026-12-12). Chips render in priority order on one line (`flex-wrap: nowrap`, 6px gap, each chip `flex: none`).
- **Overflow rule:** measure the Readiness cell's content box (a `ResizeObserver` on the cell, so it re-runs on window resize and when the View changes). While the chips are wider than the cell, move the last visible chip into a trailing `+N` badge (N = number of hidden chips). Always keep at least the first chip. If even the first chip alone is too wide, it ellipsizes (`min-width: 0`).
- The `+N` badge is focusable, with `aria-label="N more: <labels>"` and an MUI `Tooltip` that lists the hidden issues one per line (top placement, right-aligned to the badge).
- In the mockup at 1280:
  - Walter Brenner (Bus mismatch + Grd Training) and Gerald Ostrowski (Needs guardian + Vet Not Confirmed) show both chips.
  - Eugene Novak has 4 issues, shows the first 2, and collapses the rest into `+2`, whose tooltip lists Vet Medical Form and Vet Not Confirmed.
  - At narrower desktop widths more rows collapse; the grid itself never scrolls sideways.
- Visual contrast:
  - **Ready** is a quiet label (light green fill, medium weight, check icon, no row tint).
  - Problems are bold labels with a dot: amber for Bus mismatch and the other issues, red for Needs guardian.
  - A problem row also gets a 3px left accent in the same color and a very light row tint (amber `#fffcf3`, red `#fff8f7`).
  - The `+N` badge is a white pill with a grey border. It is never clipped.
- **No horizontal scroll at 1280 (and 1024 and 1440).** Use `table-layout: fixed` with these Ops widths: # 40, Veteran / Guardian 232 (min 216), Bus 136, Group 72, Crew 80, Med Lvl 68, **Readiness takes the rest (min 168, about 290px at 1280)**. Chips that don't fit go into `+N` (see above), so the cell never overflows. This fixes the a7aaeae failure ("Vet Missing Mail +2" was 145px in a 136px column and scrolled the grid by 24px).
- **Names:** the veteran name and the guardian name (second line) are single-line, `min-width: 0`, ellipsized. The link is `flex: 0 1 auto`, not `1 1 auto` (the other a7aaeae fix), so action icons stay next to the name. Every truncated name gets an MUI `Tooltip` with the full name (dark `rgba(33,38,54,.95)`, 12px, placement top-start). Show the Tooltip only when the text is actually truncated (compare `scrollWidth` and `clientWidth`), and keep a `title`-style accessible name on the link either way.
- The Bus column keeps the main-grid pattern: one line for the veteran's bus and one for the guardian's, each with a color swatch. A mismatch shows two different colors.
- Other views (Caller, Medical, Apparel, Training, Mail Call) keep their columns. They get the same name truncation and tooltip. They keep their existing status cells; the single Readiness label is Ops only.

### 2. Mobile (below md, 390px): pair cards replace the table
- The Roster tab body becomes a list of **pair cards**, one per veteran + guardian pair. Phase 2's toolbar stays above the cards unchanged.
- Card layout, top to bottom:
  1. Veteran avatar (initials), name, and "Veteran · branch · war".
  2. **Mobile always collapses**: only the primary readiness chip plus a `+N` badge for the rest (for example `Vet Missing Mail +3`), because a 390px card has no horizontal room for several chips. Same order and strings as desktop.
  3. A dashed divider, then the guardian (avatar, name, "Guardian"). If there is none: "No guardian assigned" in red and an **Add Guardian** text button.
  4. Footer: **bus chip** (color swatch; a mismatch stacks both buses) and an **Edit** button. Buttons are at least 44px tall.
- Problem cards get a 4px left accent (amber or red). Ready cards have none.
- The result strip ("Showing X of N pairs · Clear") sits above the list, as in Phase 2.
- The Edit pair bottom sheet is the #364 sheet, shown in the mockup on the Ops view:
  - Header: "Edit pair · <view>" and the two names.
  - If the veteran and guardian buses differ, a bus-sync alert with a **Use veteran's bus** action.
  - Fields follow the active View: for Ops they are Bus, Seat, Flight group and Med level for the veteran, and Bus, Seat, Flight group and Crew for the guardian. Medical hides Edit entirely. Training with Guardians focus opens the guardian.
  - Sticky footer with **Cancel** and **Save**. Save writes only the changed fields. A partial failure keeps the sheet open (this is all PR #364 behavior).

### 3. How #364 gets to `main`
- #364 is stacked on #358's branch (`cursor/flight-details-tdd-340-330-d906`) and is not mergeable. Do **not** merge #358 first. Rebase #364's own commits (the mobile edit work, 7 files below) onto `main` after Phases 1 and 2 have merged, and drop everything that came from #358.
- #364's own files, to carry over:
  - `roster-mobile-edit-sheet.js`, `roster-edit-fields.js`
  - `flight-details-grid.js` and `roster-cell-renderers.js` hooks for the cards and Edit
  - `flight-details-mobile-roster-edit-362.test.js`, `flight-details-mobile-roster-views-362.test.js`, `roster-edit-fields.test.js`
- Expect conflicts in `flight-details-grid.js` (Phases 1 and 2 change its toolbar and sections) and in `page.test.js`. After the rebase, check the card list against the mockup, then run the #364 tests unchanged.
- Test changes still need Mark's approval before anything is edited.
- The deferred #364 polish stays out of this phase unless Mark says otherwise: checkbox inset, the toast covering the bottom fields, and the Medical summary on cards.

## Out of scope for Phase 3
- **Phase 4:** sticky header, pinned Veteran / Guardian column, bounded grid scroll, opaque header. Rows stay in normal page scroll and the name column scrolls with the table.
- **#215 issue-type chips** and their per-flight persistence (they rebase after Phase 2).
- Phase 1 and Phase 2 areas (header, tiles, tabs, toolbar, Filters).
- Changing which columns exist in any view.

## What to salvage from PR #358 (`cursor/flight-details-tdd-340-330-d906`, head 0728bd5)
| File | Use in Phase 3 |
|---|---|
| `src/components/main/flight/roster-readiness.js` | `getRosterReadiness` (priority and `+N`) and the `ReadinessLabel` ellipsis pattern. Restyle to the mockup's chips and keep its strings. |
| `src/components/main/flight/roster-touch-targets.js` | 44px target helper for the cards. |
| `src/lib/bus-display.js` | Bus color names and swatches for the Bus column, the bus chip and the sheet. |
| `src/components/main/flight/roster-cell-renderers.js` (the +18/−4 change) and `column-configs.js` | Ops column widths and renderer tweaks. Take only the Ops widths above. |
| `flight-details-grid.js` | Only the name-cell pieces (ellipsis, `flex: 0 1 auto`). Leave the sticky and pinned-column code for Phase 4. |
| `roster-column-widths.test.js`, `roster-bus-footprint.test.js`, `roster-cell-renderers-seat-layout.test.js` | Starting points for Ops width tests. Edit them to the widths above. Test changes need Mark's approval. |
| `sticky-scroll-table.test.js`, `data-table.js`, `roster-scroll-nav-height.test.js`, `main-nav-height.test.js` | **Not Phase 3.** Keep for Phase 4. |

## Done when
- At 1024, 1280 and 1440 the Ops grid has no horizontal scroll (measure `scrollWidth` against `clientWidth` of the grid in a real browser, since jsdom can't) and no label or `+N` badge is cut off.
- Hovering or focusing a truncated name shows its tooltip, and an untruncated name shows none.
- At 390px there is no table: pair cards only, every control at least 44px, no sideways page scroll.
- Edit, Add Guardian and the Edit pair sheet match #364's behavior on the Ops view.
- Readiness strings match #358 (Needs guardian, Bus mismatch) in the grid, the cards and the tests.
