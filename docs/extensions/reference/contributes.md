---
title: "Contributes"
group: extensions
order: 210
summary: "The 15 contribution kinds of a SEF extension, with their real fields and where each one is mounted."
---
# Contributes

A **contribution** is each thing an extension adds. They are all declared under
`manifest.contributes`. The loader is **generic**: it iterates the keys and asks
the `ExtensionTypeRegistry` for each one's handler (`loader/resolve.ts`). An
unknown key is logged and skipped — the app never crashes because of a broken
extension.

The **17 kinds** that exist today (the runtime registry is the source of truth:
`types/index.ts` — some keys below are legacy documentation):

| Key | Adds | Mounted in | Code? |
|---|---|---|---|
| `panels` | React panel from the package | Any layout slot | yes (bundle) |
| `activityBar` | Bar button | Activity bar | yes (icon) |
| `centerTabs` | Center strip tab | Center | yes (bundle) |
| `views` | View served by the Extension Host | Activity bar | yes (host) |
| `themes` | Color theme | IDE CSS tokens | no (data) |
| `tokens` | Design tokens (CSS custom properties) | `:root` cascade | no (data) |
| `fileIcons` | File icon theme | Tabs, panels | no (data) |
| `productIcons` | UI icon theme | Whole app | no (data) |
| `notifications` | Extension notification | Notification center | no |
| `overlays` | React component in the effects/background layer | Overlay | yes (bundle) |
| `events` | Timed experience (visual + audio scene) | Whole app (effects overlay) | no (data) |

> "Code?" refers to the **extension's** code: the React bundle the renderer
> mounts, or the module the Extension Host runs.

---

## panels

A React component mounted in a layout slot (left/center/right/bottom).

```json
{ "panels": [{ "id": "hello", "title": "Hello", "closable": true, "component": "panels/Panel.tsx" }] }
```

| Field | Type | Required |
|---|---|---|
| `id` | string (global) | yes |
| `title` | string | yes |
| `closable` | boolean | no |
| `component` | path to a bundle module | yes |

Guide: [Panels](../guides/panels.md).

## activityBar

A side-bar button that opens a panel.

```json
{ "activityBar": [{ "id": "hello-btn", "label": "Hello", "icon": "icons/hello.tsx", "side": "left", "target": "left", "panelId": "hello", "order": 60 }] }
```

| Field | Type | Required | Note |
|---|---|---|---|
| `id` | string | yes | Button id |
| `label` | string | yes | Tooltip / aria-label |
| `icon` | path to a module (`export default` = `{size?}` component) | yes | |
| `side` | `left` \| `right` | yes | Bar it lives in |
| `target` | `SlotId` | yes | Slot where the panel mounts |
| `panelId` | string | yes | Panel it opens |
| `order` | number | no | Ascending order |

Guide: [Activity bar](../guides/activity-bar.md).

## centerTabs

A center strip tab. It is **also registered as a panel** with the same `id`.

```json
{ "centerTabs": [{ "id": "dash", "label": "Dashboard", "icon": "icons/dash.tsx", "closable": true, "component": "tabs/Dash.tsx" }] }
```

| Field | Type | Required |
|---|---|---|
| `id` | string (global) | yes |
| `label` | string | yes |
| `icon` | path to a module | no |
| `closable` | boolean | no |
| `component` | path to a module | yes |

Guide: [Center tabs](../guides/center-tabs.md).

## views

An activity bar view whose content is served by the **Extension Host** (the
extension runs code). Several views with the same `container` share a button and
a panel.

```json
{
  "views": [
    {
      "id": "pub.ext.panel",
      "name": "Panel",
      "container": "pub.ext.side",
      "containerTitle": "My extension",
      "iconSvg": "<svg …>",
      "order": 10,
      "when": "ext.ready",
      "collapsed": false,
      "hidden": false,
      "welcome": [
        { "contents": "Nothing here.\n[Create](command:pub.ext.create)", "when": "ext.empty" }
      ]
    }
  ]
}
```

| Field | Type | Required |
|---|---|---|
| `id` | global string (`publisher.extension.view`) | yes |
| `name` | string | yes |
| `container` | string (container id = button) | yes |
| `containerTitle` | string | no |
| `iconSvg` | string (inline SVG, `currentColor`) | no |
| `order` | number | no |
| `when` | `when` clause | no |
| `welcome` | `[{ contents, when? }]` | no |
| `collapsed` | boolean | no |
| `hidden` | boolean | no |

Guide: [Views](../guides/views.md).

## themes

A color theme; `path` points to the theme JSON. Package convention:
`themes/<id>.json` if there is no `path`.

