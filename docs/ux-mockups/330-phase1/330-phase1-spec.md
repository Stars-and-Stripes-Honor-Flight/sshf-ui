# #330 Phase 1: Flight Details page structure (developer spec)

Refs #330. This is phase 1 of the #358 rethink. Mark approved options 1A (3 tabs), 2A (4 KPI tiles) and 3A (grouped header actions), with one tweak: Veterans and Guardians show plain counts and one shared capacity line, because `main` has a single `flight.capacity`.
Mockups (fictional data): `330-phase1-roster-desktop.png`, `330-phase1-roster-mobile.png`, `330-phase1-tabs-desktop.png`, `330-phase1-tabs-mobile.png`.
Baseline: `origin/main` `src/app/(main)/flights/details/page.js` (1,289 lines).

## In scope

### 1. Header and flight actions
- Keep the breadcrumb (`Flights / <flight name>`). The title row has the flight name and the Active/Completed chip. Under it is one line: `<ddd, MMM D, YYYY> · <route> · <N buses>`, which replaces "Flight on … • Capacity: …".
- **Desktop (md and up):** one action group, right-aligned, in this order: **Print guardian list** (the existing `GuardianListPrintButton`), **Flight packet** (`FlightPacketPrintButton`, only with `EXPORTS_READ`), **Export ▾** (`FlightExportMenu`, only with `EXPORTS_READ`), and **Complete Flight** (only with manage-flights and when the flight is not completed). Buttons are outlined, 40px tall, and use Phosphor icons (`Printer`, `FileText`, `Export`, `CheckSquare`).
- Print guardian list and Flight packet **move out of the roster section**. They must not appear twice.
- **The Complete Flight disabled reason is visible.** Show a caption under the action group (with an `Info` icon) and link it to the button with `aria-describedby`. Today it is screen-reader-only plus a tooltip. Copy:
  - before the flight date: "Available after the flight date (<MMM D, YYYY>)."
  - missing or invalid date: keep the existing `completeFlightDateHelp` strings
  - Stops have unsaved changes: "Save or discard your Stops changes first."
- **Mobile (below md):** a 44×44 `⋯` IconButton (`DotsThree`, `aria-label="Flight actions"`) sits right of the title. It opens an MUI `Menu` with Print guardian list, Flight packet, Export flight data…, a divider, then Complete Flight. When Complete Flight is disabled, its item shows the reason as a second line. Menu items are at least 48px tall.
  - Export from the menu can open the existing export flow (a menu or dialog). It must not nest a menu inside the menu.

### 2. Four KPI tiles plus a shared capacity line (replaces the Seat Availability card)
| Tile | Value | Caption | Style |
|---|---|---|---|
| Veterans | count of veterans on the flight (plain number, no "/ capacity") | "veterans on flight" | neutral, primary number |
| Guardians | count of guardians on the flight (plain number) | "guardians on flight" | neutral |
| Bus Mismatches | pairs whose veteran and guardian buses differ (same logic as the Fix Bus Mismatches dialog) | "pairs on different buses" | warning tint when > 0, neutral at 0 |
| Unpaired | veterans with no guardian | "veterans need a guardian" | error tint when > 0, neutral at 0 |
- Desktop: 4 across (a CSS grid with 12px gap). Mobile: 2×2 (8px gap). The tiles come before the tabs at every width.
- Labels: Inter 13.5px, weight 600. Numbers: 28px desktop, 22px mobile, weight 700.
- **Shared capacity line** directly under the tiles (16px below on desktop, 12px on mobile): `Seats` label with a Phosphor `Airplane` icon, a slim 6px progress bar, and right-aligned text `160 / 170 filled · 10 open`. It uses the same numbers as today's Seat Availability card: filled = total participants (veterans + guardians), capacity = `flight.capacity`, open = capacity − filled. Bar color is the existing rule (error under 50%, warning under 85%, success otherwise). "N open" is green above 0 and red at 0. The caption is plain text so screen readers read "160 of 170 seats filled, 10 open"; give the bar `role="progressbar"` with `aria-valuenow/min/max`.
- No per-type capacity is shown or assumed.
- Replace the Seat Availability card with the capacity line above. Remove the roster section's 4 count cards (Pairs on flight / OK / Issues / Filtered). Keep a plain text line in the roster card: "Showing all N pairs", or "Showing X of N pairs" when a filter is active. This is the only roster-area change. Have Mark confirm it during review.

