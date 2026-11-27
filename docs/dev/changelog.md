---
title: "Changelog"
group: dev
order: 40
summary: "Settings, extension storage and backend changes, with the reasoning behind them."
---
# Changelog

The version in `package.json` is still **0.1.5**; everything below is unreleased.

## Settings and extensions

### Temas y Extensiones replaces Appearance

Appearance was renamed to **Temas y Extensiones** and is now the single place
for both: the standalone Extensions entry was removed from the Settings nav.
It opens with a segmented control with two views instead of a plain heading:
**Temas** keeps the existing theme browser untouched, and **Extensiones**
mounts a shared `ExtensionBrowser`.

- The browser is a single component used by this tab: search, creator/source/sort filters and a card grid, following the same internal contract as the theme browser. No ids or labels are hardcoded; the two views come from a local registry and all strings come from the shared catalogs.
- Each card shows the extension's contributions (panels, buttons, and so on) where a theme shows its color swatches. Enabling is done with the original `ToggleSwitch` from the Extensions section, not by clicking the card; the context menu offers the same actions.
- The tools from the original Extensions section — folder picker/apply/reset and the file/interface icon theme lists — were extracted into a shared `ExtensionTools` module and placed below the browser in both views. Inside Appearance the section drops its fixed `height: 100%` for the extensions view, so the browser resolves its flex basis the same way as in the standalone section and the tools stay reachable. The icon lists are read again when the tab mounts, so data registered during boot is visible even when the section is opened later.
- Installing `.sef` moved into the filter toolbar as the last action, with the same button style and placement as "Restore base theme" in the theme view. VSIX installation, conversion and retranslation were removed from the app: no IPC channel, preload method, API type, UI action or catalog string remains.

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
