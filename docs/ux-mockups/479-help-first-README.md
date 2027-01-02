# Wingman Help-First UX Mockups (sshf-ui #479 & #489)

Mockups for pivoting **Wingman** to **help-first** using the new `sshf-api` 2.4.0 help endpoints (`POST /help/ask`, `GET /help/docs`, `GET /help/docs/:slug`, `GET /help/assets/:file`), while keeping **Find people** as an optional second mode for users with `features.interpret` + `records:read`.

All screens follow `docs/UI_STANDARDS.md` (desktop 1280×800 and mobile 390×844, Light and Dark Mode, 40px desktop / 44px mobile controls, 14px text, Inter font, Phosphor icons, PR #499 `primary.text` `#66a3ff` in dark mode, 100% fictional data).

## Screens

| # | Screen | Desktop (1280×800) | Mobile (390×844) | Dark Mode |
|---|---|---|---|---|
| 1 | **Help welcome** — greeting, help chips, `Help \| Find people` toggle, Help footer note over Flight Details | `479-help-01-welcome-desktop.png` | `479-help-01-welcome-mobile.png` | — |
| 2 | **Help answer** — 2-turn conversation with numbered steps, *From the guide* source link, *Go to Flights →* app shortcut, and desktop/mobile link-navigation annotation | `479-help-02-answer-desktop.png` | `479-help-02-answer-mobile.png` | `479-help-02-answer-desktop-dark.png`, `479-help-02-answer-mobile-dark.png` |
| 3 | **Help-only user (no mode switch) + `answered: false`** — user without `records:read` / `features.interpret`, showing unanswerable reply rendered as-is | `479-help-03-no-switch-unanswered-desktop.png` | `479-help-03-no-switch-unanswered-mobile.png` | — |
| 4 | **Find people mode** — toggle set to *Find people*, `Find` turn tag, existing PR #491 grouped result cards, search chips, Find footer note | `479-help-04-find-people-desktop.png` | `479-help-04-find-people-mobile.png` | — |
| 5 | **Error states** — 429 rate limit, 503 unavailable, and 400 validation (SSN) shown as assistant bubbles in conversation | `479-help-05-errors-desktop.png` | `479-help-05-errors-mobile.png` | — |
| 6 | **`/help` index (#489)** — 13 real topics from `GET /help/docs` in the normal app shell with topic filter | `479-help-06-help-index-desktop.png` | `479-help-06-help-index-mobile.png` | — |
| 7 | **`/help/flights-and-roster#training-check-in` (#489)** — reusable docs layout with desktop left TOC / mobile collapsible *On this page*, anchored section highlight, and inline Training Check-In figure | `479-help-07-help-chapter-desktop.png` | `479-help-07-help-chapter-mobile.png` | `479-help-07-help-chapter-desktop-dark.png`, `479-help-07-help-chapter-mobile-dark.png` |

## Existing Components Reused

- **`GridSegmentedToggle`** (`src/components/core/grid/grid-segmented-toggle.js`) — already used on Waitlist for Veterans/Guardians. Reuse directly (or wrap as `ModeToggle` with `fullWidthAll` so it spans 100% inside the 420px drawer at `md+`). Matches 40px/44px heights, `primary.main` light fill, and `#93c5fd` dark accent.
- **Wingman shell & bubbles** (`src/components/main/wingman/*`) — existing 420px persistent drawer, mobile bottom sheet, Aviator Eagle header/avatar, `wingmanAssistantCardSx`, `wingmanOutlinedChipSx`, and `WingmanGroupedResults`.
- **`(main)` App Shell** — existing dark navy sidebar, `MainNav` top bar with Wingman pill button, and MUI 6 `primary.text` (`#66a3ff` in dark mode from PR #499).

## Proposed New Reusable Components

| Component | Proposed Path | Key Props | Where Else It Applies |
|---|---|---|---|
| **`ModeToggle`** *(thin wrapper over `GridSegmentedToggle`)* | `src/components/core/mode-toggle.js` | `value: string`, `onChange(next)`, `options: { value, label, icon? }[]`, `ariaLabel: string`, `fullWidth?: boolean` | Any compact 2–3 way mode switch in drawers, side panels, or toolbars (Waitlist type switch, Flight view presets, Report format toggle). |
| **`AnswerSources`** | `src/components/main/wingman/answer-sources.js` | `sources: { slug, anchor, title, topicTitle }[]`, `heading?: string`, `onNavigate?: () => void` | Any AI or knowledge-base answer card that cites internal guide sections or policy docs. |
| **`AppLinkChips`** | `src/components/core/app-link-chips.js` | `links: { label, route }[]`, `onNavigate?: () => void`, `size?: 'sm' \| 'md'` | Wingman app shortcuts, Dashboard quick actions, empty-state recovery actions, and onboarding checklists. |
| **`DocsPageLayout`** | `src/components/core/docs-page-layout.js` | `title: string`, `subtitle?: string`, `breadcrumbs: { label, href? }[]`, `toc?: { anchor, title }[]`, `activeAnchor?: string`, `backHref?: string`, `backLabel?: string`, `children` | `/help` and `/help/[slug]` (#489), plus any future in-app reference pages (Release Notes, Role/Permissions Guide, Training SOPs). |
| **`OnThisPage`** | `src/components/core/on-this-page.js` | `sections: { anchor, title }[]`, `activeAnchor?: string`, `onSelect?(anchor)`, `variant?: 'rail' \| 'accordion'` | Desktop sticky TOC rail and mobile collapsible section jumper in `DocsPageLayout`, and long multi-section detail/settings pages. |

## Open Questions

### For Mark
1. **Sidebar vs. Profile menu for `/help`**: Steve's spec puts **Help** in the profile menu (and Wingman citations). Should **User Guide** also get a subtle link at the bottom of the left sidebar, or stay profile-menu only to keep the sidebar lean?
2. **Turn mode tags for Help-only users**: When a user doesn't have `Find people` access (Screen 3), the mockup hides the redundant `Help` tag on user bubbles. Confirm that feels cleaner than showing `Help` on every turn.
3. **`ModeToggle` dark-mode selected fill**: `GridSegmentedToggle` currently uses `#93c5fd` with dark text in dark mode (shown in Screen 2 dark). Confirm we should match Waitlist's `#93c5fd` fill rather than filled navy `#003e80`.
4. **Error-code badges**: Screen 5 shows small `429 · Rate limit` / `503 · Service unavailable` / `400 · Validation` pills inside the mockup so reviewers can tell the 3 states apart. In production, should we omit the HTTP status numbers and show only the plain-English message + warning icon? *(Recommended: omit HTTP codes in prod.)*

### For Steve
1. **Anchor slug mismatch in `04-flights-and-roster.md`**: The comment example cites `flights-and-roster#training-check-in` ("Training check-in"), while the actual Markdown file `sshf-api/docs/help/04-flights-and-roster.md` currently uses `{#training-view-the-check-in-queue}` ("Training view: the check-in queue"). Confirm which anchor `POST /help/ask` returns so UI tests match.
2. **Mode switch & history**: Confirm that switching from Help → Find people → Help keeps the last 3 completed *Help* turns in `history` (ignoring Find turns), and that **Clear conversation (+)** resets both modes' turns and history.
3. **`GET /help/docs` descriptions**: `GET /help/docs` currently returns `{ slug, title, order, sections }` without a 1-line topic `summary`/`description`. On the `/help` index cards (Screen 6), should we show section titles as a preview (e.g. first 3 section names) if `summary` isn't in the API response, or add an optional `summary` field?
