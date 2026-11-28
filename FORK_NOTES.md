# Leand Shell — notas del fork

Fork de **Scrakk Studio** (<https://scrakk.art>), rebrandeado como Leand Shell.
Copyright 2026 Scrakk Studio; modificaciones Copyright 2026 Leand. Licencia
Apache 2.0 ([`LICENSE`](./LICENSE)); atribución y detalle de cambios en
[`NOTICE`](./NOTICE). No está afiliado ni respaldado por Scrakk Studio.

Objetivo: convertir Scrakk Studio en un **cascarón genérico**. El core no sabe qué
es un chat, un tool, un skill, un modelo de IA, un editor de código, un explorador
ni un LSP. Todo eso, si se quiere, lo escribe una extensión desde cero.

El shell presta **infraestructura**, no producto:

- layout (slots, splits, tabs, `PanelHost`)
- activity bars + ToolDock
- comandos y eventos genéricos
- modales, diálogos, notificaciones, tooltips, overlays
- storage, secrets, `fs` enjaulado, permisos, firma, consent
- Extension Host, carga de `.sef` / `.vsix`,`leand-ext://`
- temas, iconos, i18n, window controls

## Primer corte (en curso)

Eliminados de raíz:

- Chat IA: `features/chat`, `services/chat`, `services/ai`, `services/skills`,
  `services/providers`, `features/providers`, `features/social`, `features/changelog`,
  paneles `ChatPanel`, `HistoryPanel`, `SkillsPanel`, `WelcomePanel`.
- Visor de código: `features/editor`, `features/breadcrumbs`, `features/fileHandlers`,
  `features/sessions`, `services/innerta`, `services/lsp`, `services/completion`,
  `services/decorations`, `services/diff`, `services/symbolExtractor`,
  `public/innerta`, paneles `ProblemsPanel`, `SearchPanel`.
- Explorer: `features/explorer`, `features/git`, `services/workspaces`,
  `services/fileTimeline`, panel `GitPanel`.

También caen, por dependencia directa, los botones/chips/secciones de ajustes y
el builtin `innerta-terminal` (usaba el WASM de Innerta). Se borraron además
`langs/` (pack de gramáticas del editor) y el directorio `supabase/` de
funciones edge (social). El backend de **cuenta + tienda de extensiones**
también se quitó al final: sin panel ni botón, era código muerto.

## Estado

- [x] Fork creado desde `scrakk-studio-master` (original intacto).
- [x] Línea base `npm run typecheck` limpia antes del corte.
- [x] Árboles IDE borrados (chat, editor, explorer, git, LSP, terminal, skills, AI, tools, providers, workspaces, market/backend de cuenta).
- [x] Reparación del shell renderer: `getPanel()` solo consulta `ExtensionRegistry`.
- [x] Poda de main/preload/shared/build; canal `extensions:read-package-file` y jail con `setExtensionWorkspaceRoots`.
- [x] Desacople del sistema de extensiones: `ctx.api` queda en fs/modales/diálogos/notificaciones/tooltips/radius; tools/skills/LSP los implementa la extensión.
- [x] Podas de docs, i18n (solo claves vivas) y tests.
- [x] README del fork reescrito como "Leand Shell".
- [x] Contrato del shell en `docs/shell/contract.md`.
- [x] Extensión de prueba `examples/mi-panel` + test de smoke.
- [x] Gestor de extensiones **totalmente dentro de Ajustes, en UNA sola sección**:
  Temas y Extensiones incluye el gestor local (`.sef`/`.vsix`,
  activar/desactivar, temas de iconos). No hay sección de tienda ni panel
  duplicado.
- [x] Panel de Extensiones (Shop) extirpado por completo: se borraron
  `features/market` (UI), `features/layout/panels/ExtensionsPanel` y
  `features/activitybar/buttons/extensions`, junto con el comando
  `app.openExtensions`, su keybinding y sus claves i18n.
- [x] Backend de la tienda extirpado también: `main/account`, `main/market`,
  `main/ipc/market.ts`, `supabaseClient.ts`, `images/r2.ts`, `shared/account.ts`,
  `shared/legal.ts`, catálogos `market.*`, SQL de `docs/backend` y sus tests.
  El instalador SEF (`expectedId`, firma, `extraFiles`) queda intacto: el
  sidecar `.market.json` nunca fue parte de esa ruta.
- [x] Cero hardcodeo en el movimiento: los ids de sección salen del registry,
  los labels de i18n y los entry points (`@ext:` de VS Code y keybindings
  importados) usan el registry en vez de literales.
- [x] Contrato de APIs real: `window.leand` solo expone `commands`, `radius`,
  `modals` y `dialogs`. Los `notifications`/`tooltips` fantasma se sacaron de
  tipos y ejemplos; las notificaciones del sistema se hacen con la API web.
- [x] Los enlaces `@ext:` de VS Code abren Ajustes → Temas y Extensiones.
- [x] Typecheck limpio.
- [x] Tests: 79 archivos, 758 tests, 1 skipped.
- [x] `npm run build` exitoso.
- [x] `contributes.tokens`: punto de extensión genérico para design tokens.
      El core no conoce nombres de ningún producto: cualquier `.sef` publica
      custom properties en `<style id="sef-extension-tokens">`, con capas por
      extensión (desinstalar restaura el valor anterior) y validación de valor.
      Un tema puede overridearlos con `theme.json → tokens`.
- [x] `services/extensions/styles.ts`: registro genérico de `<style>` por tipo.
      Cada tipo declara `{ id, order }`; `main.tsx` sólo llama a
      `prepareContributionStyles()` y no importa ningún módulo concreto. El
      cascade queda determinista sin nombres de producto en el core (ni en
      tests: usan `--demo-*`).

## Contrato del shell

Borrador consolidado:

```text
shell.ofrece = layout + activityBar + toolDock + commands
              + modals/dialogs (globales y en window.leand)
              + ctx.api: fs(root-jail), notifications, tooltips, storage/secrets
              + Extension Host + themes/icons + design tokens + i18n
              + windowControls + shell.setRoots
shell.no_ofrece = chat, IA, LLM, tools, skills, editor, LSP, explorer,
                  terminal, git, menú de producto
shell.sí_ofrece = gestión local de extensiones como pieza del core
```

## Hitos cumplidos

1. `PANEL_REGISTRY` desapareció: `getPanel()` solo consulta `ExtensionRegistry`.
2. Defaults de layout vacíos; una sola `TabKind = 'panel'`.
3. `ctx.api.modals/dialogs` sobre el `showModal` global; `window.leand` expone lo mismo a los bundles.
4. Extensión de prueba `mi-panel`: monta un panel, abre un modal y se desactiva.
5. Gestor de extensiones local en el core (Ajustes → Temas y Extensiones),
   sin botón de ActivityBar ni backend de tienda/cuenta.
