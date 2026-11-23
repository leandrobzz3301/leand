// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Tipos de extensión — registro central.
 *
 * Cada carpeta bajo `types/<kind>/` es un tipo de contribución con la
 * estructura fija: api.ts (handler), logic.ts, schema.ts, store.ts.
 * Agregar un tipo nuevo = crear la carpeta + una línea en ensureTypesRegistered().
 *
 * El cascarón NO incluye contribuciones de IDE (lenguajes, LSP, tools, skills,
 * file handlers ni codificaciones ligadas al editor): el creador de una
 * extensión trae su propio agente y sus herramientas. Aquí sólo viven las
 * contribuciones de infraestructura de UI.
 */

import { ExtensionTypeRegistry } from './registry'
import { panelsHandler } from './panels/api'
import { viewsHandler } from './views/api'
import { activityBarHandler } from './activitybar/api'
import { centerTabsHandler } from './centertabs/api'
import { themesHandler } from './themes/api'
import { tokensHandler } from './tokens/api'
import { eventsHandler } from './events/api'
import { overlaysHandler } from './overlays/api'
import { notificationsHandler } from './notifications/api'
import { fileIconsHandler } from './fileIcons/api'
import { productIconsHandler } from './productIcons/api'
import { keybindingsHandler } from './keybindings/api'

let registered = false

/** Idempotente: registra todos los tipos conocidos en el TypeRegistry. */
export function ensureTypesRegistered(): void {
  if (registered) return
  registered = true
  ExtensionTypeRegistry.registerType(panelsHandler)
  ExtensionTypeRegistry.registerType(viewsHandler)
  ExtensionTypeRegistry.registerType(activityBarHandler)
  ExtensionTypeRegistry.registerType(centerTabsHandler)
  ExtensionTypeRegistry.registerType(themesHandler)
  ExtensionTypeRegistry.registerType(tokensHandler)
  ExtensionTypeRegistry.registerType(eventsHandler)
  ExtensionTypeRegistry.registerType(overlaysHandler)
  ExtensionTypeRegistry.registerType(notificationsHandler)
  ExtensionTypeRegistry.registerType(fileIconsHandler)
  ExtensionTypeRegistry.registerType(productIconsHandler)
  ExtensionTypeRegistry.registerType(keybindingsHandler)
}

export { ExtensionTypeRegistry } from './registry'
export type {
  ExtensionTypeHandler,
  ExtensionTypeContext,
  ParseContext,
  AnyExtensionTypeHandler
} from './handler'
export type { PanelContribution } from './panels/schema'
export type { ViewContribution } from './views/schema'
export type { ActivityBarContribution } from './activitybar/schema'
export type { CenterTabContribution } from './centertabs/schema'
export type { ThemeContribution, ThemeDefinition } from './themes/schema'
export type { TokenContribution, TokenType } from './tokens/schema'
export { TOKEN_STYLE_ID, getTokenValues, subscribeToTokens } from './tokens/logic'
export type { EventContribution } from './events/schema'
export type { NotificationContribution } from './notifications/schema'
export type { KeybindingContribution } from './keybindings/schema'
export type { OverlayContribution, OverlayLayer } from './overlays/schema'
export type { OverlayComponentProps, RegisteredOverlay } from './overlays/logic'
export {
  normalizeEventScene,
  isEffectColor,
  EFFECT_COLOR_TOKENS
} from './events/schema'
export type { RegisteredEvent } from './events/logic'
export { listEvents, getEvent, subscribeToEvents } from './events/logic'
export type { FileIconContribution } from './fileIcons/schema'
export type { ProductIconContribution } from './productIcons/schema'
