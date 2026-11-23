// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Toggles genéricos de paneles. El shell no trae paneles propios: los toggles
 * que queden deben apuntar a ids contribuidos por extensiones.
 */

import { describe, expect, it } from 'vitest'
import { LAYOUT_TOGGLES } from '../src/renderer/src/features/layout/panelToggles'
import { parseComboSpec } from '../src/renderer/src/services/shortcuts/key'

const IDE_PANELS = [
  'chat', 'explorer', 'search', 'browser', 'debug', 'notes',
  'social', 'tabs', 'problems', 'terminal', 'git', 'welcome'
]

describe('LAYOUT_TOGGLES', () => {
  it('no trae paneles del IDE', () => {
    const panelIds = LAYOUT_TOGGLES.map((toggle) => toggle.panelId)
    for (const panelId of IDE_PANELS) expect(panelIds).not.toContain(panelId)
  })

  it('ids únicos', () => {
    const ids = LAYOUT_TOGGLES.map((toggle) => toggle.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('cada toggle tiene un combo válido y ÚNICO', () => {
    const combos = LAYOUT_TOGGLES.map((toggle) => {
      expect(toggle.keybinding, toggle.id).toBeTruthy()
      return parseComboSpec(toggle.keybinding ?? '').combo
    })
    expect(new Set(combos).size).toBe(combos.length)
  })

  it('los slots son de los que el layout conoce', () => {
    for (const toggle of LAYOUT_TOGGLES) {
      expect(['left', 'right', 'center', 'bottom']).toContain(toggle.slot)
    }
  })
})
