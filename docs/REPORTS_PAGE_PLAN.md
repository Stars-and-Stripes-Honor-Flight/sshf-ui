# Reports page and flight packet (#306)

Planning only. This PR adds no code, no schema sync, and no OpenAPI edit.
Implementation waits on the [open decisions](#open-decisions).

Backend contract is already on dev: sshf-api PR #186, [docs/REPORT_REGISTRY_PLAN.md](https://github.com/Stars-and-Stripes-Honor-Flight/sshf-api/blob/main/docs/REPORT_REGISTRY_PLAN.md). The UI prints that JSON. It does not recompute bus labels, conflict codes, branch codes, or med levels.

## Settled by the issue and the API

- `GET /reports` is the catalog (`id`, `title`, `params`). `GET /reports/{id}?flightId=` runs one report. `flightId` is the flight document `_id`, not the flight name. A completed flight still runs. Nobody on a colored bus is `200` with `sections: []`.
- Permission is `exports:read` (READ, WRITE, FULL). MEDICAL and REVIEW do not have it. No new permission.
- `flight-packet` sections, per bus that has people, in API order: Roster, Cell list, and Crew only when it has rows. Roster columns are Conflict, Branch, Seat, Med Level, Veteran Last, Veteran First, Guardian Last, Guardian First, `$` (blank tip), one blank column per stop label, Warning. Cell columns are Seat, Guardian Last, Guardian First, Cell number, Notes. Crew columns are Position, Last, First. `meta` carries `flightDate`, `flightName`, `bus`, `busLabel` (Alpha4 is `Alpha Green`), `company`, `color`, `stops`, `busCaptain`, and blank `busDriver` and `returnTime`. Rows use `kind` `pair` or `unpaired`. Report-level `warnings` are the cross-bus pairing banner. The same text is on the row `warning` cell.
- Stops are optional `stops.alpha` and `stops.bravo`: ordered labels, at most 10, 1–16 characters, `^[A-Za-z0-9 ./&'-]+$`. `$` is the tip column, not a stop. A PUT that omits `stops` keeps the stored lists. A PUT that sends `stops` replaces both arrays. `GET /flights` (the list) does not include `stops`. `PUT /flights/{id}` requires `flights:manage`.
- PDF library stays `@react-pdf/renderer` **4.1.6**. Do not bump it.
- Out of scope: Meal Needs, Email Addresses, Contact Sheet, Itinerary, the dashboard, search, AI, and recoloring buses on screens that already exist.

## Patterns to copy

| Need | Copy |
| --- | --- |
| Page chrome, flight select, loading, error, success | `src/app/(main)/exports/flight/page.js` |
| Flight list | `getFlightsSorted()` in `src/lib/flights.js`. Label with `formatFlightNameForDisplay`. The export page stores `flight.name`. This page must store `flight._id`. |
| Nav leaf and permission | `src/components/main/layout/config.js`, `NAV_LEAF_PERMISSION` and `ROUTE_PERMISSIONS` in `src/lib/auth/permissions.js`. `FullAccessGuard` reads `requiredPermissionForPath`. |
| CSV download | Anchor plus blob URL in `src/lib/exports.js`. Cell escaping from `src/lib/query-csv.js` (`escapeField`), not `flattenDoc`. |
| PDF | Split used by the guardian list (PR #272): a pure helper with no React, a document that only uses `Document` / `Page` / `View` / `Text`, and one module that statically imports `pdf()` (`guardian-list-pdf.js`). Landscape US Letter and Helvetica are already in `guardian-list-document.js`. Jest mocks `@react-pdf/renderer` the way `guardian-list-document.test.js` does. |
| Completed-flight lock | `src/app/(main)/flights/details/page.js`: `completed === true` or `'true'` disables writes (`readOnly` on the grid, disabled waitlist button). Print guardian list stays enabled. Reports stay enabled the same way. |
| Form validation | Hand schema in `src/schemas/flight.js`, wrapped beside `flightApiSchema`. The create form keeps its own inline schema and does not gain stops. |
| Toasts and API | Methods on `ApiClient` in `src/lib/api.js`, `toast` from `@/components/core/toaster`. No `fetch` from a page. |

There is no flight edit form today. Create is `FlightCreateForm` (`POST /flights`). Later edits of a flight document go through `api.updateFlight`, which nothing in the UI calls.

## What implementation adds

Sketch only. Layout and packaging choices are in the open decisions.

1. **Reports route.** `src/app/(main)/reports/page.js` at `/reports`, added to `paths.main`. Nav leaf gated by `exports:read`. `ROUTE_PERMISSIONS` gets a `/reports` prefix ahead of any shorter prefix that could swallow it (none does today). The page loads `GET /reports`, lists titles, and builds inputs from `params`. The only param today is `flightId`, rendered as the flight select above. Download PDF and Download CSV call `GET /reports/{id}` with that `_id`. Empty catalog, empty `sections`, in-flight requests, and errors use the export page's `Alert` and disabled buttons. `warnings` render as a warning `Alert` after a successful run. The page does not pass `flightName` to `/exports/*`.
2. **Client.** `api.listReports()` and `api.runReport(id, params)` on `ApiClient`. Query string is the report's declared params, one key each.
3. **Flight packet files.** A pure grouper (sections by `meta.bus`, roster then cell then crew), a CSV builder, `FlightPacketDocument`, and an opener modeled on `openGuardianListPdf`. PDF-only code stays in the opener module so Jest does not load `@react-pdf/renderer` except under the existing mock.
4. **Stops.** A stops editor that loads `GET /flights/{id}` (the detail payload has no `stops`) and saves with `api.updateFlight`, sending `_rev` and the rest of the document so a stops save cannot drop name, date, or capacity. Both arrays go in the body together. Validation matches the API limits above, including rejecting `$`. Empty lists are valid.
5. **Schema sync.** The first implementation PR that needs the new fields runs `npm run sync-schemas` against the dev API and commits `docs/openapi.json` plus `src/schemas/generated/`. Do not hand-edit either. `npm run check-openapi-drift` has to pass. `src/schemas/flight.js` may be stricter than the generated `Flight` schema. It must not rename fields.

### Paper worksheet compared with the PDF

The Nov 7 bus-captain sheet, as the API plan records it, is the target. The PDF is landscape. Each bus is its own packet: a roster, then a cell list. The crew section is a footer on the roster, after a visual gap between `kind: "pair"` and `kind: "unpaired"`. The API does not emit that gap.

Roster header, from `meta`: date (formatted from `YYYY-MM-DD`), bus captain, the labels Group and Color, and the words Roll call. Under that, a blank "Bus Driver Name:" line and a blank "Return time:" line. Roll call is the `$` column and then one empty checkbox per `stop_N`. Stop cells and the tip stay blank. The cell-list page header is the date and `busLabel` uppercased (`ALPHA GREEN` for Alpha4). Its columns are the cell section columns. `warnings` print once as a banner. The row `warning` cell still prints on that person.

Color names on screen and in the PDF come from `meta.busLabel` and `meta.color`. Bus 1–5 are Red, White, Blue, Green, Gold. Medical Team is the stored crew position `Medical Team` in the footer, not a separate person type.

## Tests

Runner is Jest and React Testing Library (`npm test`). Not Vitest. Colocate `__tests__/<name>.test.js`. Mock `@/lib/api`, `next/navigation`, `@/components/core/toaster`, and `@react-pdf/renderer`. Write the tests first and confirm they fail because the module or the route is missing. Main on 29 Nov 2026 has **879** `test` / `it` calls. The Jest total only goes up. Expect on the order of **40–60** new cases across the two implementation PRs below. Do not delete or loosen a current assertion.

Write pure helpers first, then the page.

Stops PR, before the editor:

- Schema: 10 labels pass, 11 fails, 16 characters pass, 17 fails, `$` fails, blank fails, duplicates pass, trim, both arrays required when `stops` is present, omitted `stops` stays optional for a document that is otherwise valid.
- Details page: editor hidden without `flights:manage`. Fields disabled when `completed` is `true` and when it is `'true'`. Save calls `updateFlight` with both lists, the current `_rev`, and the existing name, date, and capacity. Add, remove, and move keep order. A failed save toasts and leaves the fields as entered.

Reports PR, before the page:

- `requiredPermissionForPath('/reports')` is `exports:read`. A READ user sees the nav leaf. A REVIEW-only user does not, and `FullAccessGuard` blocks the route. Settings stays visible.
- CSV builder: one string per section, header row from `columns[].label`, cells from column ids, no `kind`, no `meta`. The `warning` column is included. Commas and quotes are escaped. `$` is a header.
- PDF view-model: buses stay in response order. Paired rows, then the gap marker, then unpaired, then crew. Header fields are copied from `meta`, not recomputed. Empty `sections` produce no pages. A cross-bus string appears once in the banner source.
- Document test under the guardian-list Jest mock: landscape `LETTER`, roster page then cell page per bus, crew text on the roster page, blank driver and return-time lines, warning banner, uppercased bus label on the cell page.
- Page: catalog titles come from `listReports`. The flight option value is `_id`. Download calls `runReport('flight-packet', { flightId })` and does not call an `/exports/` method. Warnings show in an alert. `sections: []` shows an info alert and does not download. A thrown error shows the error alert. Buttons disable while the request is in flight.

Manual check before the reports PR merges: one dev flight with `stops.alpha` set, an Alpha4 pair, one unpaired guardian, one Medical Team guardian, and one guardian on a different bus. Compare the PDF with the worksheet list above (color label, stop headers, blank driver, blank roll-call cells, crew footer, warning banner). CSV opens with those headers.

## Phasing and version

See decision 7. `package.json` is `2.1.0`. The latest GitHub release is `v2.0.0` (2026-11-18). `getUiVersion` reads `package.json` only. No second version file.

## Open decisions

1. **On-screen preview.** Recommend no roster grid. The issue asks for Download PDF and Download CSV. After a successful run, show `warnings` in an `Alert` and download. `sections: []` is an info alert and no file. A generic table can wait until a second report needs to be read on screen.

2. **CSV: one file or one per section.** The issue says one CSV per section (roster, cell list). The API also returns a crew section. Recommend one file per section that is actually present, including crew, using the anchor download in `src/lib/exports.js`. Filenames `{flightName}-{busLabel}-{section id}.csv`. No zip dependency. Header row is `columns[].label`. Do not write `kind` or `meta`. One combined workbook is a later report, not this one. If the browser blocks the second download, the manual check records that and we revisit. Do not add a zip library in the first implementation.

3. **Where Alpha and Bravo stops are edited.** There is no flight edit form. Recommend a Stops card on the flight details page, shown only when `can(flights:manage)`. Two ordered lists, one text field per label, with add, remove, and move. Cap 10 fields. Not a comma-separated box: order is the column index, and labels may contain spaces. Disabled when the flight is completed, using the same `true` / `'true'` check as the roster. Create flight stays without stops. The API stores `{ alpha: [], bravo: [] }` when the field is omitted. Do not build an editor for name, date, or capacity in this issue.

4. **Nav placement.** Recommend a new group **Reports** after Exports, icon key `file` (already in `nav-icons.js`), one leaf **Reports** at `/reports`, `exports:read`. Do not add it under Exports. Those three pages download server CSV by flight name. This page runs `/reports/{id}` by document id. READ users see it. REVIEW and MEDICAL do not.

5. **Generic rendering versus flight-packet rendering.** Recommend one page driven by the catalog. `flightId` is the only param control. A report id of `flight-packet` gets the PDF opener and the per-section CSV builder. Any other id the catalog returns later gets the same generic CSV (columns and rows only) and no PDF until its own issue. A param name other than `flightId` disables Download and says this report cannot be run from the page yet. Do not build Meal Needs or Email Addresses.

6. **PDF fonts, color, and page breaks.** Recommend staying on Helvetica and Helvetica-Bold, landscape US Letter, same as the guardian list. No new font files. Treat `meta.color` as a small header swatch, not a full-page fill: Red `#C8102E`, White `#FFFFFF` with a black border, Blue `#0033A0`, Green `#00843D`, Gold `#C4A35A`. Each bus starts a new page. The roster may flow onto extra pages with the header repeated. The cell list is the next page. The crew footer sits on the last roster page of that bus, after the unpaired rows. Column widths and the checkbox drawing wait until the manual PDF check. Shrink below the guardian list's 8pt only if a 10-stop roster overflows Letter. Do not switch to tabloid unless that check fails.

7. **Split PRs, and the 2.1.0 version.** Recommend two implementation PRs after this plan, both inside unreleased `2.1.0`. No version bump.
   - First: `npm run sync-schemas`, then the stops card and its tests. Roll-call columns are empty until stops can be saved. Generated report schemas may land here unused.
   - Second: Reports page, API methods, PDF, CSV, and their tests.
   Do not combine them. The stops card is usable without the packet, and the packet PR should not also be the schema-sync review.
