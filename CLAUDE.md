# Graph Explorer — Agent Instructions

> Static graph inspection and topology visualization tool. One viewer, many map packs.

## Project Overview

Static, zero-dependency graph topology visualization and inspection tool. Renders pluggable "map packs" using D3.js and Dagre. One viewer engine, many interchangeable datasets.

## Stack

- Single-file HTML application (`index.html`)
- D3.js 7.8.5 and Dagre 0.8.5 vendored under `assets/vendor/` (no npm, no build step)
- Browser-local persistence in six localStorage keys (see Persistence below)
- GitHub Pages deployment from `main`

## Key Decisions

- Dataset and presentation are decoupled JSON files. Visual styling does not live in topology data.
- All map packs validated against `engine/validate.js`. Errors block load, warnings allow.
- Map pack registry is `maps/manifest.json`. Fallback presentation is `maps/default-presentation.json`.
- PromptLab exports depend on `default-presentation.json`. Do not remove the fallback pattern.
- Accessibility: aria-live announcements on selection and filter changes.

## Architecture

- Zero backend — no server, no database, no API calls
- No npm and no build step; D3.js and Dagre are pinned local vendor assets, with no third-party runtime JS dependency
- Single-file HTML application (`index.html` embeds all CSS and JS)
- Dataset-presentation separation — topology data and visual styling are decoupled JSON files
- All map packs validated against `engine/validate.js` before load
- Persisted per browser in localStorage; nothing leaves the device

## Persistence

Six localStorage keys. All are browser-local, survive reloads, and are read
defensively — a blocked or full store degrades to defaults rather than
throwing. They are a compatibility surface: renaming one silently discards a
user's saved state.

| Key | Holds | Written by |
|---|---|---|
| `ge-map-states-v1` | Per-map bookmark of filters, selection, heatmap and path | `writeMapBookmark()` on every render |
| `ge-path-history-v1` | Last five path lookups, newest first | `recordPathHistory()` |
| `graph-explorer-theme` | Chosen theme id, one of the five in `THEME_ICONS` | the theme popover |
| `ge-onboarded-v1` | Whether the first-run coach has been dismissed | `showCoach()` |
| `ge-prefs-v1` | `rememberActivity`, `lastMapId`, `hintsSeen` | `engine/intent.js` `savePrefs()` |
| `ge-intent-v1` | Per-map frecency of opens, selections, edge hops, paths and settled searches (ids only, capped, 14-day half life) | `engine/intent.js` record functions |

**Activity memory.** "Remember activity on this device" in the theme popover
(default on) governs every activity key: `ge-intent-v1`, `ge-map-states-v1`,
`ge-path-history-v1` and `lastMapId`. Turning it off deletes them and stops
writes; "Clear saved activity" deletes them once. Theme and onboarding are
preferences and stay. Intent data never enters the URL; the CI gate fails if
`engine/intent.js` touches `location`, `history` or the network.

Zoom and filter state also round-trips through the URL, which is what the Share
button copies.

## Conventions

- Follow shared naming conventions: `30-shared-resources/shared-standards/NAMING_CONVENTIONS.md`
- CSS classes: kebab-case
- JS IDs: camelCase for JS-bound, kebab-case for anchors
- Constants: UPPER_SNAKE_CASE
- State classes: `.is-*` prefix

## Key References

| Domain | Canonical Source |
|---|---|
| Dataset schema | `engine/validate.js` (errors = block, warnings = allow) |
| Map pack registry | `maps/manifest.json` |
| Fallback presentation | `maps/default-presentation.json` |
| Authoring guide | `docs/how-to-build-a-map-pack.md` |
| Node contract | `id` (required), `label` (required), `type`, `layer`, `status`, `meta` |
| Edge contract | `from` (required), `to` (required), `type` |
| Naming standards | `30-shared-resources/shared-standards/NAMING_CONVENTIONS.md` |
| Intent memory | `engine/intent.js`; unit tests `node --test tests/*.test.mjs` (Node 22, no npm) |

## Deployment

- **Host:** GitHub Pages
- **Branch:** main
- **URL:** https://davehomeassist.github.io/graph-explorer/
- **Process:** `git push` triggers deploy

## What Not To Do

- Do not add a backend, database, or server requirement
- Do not introduce npm, package.json, or any build tooling
- Do not add runtime CDN dependencies for core graph rendering; keep versioned browser libraries vendored under `assets/vendor/`
- Do not modify `engine/validate.js` without updating all map packs that rely on the contract
- Do not add a map pack without registering it in `maps/manifest.json`
- Do not remove the fallback presentation pattern — PromptLab exports depend on `default-presentation.json`
- Do not break aria-live announcements — screen reader support is a tracked priority (P2)

## Documentation Maintenance

- **Issues**: Track in CLAUDE.md issue tracker table below. When project gets a `docs/UI_ISSUES_TABLE.html`, migrate there.
- **Session log**: Follow COMMS-1 through COMMS-7 in the canonical workspace contract. Resolve the live shared communications page and verify each authorized entry.

## Issue Tracker

