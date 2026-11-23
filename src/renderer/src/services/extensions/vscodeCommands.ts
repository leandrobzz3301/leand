// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Ejecutor de los comandos BUILT-IN de VS Code (lado UI).
 *
 * La tabla (qué se puede y qué no) vive en
 * `@shared/compatibility/vscode/commands/builtin` — DATA pura. Aquí sólo se
 * implementan las acciones que el CASCARÓN puede hacer de verdad: recargar la
 * ventana, abrir paneles de extensión, la paleta y los diálogos del shell.
 *
 * No hay editor, explorador ni terminal: los comandos que dependían de ellos
 * fallan con un error `unsupported` explícito y NO se ofrecen en la paleta.
 * Ningún `false` mudo ni stub silencioso.
 */

import { commandRegistry, runCommand } from '@services/commands'
import { closeTabSmart, openPanelTab } from '@features/layout'
import { tabsStore } from '@features/tabs'
import { getOrderedButtons } from '@features/activitybar'
import { MARKET_PANEL_ID } from '@features/market/panel'
import { openSettingsModal } from '@features/settings'
import { parseViewPanelId } from '@features/extensionviews/ids'
import {
  BUILTIN_VSCODE_COMMANDS,
  builtinCommand,
  type BuiltinHandlerKey
} from '@shared/compatibility/vscode/commands/builtin'

import { t } from '@core/i18n'
/** Prefijo con el que VS Code auto-genera el id de un contenedor. */
const VIEW_EXTENSION_PREFIX = 'workbench.view.extension.'

/** Error claro para una acción que el cascarón no presta. */
function unsupported(key: BuiltinHandlerKey, reason: string): never {
  throw new Error(`unsupported: ${key} — ${reason}`)
}

/** Handlers que NO se registran en la paleta porque siempre fallarían. */
const UNSUPPORTED_HANDLERS = new Set<BuiltinHandlerKey>([
  'terminal.focus',
  'terminal.new',
  'file.open',
  'file.openWith',
  'folder.open',
  'file.saveAll'
])

// ── Tab del panel activo (para `closePanel`) ───────────────────────────────

/**
 * Cierra la tab de panel activa (terminal o panel de extensión), nunca un
 * archivo: el cascarón no tiene editor.
 */
function closeActivePanel(): boolean {
  const strips = Object.values(tabsStore.getAll())
  const activeOf = (kind: string): { stripId: string; tabId: string } | null => {
    for (const strip of strips) {
      const tab = strip.tabs.find((candidate) => candidate.id === strip.activeId)
      if (tab && tab.kind === kind) return { stripId: strip.stripId, tabId: tab.id }
    }
    return null
  }
  const target = activeOf('panel') ?? activeOf('terminal')
  if (!target) return false
  const strip = tabsStore.getStrip(target.stripId)
  const tab = strip?.tabs.find((candidate) => candidate.id === target.tabId)
  if (!strip || !tab) return false
  closeTabSmart(strip.stripId, tab)
  return true
}

// ── Handlers ───────────────────────────────────────────────────────────────

/**
 * Implementación por acción declarada. El tipo lo fuerza: si la tabla agrega
 * una `BuiltinHandlerKey` nueva, esto deja de compilar hasta implementarla.
 */
const HANDLERS: Record<BuiltinHandlerKey, (args: unknown[]) => void | Promise<void>> = {
  'settings.open': (args) => {
    // El shell escucha este evento; el cascarón no importa ajustes IDE.
    const query = typeof args[0] === 'string' ? args[0] : ''
    if (query.includes('@ext:')) {
      openPanelTab('left', MARKET_PANEL_ID)
      return
    }
    openSettingsModal()
  },

  'window.reload': () => {
    window.location.reload()
  },

  'terminal.focus': () =>
    unsupported('terminal.focus', 'el cascarón no incluye terminal'),

  'terminal.new': () =>
    unsupported('terminal.new', 'el cascarón no incluye terminal'),

  'panel.close': () => {
    if (!closeActivePanel()) {
      throw new Error(t('services.no.hay.ningun.panel.abierto'))
    }
  },

  'view.container.reveal': (args) => {
    const wanted = typeof args[0] === 'string' ? args[0] : ''
    if (wanted.length === 0) {
      throw new Error(t('services.workbench.view.extension.necesita.el'))
    }
    const sides = ['left', 'right'] as const
    for (const side of sides) {
      for (const button of getOrderedButtons(side)) {
        const parsed = parseViewPanelId(button.panelId)
        if (!parsed) continue
        // El id del contenedor puede venir completo o con el prefijo que VS
        // Code genera (`workbench.view.extension.<id>`).
        if (
          parsed.containerId === wanted ||
          parsed.containerId === wanted.replace(VIEW_EXTENSION_PREFIX, '')
        ) {
          openPanelTab(button.side, button.panelId)
          return
        }
      }
    }
    throw new Error(`no hay ningún panel de extensión para el contenedor "${wanted}"`)
  },

  'file.open': () => unsupported('file.open', 'el cascarón no incluye editor de archivos'),

  'file.openWith': () =>
    unsupported('file.openWith', 'el cascarón no incluye editor de archivos'),

  'folder.open': () =>
    unsupported('folder.open', 'el cascarón no incluye explorador de workspace'),

  'file.saveAll': () =>
    unsupported('file.saveAll', 'el cascarón no incluye editor ni buffers de archivo')
}

// ── Resolución ─────────────────────────────────────────────────────────────

/**
 * Corre un comando pedido por una extensión. Devuelve `false` si NADIE lo
 * tiene (ni la tabla de compatibilidad ni el registry del shell): quien llama
 * decide cómo reportarlo.
 *
 * Los errores de un handler SÍ se propagan: la extensión tiene que ver por qué
 * falló (un contenedor inexistente, una capacidad ausente), no un `false`.
 */
export async function runVSCodeCommand(id: string, args: unknown[] = []): Promise<boolean> {
  const direct = builtinCommand(id)
  if (direct?.handler) {
    await HANDLERS[direct.handler](args)
    return true
  }
  if (direct?.native) return await runCommand(direct.native)

  // `workbench.view.extension.<contenedor>`: id compuesto, no está en la tabla.
  if (id.startsWith(VIEW_EXTENSION_PREFIX)) {
    await HANDLERS['view.container.reveal']([id.slice(VIEW_EXTENSION_PREFIX.length)])
    return true
  }

  // El registry real del shell (paleta, notificaciones, paneles…).
  return await runCommand(id)
}

/**
 * Registra en el shell los comandos de la tabla que tienen acción propia y
 * funciona en el cascarón. Los que delegan en un comando nativo ya existen;
 * los `unsupported` no se ofrecen en la paleta.
 */
export function installVSCodeBuiltinCommands(): () => void {
  const disposers = BUILTIN_VSCODE_COMMANDS.filter(
    (entry) =>
      entry.handler &&
      !UNSUPPORTED_HANDLERS.has(entry.handler) &&
      entry.palette === true
  ).map((entry) =>
    commandRegistry.register(
      {
        id: entry.id,
        title: entry.label,
        category: t('services.vs.code'),
        run: () => {
          void runVSCodeCommand(entry.id)
        }
      },
      { allowOverwrite: true }
    )
  )
  return () => disposers.forEach((dispose) => dispose())
}
