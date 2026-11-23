// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Keymaps del cascarón: solo comandos del shell (paleta, ajustes, tema,
 * toggles de layout). Lo que no existe se reporta, nunca se inventa.
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { commandRegistry } from '../src/renderer/src/services/commands/registry'
import { shortcuts } from '../src/renderer/src/services/shortcuts'
import { KEYMAP_PRESETS, applyKeymap, resetKeymap, listKeybindings } from '../src/renderer/src/services/keybindings'

const COMMANDS = [
  { id: 'palette.open', title: 'Paleta', category: 'Shell', keybinding: 'mod+shift+p' },
  { id: 'layout.toggleLeft', title: 'Panel izquierdo', category: 'Layout', keybinding: 'mod+b' },
  { id: 'layout.toggleRight', title: 'Panel derecho', category: 'Layout', keybinding: 'mod+alt+b' },
  { id: 'layout.toggleBottom', title: 'Panel inferior', category: 'Layout', keybinding: 'mod+j' },
  { id: 'theme.cycle', title: 'Tema', category: 'Apariencia', keybinding: 'mod+alt+t' }
]

function registerSamples(): void {
  for (const command of COMMANDS) {
    commandRegistry.register({ ...command, run: () => undefined }, { allowOverwrite: true })
  }
}

function comboOf(id: string): string | undefined {
  return commandRegistry.get(id)?.keybinding
}

function engineCombosFor(id: string): string[] {
  return shortcuts
    .getAll()
    .filter((entry) => entry.actions.some((action) => action.id === `command:${id}`))
    .map((entry) => entry.combo)
}

describe('keymaps — presets del shell', () => {
  beforeEach(() => {
    for (const command of commandRegistry.list()) commandRegistry.unregister(command.id)
    registerSamples()
  })

  it('aplicar VS Code / JetBrains cambia el combo del comando', () => {
    applyKeymap('vscode', { persist: false })
    expect(comboOf('layout.toggleLeft')).toBe('mod+b')

    applyKeymap('jetbrains', { persist: false })
    expect(comboOf('layout.toggleLeft')).toBe('alt+1')
    expect(comboOf('layout.toggleBottom')).toBe('alt+6')
  })

  it('el atajo VIEJO no queda vivo al re-mapear', () => {
    applyKeymap('jetbrains', { persist: false })
    expect(engineCombosFor('layout.toggleLeft')).toEqual(['alt+1'])
    expect(engineCombosFor('layout.toggleLeft')).not.toContain('mod+b')
  })

  it('reporta los comandos que todavía no existen, sin inventarlos', () => {
    const result = applyKeymap('vscode', { persist: false })
    const existing = KEYMAP_PRESETS.vscode.bindings.filter((binding) =>
      commandRegistry.get(binding.command)
    ).length
    expect(result.applied).toBe(existing)
    // `app.openSettings` no está registrado en este test: se reporta, no se crea.
    expect(result.missing).toContain('app.openSettings')
    expect(commandRegistry.get('app.openSettings')).toBeNull()
  })

  it('reset vuelve al keymap de Leand', () => {
    applyKeymap('jetbrains', { persist: false })
    expect(comboOf('layout.toggleLeft')).toBe('alt+1')
    resetKeymap()
    expect(comboOf('layout.toggleLeft')).toBe('mod+b')
    expect(comboOf('theme.cycle')).toBe('mod+alt+t')
  })

  it('los presets no usan macOS', () => {
    for (const preset of Object.values(KEYMAP_PRESETS)) {
      for (const binding of preset.bindings) {
        if (!binding.key) continue
        expect(binding.key).not.toMatch(/\b(meta|cmd|command)\b/)
      }
    }
  })

  it('el preset de VS Code usa su chord real', () => {
    applyKeymap('vscode', { persist: false })
    expect(comboOf('layout.toggleRight')).toBe('ctrl+k b')
    const rows = listKeybindings()
    expect(rows.find((row) => row.command === 'layout.toggleRight')?.display).toBe('Ctrl+K B')
  })

  it('listKeybindings refleja el estado efectivo (con display)', () => {
    const rows = listKeybindings()
    const save = rows.find((row) => row.command === 'theme.cycle')
    expect(save?.combo).toBe('mod+alt+t')
    expect(save?.display).toContain('T')
  })
})
