---
title: "Shell API"
group: extensions
order: 235
summary: "The API an extension gets: files, modals, dialogs, tooltips, commands, radius and storage."
---
# Shell API

The shell contains no product logic. An extension that wants a chat, an agent or
a tool registry **writes it itself**. What the shell gives you is transport and
generic UI.

Permissions are deny-by-default: nothing works unless the manifest declares it.

## `ctx.api` (handlers and Extension Host code)

| Member | What it does | Requires |
|---|---|---|
| `api.fs.readFile` / `api.fs.writeFile` | File access jailed to roots set by `shell.setRoots` | — |
| `api.modals.show(spec)` / `api.modals.close(id)` | The shell's single global modal painter | — |
| `api.dialogs.confirm({ title, message, danger? })` | Promise<boolean> using that painter | — |
| `api.notifications.show` / `dismiss` | Same registry the shell uses | — |
| `api.tooltips.show` / `hide` | Tooltips styled by the active theme | — |
| `api.radius.set` / `reset` | Chrome corners (theme-defined defaults) | — |

There is no `api.lsp`, no `api.ai`, no `api.tools` and no `api.documents`. If you
need an LLM, call it from your own host code with a declared `network.fetch`
permission and render the result in your own panel.

## `window.leand` (panel bundles)

A `.sef` panel can import `react`, `react-dom`, `react/jsx-runtime` and
`@features/layout`; everything else comes from the global installed at boot:

```js
window.leand.commands.register({ id: 'open', title: 'Open', run: () => {} })
window.leand.modals.show({ title: 'Hello', render: ({ close }) => <div>…</div> })
await window.leand.dialogs.confirm({ title: 'Delete?', danger: true })
window.leand.radius.set('round')
```

That is the WHOLE global: `commands`, `radius`, `modals` and `dialogs`.
`notifications` and `tooltips` belong to `ctx.api` (handlers / Extension Host),
not to the panel global; `window.leand.events` does not exist. For an OS
notification from a legacy panel, use the web Notifications API
(`new Notification(title, { body })`) — Electron grants it by default.

Ids are namespaced with your extension id, so two extensions cannot collide.

## Storage and secrets

Every extension gets scoped storage and secrets in the host. Use them for
conversations, settings or caches. The shell never reads their contents.

## No fake compatibility

APIs that assumed an editor or LSP were removed rather than stubbed. Calling one
that no longer exists fails with an explicit `unsupported` error instead of
silently doing nothing.
