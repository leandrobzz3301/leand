---
title: "Settings"
group: features
order: 140
summary: "The Settings area: how sections are registered and opened, and what every section controls."
---
# Settings

**Settings** is a registry-driven area: each section is a component registered
with nav metadata (id, label key, icon, optional parent) in
`features/settings/sections/index.ts`. Adding a section is creating its folder and
adding one entry —the shell does not change.

## Sections

| Id | Section | What it controls |
|---|---|---|
| `appearance` | Temas y Extensiones | Two views: the theme catalogue (color/light-dark, font fallback, filters) and the extension manager (folder, install `.sef`/`.vsix`, enable/disable, icon themes) |
| `shortcuts` | Shortcuts | Effective keybindings and keymap presets |
| `system` | System | Interface language (moved from Appearance) and hide-to-tray on close |

Toda la gestión de extensiones —instalar `.sef`, activar/desactivar y temas de
iconos— vive en **Temas y Extensiones** (Ajustes). No hay panel de Extensiones,
botón en la ActivityBar ni backend de tienda: se extirparon el panel, su botón,
su comando y el market/account, sin dejar entradas duplicadas.

## How it opens

```ts
import { openSettingsModal } from '@features/settings'

openSettingsModal()                    // Settings, default section
```

The VS Code command `workbench.action.openSettings` maps to Settings; a query
containing `@ext:` opens the **Temas y Extensiones** section.

## Persistence

Settings persist through `@services/storage` into the active vault's
`.leand/state.json` (keys still prefixed `leand:`); each section stores its own
slice, so switching vaults switches the whole set of preferences. Sections
subscribe to changes so the UI follows the active language and theme. The **System** section owns
`system.hideOnClose`; the renderer persists it and syncs it to the main process
over `settings:set-hide-on-close`, where `windows/tray.ts` provides the tray
icon and `windows/main-window.ts` turns `close` into `hide()` when enabled.
Without a tray icon the close interception is disabled, so the app can always
be quit.

## Limits

- There is **no settings search** across sections yet (VS Code has one).
- Settings are per-vault (`.leand/state.json`); no settings sync between vaults.

## Next steps

- [Panels & features](README.md) — the other areas.
- [Extensions](../extensions/README.md) — the Extensions section in depth.
- [Modes and permissions](../chat/permissions.md) — the Permissions section in depth.
