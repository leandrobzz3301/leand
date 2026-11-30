// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Rebinds de atajos sobre los COMANDOS del shell.
 *
 * El motor de atajos (`services/shortcuts`) no se toca: cada comando del
 * registry declara su `keybinding` y el registry lo registra en el motor. Acá
 * solo se **re-registran** los comandos que el usuario cambió
 * (`allowOverwrite: true`, que además limpia el atajo viejo — ver
 * `commands/registry.ts`). No hay perfiles ni esquemas: el combo de fábrica
 * es el que declara cada comando.
 */

import { commandRegistry } from '@services/commands'
import { formatCombo } from '@services/shortcuts'
import { msg } from '@core/i18n'
import {
  getPersistedKeymapOverrides,
  persistKeymapOverrides,
  type KeymapOverrides
} from '@services/storage'

/**
 * Combos de fábrica (los que declara el código), capturados una vez y antes de
 * aplicar cualquier rebind: es a lo que vuelve "reiniciar" un comando.
 */
const originals = new Map<string, string | null>()
let originalsCaptured = false

function captureOriginals(): void {
  if (originalsCaptured) return
  for (const command of commandRegistry.list()) {
    originals.set(command.id, command.keybinding ?? null)
  }
  originalsCaptured = true
}

/** Re-registra un comando con otro combo (o sin ninguno). */
function applyToCommand(id: string, key: string | null): boolean {
  const command = commandRegistry.get(id)
  if (!command) return false
  const next = { ...command }
  if (key) next.keybinding = key
  else delete next.keybinding
  commandRegistry.register(next, { allowOverwrite: true })
  return true
}

/** Aplica los rebinds guardados sobre los combos declarados por los comandos. */
export function restoreKeybindingOverrides(
  overrides: KeymapOverrides = getPersistedKeymapOverrides()
): void {
  for (const [id, key] of Object.entries(overrides)) applyToCommand(id, key)
}

/** Rebind manual de un comando (persistido). `key = null` lo deja sin atajo. */
export function setCommandKeybinding(id: string, key: string | null): boolean {
  captureOriginals()
  if (!applyToCommand(id, key)) return false
  const overrides = getPersistedKeymapOverrides()
  overrides[id] = key
  persistKeymapOverrides(overrides)
  return true
}

/** Saca el override y devuelve el comando a su combo de fábrica. */
export function resetCommandKeybinding(id: string): void {
  captureOriginals()
  const overrides = getPersistedKeymapOverrides()
  if (id in overrides) {
    delete overrides[id]
    persistKeymapOverrides(overrides)
  }
  const original = originals.get(id)
  if (original !== undefined) applyToCommand(id, original)
}

export interface KeybindingRow {
  command: string
  title: string
  category?: string
  /** Combo efectivo (o `null` si el comando no tiene atajo). */
  combo: string | null
  /** El mismo combo listo para mostrar (`Ctrl+Shift+P`). */
  display: string
  /** true = tiene un rebind manual. */
  overridden: boolean
  /** Combo de fábrica (para el "reiniciar"). */
  original: string | null
}

/** Vista de los atajos efectivos (para Ajustes → Atajos). */
export function listKeybindings(): KeybindingRow[] {
  captureOriginals()
  const overrides = getPersistedKeymapOverrides()
  return commandRegistry.list().map((command) => {
    const combo = command.keybinding ?? null
    return {
      command: command.id,
      // Traducido (la paleta ya lo hace con `msg`): sin esto la UI mostraba la
      // CLAVE cruda, tipo `core.cambia.tema`.
      title: msg(command.title),
      category: command.category,
      combo,
      display: combo ? formatCombo(combo) : '',
      overridden: Object.prototype.hasOwnProperty.call(overrides, command.id),
      original: originals.get(command.id) ?? null
    }
  })
}
