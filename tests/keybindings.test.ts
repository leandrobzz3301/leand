// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Atajos del cascarón: cada comando declara su combo de fábrica y el usuario
 * puede rebindearlo. No hay esquemas ni perfiles: se comprueba que no quede
 * rastro de ellos en la UI, el servicio ni el wizard.
 */

import { existsSync, readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { commandRegistry } from '../src/renderer/src/services/commands/registry'
import { shortcuts } from '../src/renderer/src/services/shortcuts'
import {
  listKeybindings,
  resetCommandKeybinding,
  restoreKeybindingOverrides,
  setCommandKeybinding
} from '../src/renderer/src/services/keybindings'

const src = (rel: string): string => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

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

describe('atajos del shell', () => {
  beforeEach(() => {
    for (const command of commandRegistry.list()) commandRegistry.unregister(command.id)
    registerSamples()
  })

  it('un rebind re-registra el comando y no deja el atajo viejo vivo', () => {
    expect(setCommandKeybinding('layout.toggleLeft', 'alt+1')).toBe(true)
    expect(comboOf('layout.toggleLeft')).toBe('alt+1')
    expect(engineCombosFor('layout.toggleLeft')).toEqual(['alt+1'])
    expect(engineCombosFor('layout.toggleLeft')).not.toContain('mod+b')
  })

  it('reiniciar devuelve el comando a su combo de fábrica', () => {
    setCommandKeybinding('layout.toggleLeft', 'alt+1')
    resetCommandKeybinding('layout.toggleLeft')
    expect(comboOf('layout.toggleLeft')).toBe('mod+b')
    expect(comboOf('theme.cycle')).toBe('mod+alt+t')
  })

  it('restaurar reaplica los rebinds guardados sobre los combos declarados', () => {
    setCommandKeybinding('layout.toggleBottom', 'alt+6')
    commandRegistry.register(
      { ...COMMANDS[3], keybinding: 'mod+j', run: () => undefined },
      { allowOverwrite: true }
    )
    restoreKeybindingOverrides()
    expect(comboOf('layout.toggleBottom')).toBe('alt+6')
  })

  it('listKeybindings refleja el estado efectivo con display y origen', () => {
    const rows = listKeybindings()
    const save = rows.find((row) => row.command === 'theme.cycle')
    expect(save?.combo).toBe('mod+alt+t')
    expect(save?.display).toContain('T')
    expect(save?.original).toBe('mod+alt+t')
  })
})

describe('los esquemas de atajos fueron extirpados', () => {
  it('no queda el módulo de presets ni sus exportaciones', () => {
    expect(
      existsSync(new URL('../src/renderer/src/services/keybindings/presets.ts', import.meta.url))
    ).toBe(false)
    const service = src('src/renderer/src/services/keybindings/index.ts')
    for (const gone of ['applyKeymap', 'KEYMAP_PRESETS', 'getActiveKeymap', 'resetKeymap']) {
      expect(service, gone).not.toContain(gone)
    }
  })

  it('Atajos no muestra selector de esquemas', () => {
    const ui = src('src/renderer/src/features/settings/sections/ShortcutsSection/ShortcutsSection.tsx')
    const css = src('src/renderer/src/features/settings/sections/ShortcutsSection/ShortcutsSection.module.css')
    for (const gone of ['SegmentedTabs', 'preset', 'KEYMAP']) {
      expect(ui, gone).not.toContain(gone)
    }
    expect(css).not.toContain('preset')
  })

  it('el wizard ya no tiene paso de esquemas', () => {
    const steps = src('src/renderer/src/features/onboarding/steps/index.ts')
    const ready = src('src/renderer/src/features/onboarding/steps/fake/ReadyStep.tsx')
    expect(steps).not.toContain('KeymapStep')
    expect(steps).not.toContain("id: 'keymap'")
    expect(ready).not.toContain("stepId: 'keymap'")
    expect(
      existsSync(
        new URL('../src/renderer/src/features/onboarding/steps/fake/KeymapStep.tsx', import.meta.url)
      )
    ).toBe(false)
  })

  it('las claves i18n de esquemas no están en ningún catálogo', () => {
    for (const area of ['settings', 'onboarding']) {
      for (const lang of ['es', 'en']) {
        const raw = src(`src/shared/i18n/catalogs/${lang}/${area}.json`)
        expect(raw).not.toContain('preset')
        expect(raw).not.toContain('esquema')
        expect(raw).not.toContain('perfil.de.atajos')
      }
    }
  })
})
