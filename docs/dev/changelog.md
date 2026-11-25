---
title: "Changelog"
group: dev
order: 40
summary: "Settings, extension storage and backend changes, with the reasoning behind them."
---
# Changelog

The version in `package.json` is still **0.1.5**; everything below is unreleased.

## Settings and extensions

### System section

A fourth Settings section sits alongside Appearance, Shortcuts and Extensions.

- The interface language picker moved here from Appearance.
- Closing the window can now hide the app in the tray instead of quitting it. The main process owns the preference and keeps a tray icon with Show and Quit. If the icon cannot be created, closing behaves normally.
- Sections are registered through the same registry helper as the others; no ids or labels are hardcoded in the modal.

### Extensions folder

The Extensions section starts with a single row: the current folder, two inline icons (reset and folder picker) and an Apply button.

- The folder picker is a native directory dialog; cancelling leaves everything untouched.
- The root lives in one main-process module, with the default derived from Electron's userData. Earlier copies of the same path in five modules were removed so an override applies everywhere.
- Apply and Reset reload the renderer's extension registry, so the list follows the selected folder instead of the one loaded at boot.

### Theme browser

- Removed the duplicated hint and the "active extension theme" line.
- Restore default theme moved next to the filters.
- The browser fills the section and scrolls its cards; font and fallback options stay below it, always visible.

### Backend

The desktop client now defaults to a different Supabase project. The missing base schema was rebuilt so the partial migrations in `docs/backend/` could be applied, leaving the market, profile and consent flows in place. No secret credentials are stored in the client; environment overrides remain supported.

### Verification

- `npm run typecheck` and `npm run build` pass.
- `npm test`: 82 files, 777 passed, 1 skipped.
- `npm run i18n -- --check`: no missing keys.
