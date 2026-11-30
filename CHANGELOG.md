# Changelog

All notable changes to Graph Explorer, grouped by date.

## 2026-11-30 — anticipatory UX, phase 1

- **Intent memory:** new `engine/intent.js` keeps a per-map, on-device record of opens, selections, edge hops, paths and settled searches. Node ids only, capped per bucket, ranked by frecency with a 14-day half life. Stored in the new `ge-intent-v1` and `ge-prefs-v1` keys; nothing goes into the URL or over the network.
- **Reopen last map:** a URL with no `?map` opens the map this device used last. A resume chip names what came back and offers Reset view; it clears on the first change.
- **Empty state fixes:** when filters match nothing, one-tap buttons bring the graph back. Fixes that keep the typed search come first, then by nodes restored. Each is undoable.
- **Activity memory controls:** the theme popover gains "Remember activity on this device" and "Clear saved activity". Turning memory off deletes every activity key (intent, per-map views, path history, last map) and stops writes.
- **Tests:** `tests/intent.test.mjs` (Node built-in runner, no npm) and two new browser-smoke steps.

## 2026-11-20 — review fixes

- **Escaping:** `esc()` now escapes `"` and `'` as well as `& < >`, so map-pack values can no longer break out of quoted attributes (legend, map selector, edge legend, inspector, theme editor).
- **Links:** inspector links go through the new `safeUrl()`; `javascript:`, `data:` and other non-web schemes are dropped (index and issues).
- **Theme editor:** layer colours are validated as `#rrggbb` and escaped before going into the colour inputs.
- **Validator:** a `null` or non-object entry in `nodes` or `edges` is reported as a validation error instead of throwing.
- **Unknown map:** the error no longer double-escapes the map id.
- **Bookmarks:** a saved view is tied to the presentation defaults it was saved under; when an author changes `initialFocusMode`, `initialLayer` or `showHeatmap`, the new defaults apply and the reader's selection and search are kept.
- **Layout:** the canvas always fills its row (`.main > .canvas { align-self: stretch }`), so embedding layouts no longer squash the map to a strip.
- **Direction:** new `presentation.defaults.rankdir` (`TB`, `BT`, `LR`, `RL`) for left-to-right maps.

## 2026-07-06
- Added explicit all-rights-reserved LICENSE.

## 2026-06-21
- Added D3 SRI integrity hash to `issues.html` to match `index.html`.

## 2026-04-16 – 2026-04-18
- Documented required Project Overview, Stack, and Key Decisions sections in `CLAUDE.md`.
- Added SRI integrity hashes and `crossorigin` attributes to the D3 and Dagre CDN scripts.
- Removed the deprecated `AGENTS.md` now that `CLAUDE.md` is canonical.

## 2026-03-26
- Deprecated `AGENTS.md`; added the `CLAUDE.md` issue tracker and a feature analysis doc.

## 2026-03-19 – 2026-03-21
- Added a full SEO head block (description, Open Graph, Twitter card, canonical URL).
- Wired the `aria-live` announce region to selection and filter state changes.
- Added `CLAUDE.md` with architecture constraints and conventions.
- Accessibility: skip link and mobile canvas sizing fixes.
- Resolved all 7 tracked bugs; compacted header and switched to a floating toolbar.
- Added clickable legend, detail drawer, coach overlay, and further a11y fixes.
- Shipped 5 new features: path UX, export, share, clustering, and a theme editor.
- Added 3 visual themes plus a theme manager.
- Fixed theme editor/detail drawer visibility when closed.
- Visual upgrade pass: depth, motion, typography, and interaction polish.
- Cross-project agent sweep: OG meta, accessibility, and performance fixes.
- Housekeeping: ignored local archives, tracked `docs/`.

## 2026-03-17 – 2026-03-18
- Added data quality overlays and empty-state handling.
- Fixed orphan nodes by connecting `build-guide` and `ops-guide` to `garden-os`.
- Added file-based map support and a PromptLab run-tree sample pack.
- Added sample map packs and the favicon asset.
- Added `AGENTS.md` project instructions.
- Added undo history for graph interactions.
- Added the standalone ecosystem issue tracker map (`issues.html`).

## 2026-03-16
- Initial commit: Graph Explorer v1.0.
- Completed light mode — fixed contrast across 8 element types.
- Added `metaFields` rendering and `prefers-reduced-motion` support.
