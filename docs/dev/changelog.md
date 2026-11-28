---
title: "Changelog"
group: dev
order: 40
summary: "Settings, extension storage and backend changes, with the reasoning behind them."
---
# Changelog

The version in `package.json` is still **0.1.5**; everything below is unreleased.

## Settings and extensions

### Uninstalling invalidates the extension's cached panels

`ExtensionRegistry.unregister()` now emits a typed removal event with the panel
ids owned by the extension. The layout listens once (from `bootLayout()`) and
calls `forgetPanelModule()` only for those ids, clearing the resolved component,
the in-flight import and the preload queue entry. Reinstalling an extension with
the same panel id therefore imports the new bundle instead of reusing the old
component. Built-in and unrelated panels are untouched; no product ids appear
in the wiring.

### Vault rows expose an options menu

Each vault in the titlebar history shows a `⋯` button on hover/focus and opens
the same menu on right-click. Both use the shell's existing `IconButton` and
`ContextMenu` from `@ui`, the `more`/`trash` product icons and translated labels;
no menu or icon is hardcoded. The single destructive item forgets the vault
(removes it from the registry and, if it was active, closes the workspace and
reloads). The anchored-modal host ignores pointerdowns originating in a
`[role="menu"]` portal: otherwise it closed the popover in the capture phase
before the menu item's click could run, so the action never fired.

### Layout boots after the vault, with a single default panel

The layout used to hydrate at module-import time, before the vault's
`state.json` was available, so `readLayoutSlotsRaw()` always saw an empty cache
and `hydrateLayout()` fell back to `defaultRoots()` — an open leaf per slot.
The workspace showed four empty panels and ignored the saved layout.

`bootLayout()` is now called by the composition root after vault hydration, and
`hydrateLayout()` defaults to **all slots closed**. When a vault has no saved
layout, `installDefaultPanel()` opens only the panel of the topmost left
activity-bar button, in the slot that button declares, after extension
registration settles. No panel ids are hardcoded, and a saved layout is always
respected.

### The vault is the only data root

`localStorage` is now reserved for the vault registry (history + active path).
Every other persisted value — layout, locale, keymap, onboarding, telemetry,
active theme/icons, event state, timeline, performance flags and the extension
system's own settings — lives in `<vault>/.leand/state.json`, read and written
by main through `VAULT_IPC` and mirrored synchronously in the renderer.

The renderer's `window.localStorage` is replaced with that vault-backed
`Storage` before any extension loads, so legacy SEF bundles (Geoda · Pendientes,
Notas, Rutina, …) keep writing to the same API but their documents land inside
the vault. A one-time migration moves existing localStorage values into the
active vault and leaves the registry untouched.

On disk the vault is laid out as:

```
.leand/state.json                       shell state
.leand/extensions/installed/<id>/       installed .sef packages
.leand/extensions/data/globalStorage/   globalState + encrypted secrets
.leand/extensions/data/workspaceStorage/ workspaceState + settings
.leand/extensions/data/logs/            extension logs
```

`ExtensionStorage` now resolves its base directory from the active vault root
(the first `shell:set-roots` entry) and `safeStorage` is finally wired in, so
secrets are encrypted when the OS keyring is available.

Switching vaults reloads the window (as VS Code does when switching
workspaces). SEF bundles seed their caches during `activate()` and never see
the backing `localStorage` change, so without a reload they kept rendering the
previous vault's documents. `VaultGate` unmounts the panels while the switch is
in flight to prevent those stale caches from writing into the new vault.

### Vaults gate the workspace

Without an active vault the workspace shows no panels at all: `VaultGate`
replaces the activity bars and the panel layout with an empty state prompting
the user to choose a vault. `VaultGuard` shares the same condition (without the
empty state) and also hides the status bar and the titlebar hamburger menu, so
choosing a vault is the only available action; the vault widget stays visible.
Installed extensions are no longer loaded at boot
unless a vault is active, because they live inside the selected vault. Choosing
a vault now also points the extensions root at that folder and loads its
extensions. The extensions-folder picker was removed from Settings; the native
picker lives in the vault widget and in the empty state. The active vault is
persisted to `localStorage` so the gate and extension loading survive a restart.
Added the `vault` catalog area for the new strings.

### Vault widget in the titlebar

The folder selector from Scrakk Studio is now a titlebar widget in Leand, named
**Vault**: it shows the active folder name, navigates the recent folders with
‹ › and opens the native picker from the trailing `+`. The history and its keys
come from the original implementation; in this fork the chosen folder is
published as the extension root and the picker delegates to the existing
extensions IPC. Names, ids, storage keys and labels were renamed from
`workspace` to `vault` throughout the feature, including the `vault-changed`
event. The underlying Extension Host contract field `workspaceRoots` is
unchanged.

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
