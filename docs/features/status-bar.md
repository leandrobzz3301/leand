---
title: "Status bar"
group: features
order: 160
summary: "The bottom bar: layout toggles, notifications and the status-bar items contributed by extensions."
---
# Status bar

The **status bar** is the strip pinned to the bottom of the window. It is not a
panel: the app shell mounts it once (`features/statusbar/StatusBar.tsx`) and it
cannot be moved or closed. It hosts the status-bar items that extensions
create with `window.createStatusBarItem`.

The component receives one prop, `onOpenSettings`, used by the Settings gear.

## Layout

Three regions:

- **Left group**: `ExtensionItems alignment="left"`.
- **Centre**: the floating `SearchBar` command-palette trigger. It is absolutely
  positioned so the left chips do not push it off centre.
- **Right group**: `ExtensionItems alignment="right"`, `LayoutToggles`, a
  separator, the notifications bell, and the Settings gear.

No product chips are built into the shell. Chips are contributed by extensions
through `window.createStatusBarItem`.

## Layout toggles

`LayoutToggles` renders four buttons (left, bottom, centre, right). Each is a
**slot visibility** toggle, not a panel toggle:

```ts
function toggleSlot(slot: SlotId): void {
  if (isSlotOpen(slot)) setSlotPanel(slot, null)
  else toggleSlotPanel(slot, DEFAULT_PANELS[slot] as never)
}
```

State comes from the real layout store (`isSlotOpen`), so an open-but-empty
slot still reads as active. See
[Layout & panels](layout.md).

## Left and right actions

The bell button opens the notification history as an anchored modal
(`showAnchoredModal({ key: 'notifications-history', render: () =>
<NotificationsHistoryPanel /> })`). The gear button calls `onOpenSettings`. See
[Notifications](notifications.md).

## Extension status-bar items

Extensions call `window.createStatusBarItem(alignment, priority, id)`. The main
process stores the item and pushes a `status/item` payload to the renderer; the
renderer store is `services/extensions/statusBar.ts`. `ExtensionItems` renders
everything whose `visible` is `true` for its `alignment`.

`StatusBarItemModel` (in `@shared/extensionHost/protocol`) carries `id`,
`extensionId`, `alignment`, `priority`, `text`, `tooltip`, `command`, `color`,
`backgroundColor`, `name`, `visible` and an optional `icon` split out of the VS
Code `$(codicon)` prefix. Ordering inside each group is **descending priority**:

```ts
list(alignment) {
  return [...this.items.values()]
    .filter((item) => item.visible && item.alignment === alignment)
    .sort((a, b) => b.priority - a.priority)
}
```

Clicking an item runs `extensionStatusBar.activate(id)`: first
`runCommand(command)` through the IDE registry, and if the IDE does not know it,
the owning extension host's `executeCommand`. An item with no `command` is
rendered `disabled`.

`window.setStatusBarMessage(text, timeoutOrThenable)` is not a separate item: it
reuses one item per extension (`<extensionId>#message`) at left alignment and
priority `-1`, and the last message wins. A numeric timeout or a thenable
removes it; otherwise it stays until disposed.

When an extension host dies or is deactivated, `dropExtension(extensionId)`
removes every item it owned. Text/tooltip/command updates are debounced 40 ms so
a counter that writes every frame does not flood IPC; `show()`/`hide()` flush
immediately.

## Limits

- Built-in chip order is fixed in `StatusBar.tsx`; the user cannot reorder them.
  Only extension items are ordered by priority.
- An extension item is invisible until its `show()` arrives and is dropped when
  its host exits; there is no persistence across reloads.
- `setStatusBarMessage` is one slot per extension, so two concurrent messages
  from the same extension overwrite each other.
- Colours are display-only; the chip inherits theme colours and does not get a
  per-item custom palette in the bar.

## Next steps

- [Layout & panels](layout.md) — slots, strips and the panel system.
- [Notifications](notifications.md) — the bell and the notification centre.
- [Tool dock](tool-dock.md) — the floating dock used inside panels.
