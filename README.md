# Leand Shell

**An empty shell you can turn into any app with extensions.**

This is a fork of [Scrakk Studio](https://scrakk.art), rebranded as Leand Shell,
with the IDE removed at the root. There is no agent chat, no AI tool harness, no
code editor, no explorer, no LSP, no terminal and no Git panel in the core. The
shell knows nothing about any of those ideas.

What remains is infrastructure:

- a **layout engine** (slots, split tree, tabs, generic panel host)
- **activity bars** and a **ToolDock**
- a **command bus**, an **event bus** and generic UI: modals, dialogs,
  notifications, tooltips and overlays
- per-extension **storage / secrets**, jailed **filesystem** access, permissions,
  signatures and consent
- an **Extension Host** that runs extension code in its own process and speaks
  `.sef` / `.vsix`
- themes, icons, i18n and window controls

Everything the user actually sees is contributed by an extension. If you delete
all extensions, you get a functional but empty shell. If you install one that
contributes a panel and an activity-bar button, you get that app. The chat, the
agent, its tools and its prompts are all written from scratch **inside an
extension** — the shell does not provide them.

## The contract

```text
shell.ofrece = layout + activityBar + toolDock + commands + events
              + modals/dialogs + notifications + tooltips + overlays
              + storage/secrets + fs(root-jail) + Extension Host
              + themes/icons + i18n + windowControls + shell.setRoots

shell.no_ofrece = chat, IA, LLM, tools, skills, editor, LSP, explorer,
                  terminal, git, product menus
```

See [`FORK_NOTES.md`](./FORK_NOTES.md) for the surgery log.

## Origin and attribution

Leand Shell is an independent fork of **Scrakk Studio**, originally created by
Scrakk Studio (<https://scrakk.art>) and licensed under the Apache License 2.0.
It is not affiliated with, endorsed by or maintained by Scrakk Studio.

- Upstream: Scrakk Studio — Copyright 2026 Scrakk Studio
- This fork: Leand Shell — modifications Copyright 2026 Leand
- License: Apache License 2.0 ([`LICENSE`](./LICENSE))
- Attribution notices and the list of changes: [`NOTICE`](./NOTICE)

Files modified by this fork carry a notice in their header stating so, as
required by section 4(b) of the license. The names and logos "Scrakk" and
"Scrakk Studio" are trademarks of their owner and are **not** granted by the
Apache License 2.0 (section 6).

## Development

Requirements: **Node.js 22+**.

```bash
npm install
npm run dev        # development
npm test           # Vitest suite (shell + extensions)
npm run build      # production build
npm run dist       # installer
```

## Repository layout

| Path | What lives there |
| --- | --- |
| `src/main` | Electron main process; only shell IPC and the Extension Host |
| `src/renderer` | React shell: layout, chrome and extension runtime |
| `src/shared` | contracts shared by main and renderer |
| `tools/` | SEF CLI, pack builder, docs tooling |
| `tests/` | Vitest suite |
| `docs/` | documentation (being rewritten for the shell) |

## License

Licensed under the **Apache License, Version 2.0** — see [`LICENSE`](./LICENSE)
and [`NOTICE`](./NOTICE).

```
Copyright 2026 Scrakk Studio
Modifications Copyright 2026 Leand (Leand Shell fork)
SPDX-License-Identifier: Apache-2.0
```