### 3. Three tabs
- MUI `Tabs` named "Flight details sections": **Roster** (count badge), **Assignments & Bus Check** (warning badge with the mismatch count, hidden at 0), **Stops & Stats**. Roster is the default tab.
- Mobile: `variant="scrollable"` with scroll buttons. At 390px the third tab is reached by scrolling, as shown in the mockup.
- Accessibility (carry over from #358's `flight-details-sections-330.test.js`):
  - each tab has `aria-controls`
  - each panel has `role="tabpanel"` and `aria-labelledby`
  - **inactive panels stay mounted** but are `hidden`/`inert`, so roster filter state, the Stops dirty state and dialogs survive tab switches
- Contents:
  - **Roster:** the existing roster section from `main`, unchanged (see Out of scope), minus Print/Packet (moved to the header) and Fix Bus Mismatches (moved to the next tab).
  - **Assignments & Bus Check:** the existing Assignments card (Veterans Assigned, Guardians Assigned, Confirmed, Remaining Capacity, plus **Add Veterans from Waitlist** and its dialog). Also a **Bus Check** card that lists the mismatched pairs (veteran, veteran bus, guardian, guardian bus) with **Fix Bus Mismatches** (opens the existing dialog). Show an empty state when there are no mismatches.
  - **Stops & Stats:** the existing `FlightStopsCard` (Alpha and Bravo plane lists, Save stops) and `FlightStatsSection` (Flight, Tour and Bus breakdowns). Desktop: the 3 breakdown tables sit side by side. Mobile: they stack.
- Optional: selecting the Bus Mismatches tile switches to Assignments & Bus Check (#358 had `onSelectAssignmentsTab`).
- Optional: persist the active tab in the URL (`?tab=`) so reloads and back navigation keep it.

### 4. Split `page.js`
The page keeps data loading and state. The presentation moves into:
- `flight-details-header.js`: title, meta line, action group, mobile ⋯ menu, Complete Flight caption
- `flight-details-summary.js`: the 4 tiles
- `flight-details-layout.js`: tabs and panels (mounted, hidden/inert)
- `flight-assignments-panel.js`: Assignments card, Bus Check card, and the Waitlist and Fix Bus dialogs
- `flight-stops-stats-panel.js`: wraps `FlightStopsCard` and `FlightStatsSection`
- the roster section, extracted as-is (for example `flight-roster-section.js`) without behavior changes

## Out of scope for Phase 1
- **The roster toolbar and grid stay exactly as on `main`:** Columns, Sort by, Reset filters, all filters (Search, Status, No guardian, Bus, Passengers, Crew, Plane, Callers, view-specific), `FlightDetailsGrid`, filter persistence, and the sideways-scrolling table on mobile.
- Phase 2 (#340 §1): toolbar declutter (View switcher, Issues | All, Filters popover / bottom sheet, removable chips). #363 (#215 issue-type chips) rebases after this.
- Phase 3 (#330 rows): one readiness label with "+N", name tooltips, mobile pair cards (via #364 rebased onto `main`).
- Phase 4 (#340 §2): sticky header, pinned name column, bounded grid scroll. The reusable DataTable rollout (#340 §3) becomes a separate issue.
- Unrelated #358 extras ship separately, not in this PR: the `--MainNav-height` and wheel handler changes, the core `data-table.js` changes, and the bus-footprint and seat-placeholder tweaks.

## What to salvage from PR #358 (`cursor/flight-details-tdd-340-330-d906`, head 0728bd5)
| File | Use in Phase 1 |
|---|---|
| `src/components/main/flight/flight-details-summary.js` | Starting point for the tiles (`countFlightSummaryMetrics`, the Bus mismatches metric, `onSelectAssignmentsTab`). Restyle to the 2A tiles and add captions. |
| `src/components/main/flight/flight-details-layout.js` | Tabs and mounted-but-inert panels. Change to 3 tabs and drop the roster toolbar pieces. |
| `src/app/(main)/flights/details/__tests__/flight-details-sections-330.test.js` | Tab and panel a11y contract. Update it to 3 tabs and the new tab names. |
| `src/app/(main)/flights/details/__tests__/complete-flight-caption.test.js` and the `complete-flight.test.js` tweak | Visible disabled reason with `aria-describedby`. |
| `src/app/(main)/flights/details/__tests__/breadcrumb-323.test.js` and commit 0728bd5 | Breadcrumb loading fix. Could also land on its own. |
| `src/components/main/flight/flight-export-menu.js`, `guardian-list-print-dialog.js`, `src/components/main/reports/flight-packet-print-button.js` | Header placement and modal print dialog changes. Review each diff and take only what the header needs. |
| `src/app/(main)/flights/details/test-fixtures/roster-screen-fixture.js` | Fictional fixture data for the page tests. |
| `roster-toolbar.js`, `roster-filters-dialog.js`, `roster-result-strip.js`, `roster-readiness.js`, `roster-touch-targets.js`, `bus-display.js`, `sticky-scroll-table.test.js`, `data-table.js` | **Not Phase 1.** Keep them for Phases 2–4. |

## Done when
- The desktop 1280 and mobile 390 builds match the 4 Phase 1 mockups: no sideways page scroll at 390, and nothing clipped in the header or tiles.
- Every existing flow still works: Complete Flight, Add Veterans from Waitlist, Fix Bus Mismatches, Save stops, both print flows, Export, and roster editing and filtering.
- Each action appears once at each width. Inactive tab panels are not reachable by keyboard.
- Existing roster tests pass unchanged. New or changed tests: tabs, tiles, header actions, mobile ⋯ menu, Complete Flight caption.
