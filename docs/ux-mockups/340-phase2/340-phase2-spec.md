# #340 Phase 2: Roster toolbar declutter (developer spec)

Refs #340 (part 1: toolbar, filters, chips). Follows Phase 1 (#330 page structure, see `../phase1/330-phase1-spec.md`).
Mockups (fictional data, Honor Flight #99): `340-phase2-roster-desktop.png`, `340-phase2-filters-desktop.png`, `340-phase2-roster-mobile.png` (left: Roster tab, right: Filters bottom sheet).
Baseline: Phase 1 layout (header actions, 4 tiles + capacity line, 3 tabs). Only the roster section's controls change.

## In scope

### Desktop (md and up): two fixed rows, then chips
All controls are 40px tall, with 10px between rows and 10px between controls, and they use one border token and the theme radius (8px).
- **Row 1:** `View` label, then a View segmented control (`ToggleButtonGroup`): **Ops | Caller | Medical | Apparel | Training | Mail Call** (the six presets on `main`; selected = primary fill). Next to it is the `Issues | All` segmented control with counts (`Issues 7`, `All 82`). **Sort by** sits at the far right as a select, with the `main` sort options kept (Veteran name A–Z, Guardian last name A–Z, Bus, Assignment, Flight group, Med Exp., Status, Seat).
- **Row 2:** Search (flex 1, full placeholder "Search name, phone…"), **Bus** select (160px, "All Buses"), and a **Filters (n)** button. `n` is the number of active secondary filters and it shows in a badge. The button gets a primary outline and tint when n > 0.
- **Chips row** (always rendered, so nothing jumps when it fills or empties): one removable chip per active filter (`No guardian ×`, `Plane: Alpha ×`, and also Bus, Crew, Caller, Status, Passengers, and view-specific ones), then a `Clear all` link. At the right: `Showing X of N pairs` when any filter is active. With no filters, the chips are hidden, the text becomes `Showing all N pairs`, and `Clear all` is hidden. Keep the row's height reserved (minHeight 42px) so the table never shifts.
- **The toolbar does not change height or position when the View changes.** View-specific controls live only in the Filters popover (below), never on the toolbar.
- **Filters popover** (MUI `Popover`, 392px wide, anchored to the Filters button, right-aligned):
  - Header: `Filters` and "N active · applied as you choose".
  - View-specific section first, only when the current View has one: **Training** gets Training type and Guardians focus, **Mail Call** gets Missing mail only. Other views show no such section.
  - **All views** section, in a 2-column grid: Status, Passengers, Crew, Plane, Caller (full width). Below that is the **No guardian** checkbox.
  - **Instant apply:** every change applies as soon as it's made, with no Apply or Cancel. The footer has `Reset` (clears every secondary filter and does not touch View, Issues | All, Search, Bus or Sort) and `Done` (closes). Esc and clicking outside also close it. Focus returns to the Filters button.
- The roster table below is unchanged from `main` (same columns, rows and stacked name cells).

### Mobile (below md)
Controls stack in one card at the top of the Roster tab. All controls are 44px tall:
1. **View** is a select (not a segmented control, which would be clipped at 390px).
2. `Issues | All` is a full-width segmented control with counts.
3. Search is full width.
4. **Bus** select (flex) and **Filters (n)** button on one row.
5. Active filter chips wrap under that row, then `Showing X of N pairs · Clear`. (No separate "Clear all" link on mobile.)
- **Sort moves into the Filters sheet** on mobile, as the first field. There's no Sort control on the toolbar.
- **Filters bottom sheet** (MUI `Drawer anchor="bottom"` or `SwipeableDrawer`, rounded top corners, scrim, grab handle):
  - Sticky header: `Filters`, "N active", and a close ✕ (44px target).
  - Scrollable body: Sort by, Status | Crew, Plane | Caller, Passengers, No guardian checkbox. The view-specific section goes first when it applies. The body scrolls if it is taller than the sheet (max-height 85dvh).
  - Sticky footer: `Reset` (outlined) and a primary `Show N pairs` button, where N is the live result count. It closes the sheet.
  - Changes apply instantly behind the scrim, as on desktop.

### Behavior
- Filters, Issues | All, View and Sort persist per flight through the existing roster-controls storage (`flight-roster-controls-storage.js`). Do not add new storage keys beyond what the controls need.
- Toolbar controls get visible accessible names: the group is named "Roster toolbar", the View and Issues | All groups are `role="group"` with `aria-label`, and the Filters button names the count ("Filters, 2 active").
- Chip remove buttons are named "Remove filter Plane: Alpha". Chips remove one filter immediately.
- Bus colour names are used in the Bus select, as on `main` ("Alpha Green").

## Out of scope for Phase 2
- **Phase 3:** one readiness label per row with "+N", name tooltips, mobile pair cards (via #364 rebased onto `main`). The table and its sideways scroll on mobile stay as on `main`.
- **Phase 4:** sticky header, pinned name column, bounded grid scroll, and reuse of the table on other screens (the latter becomes a separate issue).
- **#215 issue-type chips** (`Vet Not Confirmed (41)`, `+N more`, per-flight persistence). #363 rebases onto `main` after Phase 2 and adds its chip row inside the reserved chips row. Do not build chip counts or a second No guardian control here.
- No changes to Phase 1 areas (header, tiles, tabs, other tab panels).

## What to salvage from PR #358 (`cursor/flight-details-tdd-340-330-d906`, head 0728bd5)
| File | Use in Phase 2 |
|---|---|
| `src/components/main/flight/roster-toolbar.js` | Base for the two-row toolbar, View control and Bus select. Add the Sort select back (#358 removed it) and use the six `main` presets. |
| `src/components/main/flight/roster-filters-dialog.js` | Base for the Filters popover (desktop) and bottom sheet (mobile). Keep instant apply and the mobile `Show N` close button. Add Sort to the mobile sheet, a Reset and Done footer on desktop, and the view-specific section. |
| `src/components/main/flight/roster-result-strip.js` | Base for the chips row and `Showing X of N` strip (including the `Clear` behavior). Make the No guardian chip a normal removable chip, as the mockup shows. |
| `src/components/main/flight/roster-touch-targets.js` | 44px mobile target helper. |
| `src/app/(main)/flights/details/__tests__/flight-details-roster-toolbar-340.test.js` and `test-fixtures/roster-screen-fixture.js` / `style-contract.js` | Starting point for tests. Needs edits: add Sort, use six presets, remove the "no Sort" assertions, drop `Remove filter No guardian` exclusions to match the chip in the mockup. Test changes need Mark's approval. |
| `src/lib/bus-display.js` | Bus colour names. |
| `roster-readiness.js`, `sticky-scroll-table.test.js`, `data-table.js`, `roster-scroll-nav-height.test.js`, `main-nav-height.test.js` | **Not Phase 2.** Keep them for Phases 3–4. |

## Done when
- Desktop 1280 and mobile 390 builds match the 3 Phase 2 mockups, and the toolbar's height and position are identical in every View (check in a real browser at 1024, 1280 and 1440, and 390).
- No horizontal scroll in the toolbar at any width from 390 to 1440.
- Every filter that exists on `main` is still reachable (Search, Status, No guardian, Bus, Passengers, Crew, Plane, Callers, Training type, Guardians focus, Missing mail only), and Sort keeps all its options.
- Filters persist per flight as they do today.
