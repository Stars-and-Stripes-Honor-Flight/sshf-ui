# #340 Phase 4: Sticky column header and pinned Veteran / Guardian column

**Builds on:** Phase 1 (#330 page structure), Phase 2 (#340 part 1, toolbar), Phase 3 (#330 row scannability and mobile pair cards).
**Mockups (fictional Honor Flight #99, made-up people only):**
- `340-phase4-sticky-desktop.png`: desktop at 1280, two frames.
  - **Frame 1, Training view.** The grid is scrolled down to rows 14–18 (C–H) and scrolled sideways, so the Middle column has moved under the pinned column and Mobile is cut off at the pinned edge. The column header is solid and stays on top. Veteran / Guardian is pinned with a right-edge shadow. The vertical scrollbar is on the grid itself, and the horizontal scrollbar is at the bottom of the grid.
  - **Frame 2, Ops view.** The grid is scrolled down to rows 31–36. Row 32's Bus select is open, and its menu draws over the sticky header and the toolbar.
- `340-phase4-mobile.png`: the Roster tab at 390, scrolled partway down the pair cards. The whole page scrolls; there is no inner scroll area, no sticky table header and no pinned column.

> **Why two desktop frames:** the Training view is the only preset wider than 1280 (about 1284px of columns against about 958px of room). It has **no in-row select** (on `main`, Training cells are text fields and checkboxes). The Ops Bus column uses `BusSelector`, but Ops fits at 1280 and never scrolls sideways. So the layering rule is shown on Ops and the sideways scroll on Training, rather than inventing a select. The same layering rule covers every in-row menu or popover: Bus (Ops), Shirt and Jacket size (Apparel), and any future row actions menu.

## Desktop (md and up, 900px and wider)

### 1. Page chrome stays above the grid's scroll area
- The page header, summary tiles, Seats line, section tabs and roster toolbar (Phase 2) stay **above** the grid's scroll area. They are never inside it.
- **Exactly one vertical scroll container** for the rows: `data-scroll-container="true"`, `overflow: auto` on both axes.
- Height: `max-height: calc(100dvh - var(--MainNav-height) - <toolbar height> - 16px)`, with `min-height: 360px`.
  - When the roster has fewer rows, the grid is only as tall as its rows. It does not leave an empty gap.
- The page scrolls normally. The roster toolbar is `position: sticky; top: var(--MainNav-height)`, so once the header and tiles scroll away, the toolbar, the column header and the rows fill the screen. After that, only the grid body scrolls.
- **No wheel or keyboard interception.** Drop #358's `onWheel` / `onKeyDown` "nudge the page until the chrome sticks" handlers (`nudgePageScrollWhileChromeUnset`). Use native scroll chaining (`overscroll-behavior: auto`) instead: when the grid hits its top or bottom, the page carries on scrolling. That handler caused most of #358's scroll-trap and churn fixes (24f03d5, 6cbcb25).

### 2. Solid sticky column header
- MUI `<Table stickyHeader>` inside the scroll container. Every header cell gets `position: sticky; top: 0`.
- **Solid, opaque background**: `var(--mui-palette-background-level1)` in light mode (#F2F4F7 in the mockup) and the matching level in dark mode.
  - No transparency, `color-mix`, blur or 42% fills.
  - Body rows must never show through.
- Bottom edge: 1px divider plus a soft shadow (`0 2px 6px -2px rgba(16,24,40,.18)`) so the header reads as floating above the scrolled rows.
- Layering inside the grid: header cells `z-index: 3`, pinned header cells `z-index: 4` (the corner cell sits over both pinned body cells and the scrolling header).

### 3. Pinned Veteran / Guardian column (plus #)
- The # and Veteran / Guardian columns are `position: sticky; left: 0 / 40px`. Pinned body cells use `z-index: 2`.
- **Solid background on pinned cells**, including:
  - **hover**: `action.hover` is see-through, so pre-mix it into a solid color. #358 already does this with "Solid hover fill for pinned cells".
  - **issue row tints** (Phase 3's amber and red row backgrounds and the 3px left bar).
- **Right-edge shadow** on the last pinned cell (header and body): `box-shadow: 6px 0 8px -4px rgba(16,24,40,.18)` plus a 1px divider.
  - The shadow is always shown in the mockup. Optionally, show it only when `scrollLeft > 0`, as a nice-to-have.
- Pinned width comes from the Phase 3 widths: # 40 + Veteran / Guardian 232 = 272px.

### 4. Sideways scroll only when the view needs it
- Ops, Caller, Medical, Apparel and Mail Call fit at 1280 (Phase 3 rule: no horizontal scroll). Training (and any user-widened view) scrolls sideways **inside the grid**. The page never scrolls sideways.
- The horizontal scrollbar sits at the bottom of the grid's scroll area. It is not at the bottom of the page.

### 5. Menus and popovers draw above the sticky header
- Row selects (`BusSelector`, `ApparelShirtSizeSelect`, `ApparelJacketSizeSelect`) and any row menu use MUI's default **portal** (`Menu` / `Popover` / `Popper`, mounted on `document.body`, `z-index: 1300`). They are never `disablePortal` inside the scroll container, so:
  - the menu is not clipped by `overflow: auto`
  - it draws over the sticky header (3–4), the toolbar and the app bar
- MUI places the selected item over its field, so a menu opened near the top of the grid grows upward over the header. Frame 2 shows exactly that ("Bravo Red" selected on row 32, with None to Bravo Blue covering the header and toolbar).
- Tooltips (Phase 3's name tooltip and the readiness `+N` tooltip) also use the portal.

## Mobile (below md, under 900px)
- **No inner scroll container, no sticky table header, no pinned column.** The Roster tab is Phase 3's pair cards, and the **page** scrolls (`data-sticky="false"`).
- The app bar (MainNav) keeps its normal sticky behavior. Nothing else locks, because the cards have no table header to keep in view.
- No wheel or touch interception. iOS and Android momentum scrolling, pull-to-refresh and the browser's address-bar collapse all behave normally.
- Opening Edit pair uses Phase 3's bottom sheet. Its selects also use the portal.

## Salvage from #358 (`origin/pr-358`)
**Keep (after review):**
- In `flight-details-grid.js`:
  - the sticky header and pinned-cell plumbing: `PINNED_HEADER_Z_INDEX = 4`, `PINNED_BODY_Z_INDEX = 3` (Phase 4 lowers body cells to 2 so the header corner always wins), `PINNED_INDEX_LEFT_PX` / `PINNED_NAME_LEFT_PX` and `pinnedBodySx`
  - the solid pinned hover fill
  - `readMainNavHeightPx()` / `--MainNav-height` for the height math
  - the `stickyEnabled` desktop-only gate
- `region` labelled "Roster grid" with a single `data-scroll-container`.
- #358's opt-in sticky props on `DataTable` (`src/components/core/data-table.js`), plus all 4 tests in `sticky-scroll-table.test.js`, unchanged (see the decision below).

**Drop:**
- The `onWheel` / `onKeyDown` page-nudge handlers and `isStickyChromeStuck` / `nudgePageScrollWhileChromeUnset`.
- The sticky-chrome height measuring loop (`stickyChromeHeight`, `--FlightDetails-rosterStickyHeight`) beyond a single `ResizeObserver` on the toolbar.
- Any see-through header or pinned backgrounds.

**Decided (Mark, 2026-12-12): Option (a), keep opt-in sticky props on `DataTable` in Phase 4.**
- Phase 4 keeps #358's opt-in sticky props on the shared `DataTable` (`src/components/core/data-table.js`): one scroll container, opaque header surface, optional pinned identifier column, header z-index below portal menus, and `data-sticky="false"` below the mobile breakpoint. They are off by default, so no other screen changes behavior in Phase 4.
- All 4 tests in `src/components/core/__tests__/sticky-scroll-table.test.js` ship with Phase 4 and pass **unchanged**: the 3 `DataTable` contract tests plus the roster-grid scroll-contract test.
- Moving the other screens (Search, Waitlist, Activity Log, Application Review, History dialog) onto those props is the follow-up issue below. No test assertions change in this phase.

## Split out: #340 part 3, reusable sticky DataTable (new follow-up issue)
Not part of this phase. Proposed issue (draft, not filed):
- **Title:** "Reusable sticky-header DataTable for list screens (#340 follow-up)"
- **Scope:** move Search, Waitlist, Activity Log, Application Review and the History dialog onto the shared `DataTable` with the same contract:
  - one scroll container
  - solid sticky header
  - optional pinned identifier column
  - portal menus above the header
  - no sticky header or pinning on mobile
- **Acceptance:**
  - every listed screen passes the `sticky-scroll-table` contract
  - no screen intercepts wheel or keyboard scrolling
  - no page-level horizontal scroll at 1280
  - mobile views keep page scroll
- **Depends on:** Phase 4 merged. Phase 4 ships the opt-in sticky props on `DataTable` and its contract tests; the roster is the reference implementation, so this issue only switches the props on for each screen and adds per-screen tests.

## Acceptance checklist (Phase 4)
- [ ] At 1280, scrolling the roster keeps one solid column header on top. No row text shows through the header.
- [ ] In Training view, scrolling sideways keeps # and Veteran / Guardian pinned, with a visible right-edge shadow. Nothing overlaps or bleeds through.
- [ ] Exactly one vertical scroll container for the rows. The page and the grid never fight over the wheel, and the page carries on scrolling at the grid's ends.
- [ ] An open Bus, Shirt or Jacket menu draws above the sticky header and toolbar and is never clipped.
- [ ] At 390, the Roster tab scrolls as one page: no inner scroll, no sticky header, no pinned column.
- [ ] All 4 `sticky-scroll-table.test.js` tests (3 `DataTable` contract + 1 roster grid) pass unchanged, and `DataTable`'s sticky props are opt-in (off by default).
