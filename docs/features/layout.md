---
title: "Layout & panels"
group: features
order: 120
summary: "The generic layout engine: slots, split tree, tabs and the panel host."
---
# Layout & panels

The shell is a **four-slot layout** (left, center, right, bottom), resizable,
splittable and persistent. The shell itself ships no panels: every panel id
comes from an extension.

## Slots

| Slot | Content |
|---|---|
| `left` | Whatever an extension contributes there |
| `center` | Whatever an extension contributes as a center tab |
| `right` | Whatever an extension contributes there |
| `bottom` | Whatever an extension contributes there |

Each slot can be resized and hidden; sizes and open/closed state are persisted.

## Inside a slot: the split tree

A slot is a **split tree** (`features/layout/splitTree`). A leaf is a strip (a
group of tabs with its own `TabStrip`); a node is a horizontal/vertical split with
a ratio. Tabs live in `@features/tabs` and can be dragged between strips.

There is only one tab kind: `panel://<id>`. The IDE's `file`, `terminal`,
`explorer` and `welcome` tab kinds were removed with the core that used them.

## The panel system

A panel is registered by an extension through `contributes.panels` (or
`contributes.views`). `getPanel(id)` resolves it from the `ExtensionRegistry`;
there is no built-in `PANEL_REGISTRY` in the shell.

`PanelHost` mounts the chosen panel inside its own `ErrorBoundary`: a panel that
crashes shows its error and the rest of the shell keeps running.

See [Panels](../extensions/guides/panels.md).

## The activity bar

The left/right bars hold buttons contributed by extensions. Buttons can be
reordered, moved between sides or sent to the ToolDock. See
[Activity bar](../extensions/guides/activity-bar.md).

## Chrome

- **Titlebar**: window controls, no product menus.
- **Statusbar**: layout toggles, notifications, settings button and extension items.

## Limits

- Panels do not float: everything is docked in a slot.
- The shell has no default content. An empty install shows an empty layout.
