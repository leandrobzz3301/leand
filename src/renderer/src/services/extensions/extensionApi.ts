// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Extension API — superficie expuesta a los handlers de tipos (y base para
 * la API runtime de bundles .sef interactivos).
 *
 * El cascarón NO trae IA, tools, skills, editor ni LSP: quien escriba una
 * extensión trae su propio agente. Lo que el shell presta es infraestructura
 * de UI y plataforma: fs enjaulado, tooltips, notificaciones, modales/diálogos
 * y el chrome del tema (radius).
 *
 * GATEO POR PERMISOS (deny-by-default): `fs.*` usa los canales escopados
 * `ext:fs-*`, cuyo enforcement real corre en el proceso main (jail al
 * workspace + rutas sensibles bloqueadas).
 */

import { showTooltip, hideTooltip, type TooltipRequest } from '@services/tooltips'
import {
  notify,
  dismissNotification,
  type NotifyInput
} from '@services/notifications'
import {
  createExtensionModalsApi,
  createExtensionDialogsApi,
  type ExtensionModalsApi,
  type ExtensionDialogsApi,
  type ConfirmOptions,
  type ExtensionModalSpec
} from '@services/modals'
import type { ModalHandle } from '@services/modals'
import { setRadiusOverride, clearRadiusOverride } from './types/themes/logic'
import type { ThemeRadius } from './types/themes/schema'
import { api } from '@services/api'

export interface ExtensionFsApi {
  readFile(path: string): Promise<{ success: boolean; content?: string; error?: string }>
  writeFile(path: string, content: string): Promise<{ success: boolean; error?: string }>
}

export interface ExtensionTooltipApi {
  show(request: TooltipRequest): void
  hide(): void
}

export interface ExtensionNotificationsApi {
  /** Muestra una notificación (4 esquinas, ≤3 acciones, imagen ≤500×500). */
  show(input: NotifyInput): string
  dismiss(id: string): void
}

/**
 * Personalización del chrome (esquinas/radios). El tema las define en su JSON
 * (`radius`) y este API deja que una extensión las cambie en vivo — por ejemplo
 * un panel con un botón "esquinas rectas". `reset()` vuelve a las del tema.
 */
export interface ExtensionRadiusApi {
  /** `'rect'`, `'round'` o un mapa por slot (`panel`, `input`, `sm`, `md`, `capsule`). */
  set(value: ThemeRadius): void
  /** Limpia el override: manda el tema activo. */
  reset(): void
}

export interface ExtensionApi {
  /** FS enjaulado: solo workspace, rutas sensibles bloqueadas (main). */
  fs: ExtensionFsApi
  /** Tooltips con estilo del tema (para cualquier UI de la extensión). */
  tooltips: ExtensionTooltipApi
  /** Notificaciones globales (mismo registry que usa la app). */
  notifications: ExtensionNotificationsApi
  /** Modales del shell (mismo ModalHost y mismo tema que la app). */
  modals: ExtensionModalsApi
  /** Confirmaciones sí/no sobre el servicio global de modales. */
  dialogs: ExtensionDialogsApi
  /** Esquinas/radios del chrome (el tema las define; acá se overridean). */
  radius: ExtensionRadiusApi
}

export interface BuildExtensionApiOptions {
  extensionId: string
  /** Permisos declarados en el manifest (deny-by-default). */
  permissions?: string[]
}

export function buildExtensionApi(options: BuildExtensionApiOptions): ExtensionApi {
  // El fs SIEMPRE se expone vía canales escopados — main es el que decide.
  const fsApi: ExtensionFsApi = {
    readFile: (path) =>
      api.extensions.fsFor(options.extensionId).readFile(path),
    writeFile: (path, content) =>
      api.extensions.fsFor(options.extensionId).writeFile(path, content)
  }

  const modals = createExtensionModalsApi()
  const dialogs = createExtensionDialogsApi()

  return {
    fs: fsApi,
    tooltips: {
      show: (request) => showTooltip(request),
      hide: () => hideTooltip()
    },
    notifications: {
      show: (input) => notify(input),
      dismiss: (id) => dismissNotification(id)
    },
    modals,
    dialogs,
    radius: {
      set: (value) => setRadiusOverride(value),
      reset: () => clearRadiusOverride()
    }
  }
}

// Tipos expuestos para firmas de extensiones.
export type { NotificationCorner, NotificationImage, NotificationSeverity } from '@services/notifications/types'
export type { ExtensionModalsApi, ExtensionDialogsApi, ConfirmOptions, ExtensionModalSpec, ModalHandle }
