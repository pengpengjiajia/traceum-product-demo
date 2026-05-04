# Review Findings Gate Standard

> Purpose: convert recurring review findings into executable release gates.
> Scope: local-day dates, iOS release lint, device checklist contracts, and structural hotspots.

## 1. Local-Day Date Integrity

- Runtime business dates must use `formatLocalDate(date)` or `getTodayDate()`.
- `src/` must not use `toISOString().split('T')[0]` or `toISOString().slice(0, 10)` to derive calendar days.
- Apple sync, FocusTimer, RetroactiveForm, streaks, cooldown windows, and default plan dates must all keep device-local day semantics.

## 2. Release Lint Gate

- `health:ios-release`, `health:android`, and `health:all` must begin with `npm run lint -- --quiet`.
- Known resolver false positives, such as `expo-blur`, must be handled in `eslint.config.js` instead of weakening release gates.

## 3. Device Checklist Contract

- `audit:device-checklist` is the source of truth for route inventory and device smoke coverage.
- `docs/active_feature_map.md`, `docs/README.md`, and readiness docs must stay aligned with the checklist.
- Profile inventory must explicitly include hidden-but-supported capabilities such as dark mode when scripts require them.

## 4. Structural Hotspot Budget

- `audit:structure` is the structural health gate.
- Files over the hard limit fail the gate; files near the report threshold should be treated as refactor candidates.
- `TidalTimelinePane.js` must stay under the hard threshold and keep heavy responsibilities in extracted parts.

## Required Evidence

- `npm run audit:review-findings`
- `npm run health:all`
