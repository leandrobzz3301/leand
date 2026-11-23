---
title: "Architecture"
group: dev
order: 30
summary: "The four areas of Leand Shell: main, preload, renderer and shared, and the extension host."
---
# Architecture

Leand Shell is an Electron app split into four TypeScript areas:

| Area | Entry point | What it is |
|---|---|---|
| `src/main` | `src/main/index.ts` | Electron main process: shell IPC, install, Extension Host manager, permissions |
| `src/preload` | `src/preload/index.ts` | The only bridge to the renderer (`window.__takeApi()`) |
| `src/renderer` | `main.tsx` → `app/App.tsx` | React shell: layout, chrome, extension UI |
| `src/shared` | — | Contracts shared by main and renderer |

## Process model

```text
main
 ├── Extension Host Manager  → one Node child process per extension
 ├── tree-sitter worker      → optional tokenization data
 └── renderer (React)
      └── extension panels / webviews (leand-ext://)
```

The renderer never talks to extension code directly. It goes through the
Extension Host bridge in main. The one-shot `window.__takeApi()` handoff keeps
the full IPC surface away from extension bundles.

## What was removed

The IDE was not hidden behind flags: `features/chat`, `features/editor`,
`features/explorer`, LSP, terminal, Git, AI services, tool and skill registries
were deleted. Their IPC channels, preload surface, shared contracts, docs and
tests were deleted with them. The extension contribution types that assumed an
editor (`tools`, `skills`, `languages`, `lspServers`, `fileHandlers`) were also
removed from the manifest schema and the type registry.

## What remains

The layout engine, activity bars, ToolDock, generic UI hosts, extension
loader/registry, Extension Host manager, permission jail, signature/consent
stack, VSIX conversion, themes and icon themes. See the
[shell contract](../shell/contract.md).
