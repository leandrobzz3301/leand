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
funciones edge (social). El backend de **cuenta + tienda de extensiones** se
restauró después desde el original: es parte del sistema de extensiones, no del
IDE.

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
  la tienda (`MarketPanel`: pestañas Tienda / Instaladas / Mías, búsqueda,
  categorías, ficha de detalle, valoraciones, reportes, publicación y releases
  de GitHub/GitLab) es la sección `market` del registry, sin padre. El "+" de
  Instaladas despliega el gestor local (`.sef`/`.vsix`, activar/desactivar,
  temas de iconos). **No hay sección duplicada**: el gestor local quedó fuera
  del nav (`LOCAL_EXTENSIONS_SECTION` es un slot del registry, no una entrada),
  con lo que Ajustes muestra una sola entrada de extensiones.
- [x] No queda panel ni botón de extensiones en el cascarón: se borraron
  `features/extensions/core`, `features/layout/panels/ExtensionsPanel` y
  `features/activitybar/buttons/extensions`. No se registra como extensión:
  no tiene manifest, no se desactiva ni se desinstala.
- [x] Cero hardcodeo en el movimiento: los ids de sección se derivan del propio
  `SETTINGS_SECTIONS` (`MARKET_SECTION_ID`), los labels
  salen de i18n y todos los entry points (comando de paleta, `@ext:` de VS Code
  y keybindings importados) usan el registry en vez de literales.
- [x] Backend de la tienda restaurado: `main/account`, `main/market`,
  `main/ipc/market.ts`, `supabaseClient.ts`, `images/r2.ts`, catálogos
  `market.*`, tests y SQL de `docs/backend` (sin social/chat).
- [x] Comando de paleta `app.openExtensions` (y `@ext:` de VS Code) → sección
  Tienda de Ajustes, con el id derivado del registry (`MARKET_SECTION_ID`).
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
shell.ofrece = layout + activityBar + toolDock + commands + events
              + modals/dialogs + notifications + tooltips + overlays
              + storage/secrets + fs(root-jail) + Extension Host
              + themes/icons + design tokens + i18n + windowControls + shell.setRoots
shell.no_ofrece = chat, IA, LLM, tools, skills, editor, LSP, explorer,
                  terminal, git, menú de producto
shell.sí_ofrece = gestión de extensiones (tienda incluida) como pieza del core
```

## Hitos cumplidos

1. `PANEL_REGISTRY` desapareció: `getPanel()` solo consulta `ExtensionRegistry`.
2. Defaults de layout vacíos; una sola `TabKind = 'panel'`.
3. `ctx.api.modals/dialogs` sobre el `showModal` global; `window.leand` expone lo mismo a los bundles.
4. Extensión de prueba `mi-panel`: monta un panel, abre un modal y se desactiva.
5. Gestor de extensiones exacto en el core: botón + `MarketPanel` original
   (Tienda / Instaladas / Mías), con backend de cuenta, tienda, releases e imágenes.