| ID | Severity | Status | Title | Notes |
|----|----------|--------|-------|-------|
| 001 | P1 | fixed | Path finding does not validate that source/target nodes exist | Added nodeMap guard in findShortestPath |
| 002 | P1 | fixed | focusNode access crashes if node missing from nodeMap | Added null-check before .label access |
| 003 | P1 | fixed | historySuspend flag not reset on render error | Wrapped restoreStateSnapshot in try/finally |
| 004 | P1 | fixed | Empty dataset produces NaN layout dimensions | Added Number.isFinite guards on bounds |
| 005 | P2 | fixed | aria-live announce region exists but is never populated | Added announce() calls on selection and filter changes |
| 006 | P2 | fixed | Path mode does not invalidate when filter removes target node | render() now clears path when source/target filtered out |
| 007 | P2 | fixed | Detail panel overflow not constrained on mobile | Set max-height:50vh at 1100px breakpoint |
| GE-01 | P0 | fixed | Floating toolbar destroyed on every load; six features unreachable | Toolbar moved out of `#mapWrap`, which `showLoading()` overwrites |
| GE-02 | P0 | fixed | Every click in the document threw twice | Popover writes go through `hidePopover()` |
| GE-03 | P0 | fixed | `fitToView` multiplied the fit scale by 2.4; most nodes cropped | Multiplier removed; `MIN_ZOOM` shared with `zoom.scaleExtent` |
| GE-04 | P0 | fixed | First-run coach queried `#coachNext` before the overlay was appended | Lookup scoped to the overlay |
| GE-05 | P1 | fixed | Three of five themes rejected on read, breaking share links | `isKnownTheme()` backed by `THEME_ICONS` |
| GE-06 | P1 | fixed | Focus-mode buttons rebuilt every render, destroying keyboard focus | Built once per pack; render only syncs state |
| GE-07 | P1 | fixed | Horizontal overflow at 375px; drawer hid the whole graph | Grid items may shrink; drawer waits for a real selection |
| GE-08 | P1 | fixed | `issues.html` had no skip link and no route home | Both added |
| GE-09 | P1 | fixed | `meta.tags` was the one unescaped dataset value in the node template | Escaped |
| GE-10 | P2 | fixed | `esc()` applied inconsistently across nine interpolation sites | Sweep; `populateSelect` builds DOM, not markup |
| GE-11 | P2 | fixed | Closing the drawer dropped focus to `<body>` | `closeDetailDrawer()` returns focus; `aria-hidden` tracks state |
| GE-12 | P2 | fixed | Eighteen controls under 44x44; search and layer at 17px | Controls sized, 44px on coarse pointers |
| GE-13 | P2 | fixed | Every node was a tab stop, scaling with map size | Roving tabindex; arrows, Home and End move within the graph |
| GE-14 | P2 | fixed | Export anchor never appended, URL revoked too early, PNG background hardcoded | Appended, deferred revoke, live background, error paths |
| GE-15 | P2 | fixed | Blocked CDN left the page on "Loading…" forever | `boot()` names the missing library |
| GE-16 | P2 | fixed | Edge-legend SVGs surfaced as anonymous images | `aria-hidden` |
| GE-17 | P1 | fixed | Public graph packs exposed private workspace/project topology | Public manifest sample-only; private packs removed from current branch; standalone issue map synthetic |
| GE-18 | P1 | fixed | URL/bookmark state accepted stale layer/focus/path values | Validate against active pack and reject stale path state |
| GE-19 | P1 | fixed | Shared raw D3 camera transform was viewport-dependent | Share viewport dimensions and normalize camera translation; legacy links refit |
| GE-20 | P1 | fixed | No automated browser regression gate | GitHub Actions headless Chrome smoke gate covers both viewers, warnings, local libs, and private-path absence |
| GE-21 | P2 | fixed | Validation warnings were count-only | Warning badge is an accessible disclosure with escaped warning details |
| GE-22 | P1 | fixed | D3/Dagre CDN outage disabled rendering | D3 7.8.5 and Dagre 0.8.5 vendored locally |
| GE-23 | P2 | fixed | Neighbor focus resurrected nodes hidden by active filters | Neighbor focus now intersects current filtered result |
| GE-24 | P2 | fixed | Light theme helper/path text missed AA contrast | Light semantic text tokens darkened and smoke-tested |
| GE-25 | P2 | fixed | A bare URL always opened the first map, losing the reader's place | `lastMapId` in `ge-prefs-v1`; visible resume chip with Reset view |
| GE-26 | P2 | fixed | Empty filter state offered no way back | One-tap fixes; ones that keep the search first, then by nodes restored; undoable |
| GE-27 | P1 | fixed | No way to stop or clear browser-local activity storage | Remember activity toggle and Clear saved activity |
| GE-28 | P3 | open | `ge-path-history-v1` stores node labels in plain text | Store ids, resolve labels on read; keep the key name |
| GE-29 | P2 | open | Most `! grep` assertions in browser-smoke.yml never fail | `set -e` ignores negated commands; and `--dump-dom` includes script source, so "Required libraries failed to load" always matches. Rewrite as `if grep …; then exit 1; fi` against rendered markup |

## Session Log

[2026-11-30] [GraphExplorer] [feat] Anticipatory UX phase 1: `engine/intent.js`
(local frecency memory, opt out), reopen last map with resume chip, one-tap empty
state fixes, activity memory controls. GE-25..GE-27 fixed; GE-28, GE-29 logged.

[2026-09-17] [GraphExplorer] [fix] GE-01..GE-16 closed across four phases; see
`graph-explorer-feature-analysis-2026-09-17.md` for verified state.

[2026-03-18] [GraphExplorer] [docs] Add AGENTS baseline

## Status naming

Name work with one string everywhere (chat status title, session title, Notion
Status Check Runs "Human Name"):

`Project | 🚦 | Phase | Title → state, reason | MM-DD`

- 🚦: 🟢 complete and verified · 🟡 partial · 🔴 not started, blocked or failed · ⚪ unverifiable.
  Add ⏳ scheduled, 🙋 awaiting Dave or 🚧 blocked to 🟡/🔴/⚪, never to 🟢.
- Phase: Research, Design, Build, Audit or Scheduled. MM-DD: date of the latest light change.
- Every light change gets a new name: a `RENAME:` line in chat and the Notion row updated.
- Canonical source: https://github.com/DaveHomeAssist/skills/blob/master/status-naming.md
