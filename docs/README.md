---
title: "Documentation"
group: start
order: 10
summary: "Map of the Leand Shell documentation."
---
# Leand Shell documentation

Leand Shell is a fork of **Scrakk Studio** (<https://scrakk.art>), rebranded and
with the IDE removed at the root. The core provides only infrastructure; every
visible feature is an extension. See [`NOTICE`](../NOTICE) for the attribution
and the list of changes.

## Start here

| Doc | What it covers |
|---|---|
| [Shell contract](shell/contract.md) | What the shell offers and what it deliberately does not |
| [Your first extension](../extensions/getting-started/your-first-extension.md) | Build a `.sef` that contributes a panel |
| [Panels](../extensions/guides/panels.md) | `contributes.panels` |
| [Activity bar](../extensions/guides/activity-bar.md) | `contributes.activityBar` |
| [Views](../extensions/guides/views.md) | Webviews and trees |
| [Events](../extensions/guides/events.md) | The generic event bus |
| [Permissions](../extensions/guides/permissions.md) | Deny-by-default jail |

## Reference

| Doc | What it covers |
|---|---|
| [Manifest](../extensions/reference/manifest.md) | SEF manifest fields |
| [Contributions](../extensions/reference/contributes.md) | All supported `contributes` kinds |
| [API](../extensions/reference/api.md) | `ctx.api` — the shell primitives |
| [Builtin extensions](../extensions/reference/builtin.md) | Bundled themes and icons |
| [CLI](../extensions/reference/cli.md) | `sef create/build/pack/validate` |
| [Extension Host](../extensions/architecture/extension-host.md) | Process model and RPC |

## Development

| Doc | What it covers |
|---|---|
| [Architecture](dev/architecture.md) | Main, preload, renderer, shared |
| [Project structure](getting-started/project-structure.md) | Repository layout |
| [i18n](dev/i18n.md) | Translations |
| [Contributing](dev/contributing.md) | Conventions |
| [Changelog](dev/changelog.md) | Backend migration and file-by-file change rationale |

## Generic UI

| Doc | What it covers |
|---|---|
| [Layout](../features/layout.md) | Slots, splits, tabs and panels |
| [Notifications](../features/notifications.md) | Global notification registry |
| [Themes](../features/themes.md) | Theme contributions |
| [Shortcuts](../features/shortcuts.md) | Keybindings |
| [ToolDock](../features/tool-dock.md) | Host-scoped dock items |
