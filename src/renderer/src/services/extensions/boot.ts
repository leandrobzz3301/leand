// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Boot del sistema de extensiones — se llama UNA vez desde main.tsx.
 *
 * Orden (importa):
 *  1. Se conecta el PUENTE de la UI antes que nada. El main puede mandar una
 *     petición (`showInformationMessage`, un comando) en el primer segundo de
 *     vida de una extensión; si el listener todavía no existe, esa petición se
 *     pierde en el vacío y la extensión se queda esperando (medido: Cline
 *     colgaba `activate` los 30 s completos por esto).
 *  2. Comandos BUILT-IN de VS Code (mapa de compatibilidad): una extensión
 *     puede pedir `workbench.action.reloadWindow` en su primer segundo de
 *     vida, así que tienen que estar ANTES que las extensiones.
 *  3. Extensiones builtin (síncronas, dentro del bundle).
 *  4. Extensiones del usuario instaladas en userData (asíncronas, vía IPC).
 *
 * No hay sincronización de documentos: el cascarón no tiene editor, así que
 * `workspace.textDocuments` no existe (el host lo recibe vacío).
 *
 * Un error al cargar una extensión no corta el boot.
 */

import { hydrateEnabled } from './enabled'
import { initExtensionHostBridge } from './hostBridge'
import { loadBuiltinExtensions } from './loader/builtin'
import { loadInstalledExtensions } from './loader/installed'
import { installVSCodeBuiltinCommands } from './vscodeCommands'
import { installRuntimeUiApi } from './runtime/bridge'
import { publishTelemetryEnabled } from './telemetry'
import { getActiveVault } from '@services/vault'

/**
 * Se resuelve cuando el boot terminó de registrar las extensiones del usuario.
 * El layout inicial necesita esperarlo: el primer botón de la activity bar
 * puede venir de una extensión, no del cascarón.
 */
let markExtensionsReady: () => void
export const extensionsReady = new Promise<void>((resolve) => {
  markExtensionsReady = resolve
})

export async function bootExtensions(): Promise<void> {
  try {
    await bootExtensionsInner()
  } finally {
    // Aunque una extensión rompa, el layout inicial no se queda esperando.
    markExtensionsReady()
  }
}

async function bootExtensionsInner(): Promise<void> {
  // Estado on/off ANTES de registrar nada (las desactivadas se saltan).
  hydrateEnabled()
  initExtensionHostBridge()
  // Los paneles no tienen ctx.api: el global window.leand recibe las mismas
  // primitivas de modales/diálogos antes de cargar ningún bundle.
  installRuntimeUiApi()
  installVSCodeBuiltinCommands()
  // El ajuste de telemetría ANTES de cargar extensiones: `env.isTelemetryEnabled`
  // se lee en `activate`, y el host nuevo recibe el valor en su `init`.
  publishTelemetryEnabled()
  await loadBuiltinExtensions()
  // Las extensiones del USUARIO (leer userData por IPC + correr su `activate`)
  // NO hacen falta para el primer paint: se difieren al primer idle para no
  // competir con los primeros frames. Las builtin sí van eager: temas e
  // iconos salen de ahí.
  await new Promise<void>((resolve) => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => resolve(), { timeout: 400 })
    } else {
      setTimeout(resolve, 0)
    }
  })
  // Sin vault activo no hay extensiones del usuario: viven DENTRO del vault.
  // Las builtin siguen cargando siempre (temas, iconos primarios).
  if (getActiveVault()) await loadInstalledExtensions()
}
