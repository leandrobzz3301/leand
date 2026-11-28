// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Al desinstalar una extensión, el caché de módulos de SUS paneles se invalida.
 * Así una reinstalación con el mismo id importa el bundle nuevo en vez de
 * seguir usando el componente anterior. Los demás paneles no se tocan.
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { ExtensionRegistry } from '../src/renderer/src/services/extensions'
import {
  _resetPanelModulesForTests,
  loadedPanel,
  loadPanelComponent
} from '../src/renderer/src/features/layout/components/PanelHost/panelModules'
import { installPanelModuleCleanup } from '../src/renderer/src/features/layout/registry'
import type { PanelEntry } from '../src/renderer/src/features/layout'

function Old(): null { return null }
function New(): null { return null }
function Untouched(): null { return null }

beforeEach(() => _resetPanelModulesForTests())

describe('ciclo de vida del caché de paneles', () => {
  it('el evento de remoción lleva los paneles de la extensión', () => {
    const ext = `ext-${Math.random()}`
    const a = `${ext}.a`
    const b = `${ext}.b`
    ExtensionRegistry.registerPanel({ id: a, title: 'A' } as PanelEntry, ext)
    ExtensionRegistry.registerPanel({ id: b, title: 'B' } as PanelEntry, ext)

    let removed: string[] = []
    const off = ExtensionRegistry.subscribeToRemoval((event) => {
      if (event.extensionId === ext) removed = event.panelIds
    })
    ExtensionRegistry.unregister(ext)
    off()

    expect(removed.sort()).toEqual([a, b].sort())
  })

  it('desinstalar invalida solo los paneles propios y permite recargar el nuevo bundle', async () => {
    const off = installPanelModuleCleanup()
    const ext = `ext-${Math.random()}`
    const panelId = `${ext}.panel`
    const otherId = `other-${Math.random()}`
    const oldEntry = { id: panelId, title: 'Demo', load: async () => Old } as PanelEntry
    const otherEntry = { id: otherId, title: 'Otro', load: async () => Untouched } as PanelEntry

    ExtensionRegistry.registerPanel(oldEntry, ext)
    ExtensionRegistry.registerPanel(otherEntry)

    expect(await loadPanelComponent(oldEntry)).toBe(Old)
    expect(await loadPanelComponent(otherEntry)).toBe(Untouched)

    ExtensionRegistry.unregister(ext)

    expect(loadedPanel(panelId)).toBeNull()
    expect(loadedPanel(otherId)).toBe(Untouched)

    // Reinstalar con el MISMO id pero otro componente: se carga el nuevo.
    const newEntry = { id: panelId, title: 'Demo', load: async () => New } as PanelEntry
    ExtensionRegistry.registerPanel(newEntry, ext)
    expect(await loadPanelComponent(newEntry)).toBe(New)

    ExtensionRegistry.unregister(ext)
    ExtensionRegistry.unregisterPanel(otherId)
    off()
  })
})
