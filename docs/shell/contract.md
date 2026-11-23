---
title: "Shell contract"
group: shell
order: 10
summary: "What Leand Shell guarantees, and what it deliberately leaves to extensions."
---
# Shell contract

The shell is infrastructure. It contains no product logic. If you remove every
extension the app still boots, but there is nothing to see.

## The shell provides

| Capability | Notes |
|---|---|
| Layout | Slots (`left`, `center`, `right`, `bottom`), split tree, tabs, `PanelHost` |
| Activity bars | Generic registry, ordering, `when` clauses, ToolDock |
| Commands | Generic command bus; no built-in product commands |
| Events | Generic emit/on bus for extension-to-extension messaging |
| Modals and dialogs | One global painter (`ModalHost`); `ctx.api.modals` / `ctx.api.dialogs` |
| Notifications, tooltips, overlays | Global registries |
| Storage and secrets | Scoped per extension |
| Filesystem | Jailed to roots set by `shell.setRoots` |
| Extension Host | Node process per extension, RPC to the renderer, permissions |
| Install and lifecycle | `.sef`, `.vsix`, enable/disable, signatures, consent |
| Themes, icons, i18n | Declarative contributions |
| Window controls | Minimize/maximize/close |

## The shell does NOT provide

Chat, AI models, agent loops, tools, skills, prompts, an editor, syntax
highlighting, LSP, diagnostics, an explorer, a terminal, Git, or product menus.

If an extension needs any of those things, it implements them itself. The shell
will happily lend it a panel, a dialog and storage, but it will not supply the
intelligence.

## Why this matters

In Scrakk Studio, the chat was a built-in panel and extension tools were
contributions to a core tool registry. That relationship is inverted here:

```text
Studio:  IDE → tool registry → extensions add tools
Shell:   shell → extension → the extension writes its own tool registry
```

A chat extension written for Shell uses `fetch` from its Extension Host (with a
declared network permission), keeps its conversations in its own storage, and
renders its UI in a panel it contributed itself. It can ask the user for
confirmation with `ctx.api.dialogs.confirm(...)`; the shell paints the dialog,
but the extension decides what is dangerous and what to do with the answer.

## Root of the permission jail

The old IDE derived workspace roots from `lsp:set-workspace`. Since LSP is gone,
a bootstrap caller (the app's startup manifest) calls `shell.setRoots([...])`.
Without it the jail denies every path. See [permissions](../extensions/guides/permissions.md).
