---
title: "SEF extensions"
group: extensions
order: 10
summary: "Everything about the Leand Extension Format (SEF): what an extension can contribute, how to create, package and install one, and how it works under the hood."
---
# SEF extensions

An **extension** adds functionality to Leand Shell —a panel, a theme, a button,
an AI tool— **without touching the app**. You describe it in a `manifest.json`
and Leand registers it. The format is called **SEF** (*Leand Extension
Format*).

There are **two sources** for the same contract:

- a **builtin** (compiled into the app bundle, under
  `services/extensions/builtin/<type>/<id>/`), or
- a **`.sef`** installed by the user (a **ZIP** extracted into
  `userData/extensions/<id>/`).

Leand's own installable extensions — the first-party catalogue, as opposed to
anyone's — live in
[`Leand-Team/extensions`](https://github.com/Leand-Team/extensions); see
[Official extensions](guides/official-extensions.md).

And **two kinds** depending on whether it runs code:

| | **Declarative SEF** | **SEF with code** |
|---|---|---|
| Where the UI comes from | the package bundle (React) | the **Extension Host**: the extension runs in its own process and serves content over IPC |
| Contribution kinds | `panels`, `activityBar`, `centerTabs`, `themes`, `fileIcons`, `productIcons`, `languages`, `lspServers`, `encodings`, `fileHandlers`, `notifications`, `events`, `tools`, `skills`, `keybindings` | `views` (+ `runtime` in the manifest) |
| Needs Node? | no | yes |

The declarative kind **does not run your code**. The kind with code **does**, so
it goes through the Extension Host: `views` is the declarative door (the IDE
knows the panel exists **before** running anything) and the content arrives
later, from the host.

---

## Quick start in 5 steps

```sh
npm install -g https://github.com/Leand-Team/sef-builder/releases/latest/download/cli.tgz  # 0. install the CLI (once)
sef create "My Extension" ./my-extension               # 1. scaffold (sample panel)
cd my-extension
sef build .                                            # 2. bundle → dist/modules.js
sef pack . --key ./keys/sef-signing.key                # 3. validates, signs and writes ../my-extension.sef
sef validate .                                         # 4. (optional) validate without packing
```

5. Install the `.sef` from **Settings → Temas y Extensiones → Extensiones**
   (**Install `.sef`**). There is no store panel or publishing backend.

> Signing is optional for local testing; the installer verifies the signature
> when the package carries one:
> `sef keygen ./keys` once, then keep `sef-signing.key` in a secret manager and
> build with `--key`. See [Signing](guides/packaging.md#signing).
>
> The `id` comes from the name: use **ASCII** (`"Mi Extensión"` becomes
> `mi-extensi-n` and the accent is lost; `"My Extension"` becomes
> `my-extension`). The package is created under `<dir>/<id>/` and the `.sef`
> lands **next to** that folder.

The full walkthrough is in
[Your first extension](getting-started/your-first-extension.md).

## At a glance

```text
manifest.json                     ← the source of truth (declarative)
contributes:
  panels / activityBar / centerTabs   → React UI from the package itself
  views (+ runtime)                   → UI served by the Extension Host (code)
  themes / fileIcons / productIcons   → themes (data JSON)
  languages / lspServers              → language support and language servers
  events                              → timed visual/audio experiences
  tools / skills                      → AI (tools and workflows)
  fileHandlers / encodings            → file formats and text encodings
        │
        ▼
  loader/resolve.ts  ──►  ExtensionTypeRegistry  ──►  ExtensionRegistry
   (generic: knows no types)        (one handler per type)      (the app reads it)
```

---

## Getting started

| Document | What it covers |
|---|---|
| [Your first extension](getting-started/your-first-extension.md) | Full tutorial: panel + button + tab, from zero to an installed `.sef`. |

## Guides (task oriented)

| Document | What it covers |
|---|---|
| [Panels](guides/panels.md) | A React component in any layout slot. |
| [Activity bar](guides/activity-bar.md) | The bar button that opens a panel. |
| [Center tabs](guides/center-tabs.md) | A tab in the center strip. |
| [Views (with code)](guides/views.md) | An activity bar panel served by the Extension Host. |
| [Color themes](guides/themes.md) | The theme JSON and its tokens. |
| [Icons](guides/icons.md) | File icon themes (`fileIcons`) and UI icon themes (`productIcons`). |
| [Events](guides/events.md) | A timed experience: scene JSON, schedule window and ops. |
| [Permissions](guides/permissions.md) | The deny-by-default model and the path jail. |
| [Packaging](guides/packaging.md) | The `.sef` layout, the bundle and how it is installed. |

## Reference

| Document | What it covers |
|---|---|
| [Manifest](reference/manifest.md) | Every field of `manifest.json`. |
| [Contributes](reference/contributes.md) | The contribution kinds supported by the shell. |
| [SEF CLI](reference/cli.md) | `sef create/build/pack/validate` and the v2 layout. |
| [Shell API](reference/api.md) | What a handler receives: `fs`, modals, dialogs, `tooltips`, `notifications`, `radius`. |
| [Shell contract](../shell/contract.md) | What the shell offers and what it deliberately does not. |
| [Extension API (vscode)](reference/vscode-api.md) | The emulated `vscode.*` surface and its real status. |
| [Builtin](reference/builtin.md) | Creating an extension that ships inside the app. |

## Architecture

| Document | What it covers |
|---|---|
| [How it works](architecture/overview.md) | Boot, the generic loader, the registry and the types. |
| [Extension Host](architecture/extension-host.md) | The process that runs the code and how it talks to the shell. |
| [VS Code compatibility](architecture/vscode-compatibility.md) | The VSIX → SEF pipeline and what gets translated today. |