```json
{ "themes": [{ "id": "my-theme", "name": "My theme", "type": "dark", "path": "themes/my-theme.json" }] }
```

Guide: [Color themes](../guides/themes.md).

## tokens

Design tokens as data. The shell owns **no** product-specific token names: an
extension publishes the custom properties its own UI needs, and any theme can
override them with a `tokens` map in `theme.json`.

```json
{
  "tokens": [
    { "name": "--demo-space", "value": "6px", "type": "dimension" },
    { "name": "--demo-font-size", "value": "11px", "type": "dimension" },
    { "name": "--demo-layer", "value": "50", "type": "number" },
    { "name": "--demo-accent-soft", "value": "color-mix(in srgb, var(--color-accent) 15%, transparent)", "type": "color" }
  ]
}
```

| Field | Meaning |
|---|---|
| `name` | CSS custom property, `--kebab-case`. Required. |
| `value` | CSS string or finite number. `var(--other)` allowed. Required. |
| `type` | Hint: `color`, `dimension`, `number`, `string`, `shadow`. Optional. |
| `overrides` | Replace a token published by another extension. Default `false`. |

Rules:

- All tokens land in one `<style id="sef-extension-tokens">` on `:root`. Every
  contribution type declares its sheet with an `order` in
  `services/extensions/styles.ts`; the core prepares all of them in order
  before the first paint, so `theme.json → tokens` always wins.
- Names are a stack: uninstalling an extension drops **its** layers and reveals
  the previous value. Without `overrides`, the first publisher wins and the
  conflict is reported in the console.
- Declarations, `url()`, `@import` and script-ish values are rejected. This is
  data, not arbitrary CSS injection.
- Use a namespace (`--myext-*`) if your token is private to your extension.

## fileIcons

A file icon theme. `path` → a JSON whose `iconDefinitions` are **data URIs**.
Convention: `icons/<id>.json`.

```json
{ "fileIcons": [{ "id": "my-icons", "name": "My icons", "path": "icons/my-icons.json" }] }
```

Guide: [Icons](../guides/icons.md).

## productIcons

A product/UI icon theme. `path` → a JSON with `fonts[]` (data URI) and
`iconDefinitions` (`fontCharacter`). Convention: `productIcons/<id>.json`.

```json
{ "productIcons": [{ "id": "my-ui", "name": "My UI", "path": "productIcons/my-ui.json" }] }
```

Guide: [Icons](../guides/icons.md).

## keybindings

Keyboard shortcuts contributed by the package. `command` is an IDE command id —
the extension's own palette command (`<extId>:<id>`) or one from the Extension
Host — and `key` is a combination or a **chord** (`ctrl+k ctrl+s`).

```json
{
  "keybindings": [
    { "command": "acme.deploy", "key": "ctrl+shift+d" },
    { "command": "acme.deployAll", "key": "ctrl+k ctrl+d" }
  ]
}
```

| Field | Required | Note |
|---|---|---|
| `command` | yes | Command id: palette (`<extId>:<id>`) or the extension's host command |
| `key` | yes | `ctrl+alt+x`, `f5`, `ctrl+k ctrl+s` (chord) |
| `when` | — | **Not supported**: the entry is skipped (our shortcuts have no context scope) |

Shortcuts run in the same engine as the IDE's own: pressing one runs the command
in the palette, and falls back to the Extension Host for extensions with a
`runtime`. Windows/Linux combos only (no macOS).

## notifications

v1: the kind mostly exists as the carrier of `ctx.api.notifications`. If the
extension declares entries, their shape is validated.

```json
{ "notifications": [{ "id": "welcome", "title": "Hi", "corner": "tr" }] }
```

## events

A **temporary experience**: a scene of visual/audio ops the IDE plays inside a
date window and then turns off. `path` points to the scene JSON; `scene` inlines
it (builtins/tests).

```json
{ "events": [{ "id": "acme-meteor", "name": "Meteor shower", "path": "events/meteor.json" }] }
```

| Field | Type | Required |
|---|---|---|
| `id` | global string | yes |
| `name` | string | yes |
| `path` | path to a JSON scene in the package | one of `path`/`scene` |
| `scene` | inline scene object (no file) | one of `path`/`scene` |

Guide: [Events](../guides/events.md).

---

## Common rules

- Every handler validates the shape and, when relevant, the **module existence**
  (`hasModule`). Anything invalid is dropped with a warning.
- A package without a valid `contributes` is still registered (it shows up in
  Settings → Extensions) but contributes nothing.
- Contribution `id`s are global: two extensions cannot declare the same
  `panelId`/`view.id`.
- `encodings` and `notifications` **work** thanks to the generic loader, but they
  are not yet declared in the TypeScript interface `ExtensionContributions`.
