// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Tests del resolver de drop del sistema dnd: un drag de tab que aterriza en
 * un strip se reordena (misma strip) o se mueve (otra strip), sin duplicar.
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { tabsStore, panelTab } from '../src/renderer/src/features/tabs/store'
import { defaultDropResolver } from '../src/renderer/src/features/dnd/resolver'

beforeEach(() => {
  tabsStore.hydrate({})
})

describe('defaultDropResolver', () => {
  it('reordena dentro de la misma strip a la posición final del indicador', () => {
    tabsStore.spawnTab('left', panelTab('mi-ext:uno', 'Uno'))
    tabsStore.spawnTab('left', panelTab('mi-ext:dos', 'Dos'), { activate: false })
    tabsStore.spawnTab('left', panelTab('mi-ext:tres', 'Tres'), { activate: false })

    defaultDropResolver(
      { type: 'tab', stripId: 'left', tabId: 'panel:mi-ext:tres' },
      { stripId: 'left', index: 0 }
    )
    const strip = tabsStore.getStrip('left')!
    expect(strip.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:tres',
      'panel:mi-ext:uno',
      'panel:mi-ext:dos'
    ])
  })

  it('mueve la tab a otra strip en la posición indicada', () => {
    tabsStore.spawnTab('bottom', panelTab('mi-ext:terminal', 'Terminal'))
    tabsStore.spawnTab('center', panelTab('otra-ext:panel', 'Panel'), { activate: false })

    defaultDropResolver(
      { type: 'tab', stripId: 'bottom', tabId: 'panel:mi-ext:terminal', label: 'Terminal' },
      { stripId: 'center', index: 0 }
    )
    expect(tabsStore.getStrip('bottom')!.tabs).toHaveLength(0)
    const center = tabsStore.getStrip('center')!
    expect(center.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:terminal',
      'panel:otra-ext:panel'
    ])
    expect(center.activeId).toBe('panel:mi-ext:terminal')
  })

  it('drop sobre un slot en modo frame (append) deja [original, drageada]', () => {
    tabsStore.spawnTab('right', panelTab('otra-ext:panel', 'Panel'))
    tabsStore.spawnTab('bottom', panelTab('mi-ext:terminal', 'Terminal'))

    defaultDropResolver(
      { type: 'tab', stripId: 'bottom', tabId: 'panel:mi-ext:terminal', label: 'Terminal' },
      { stripId: 'right', index: 1 }
    )
    const right = tabsStore.getStrip('right')!
    expect(right.tabs.map((t) => t.id)).toEqual([
      'panel:otra-ext:panel',
      'panel:mi-ext:terminal'
    ])
    expect(right.activeId).toBe('panel:mi-ext:terminal')
  })

  it('usa la posición REAL de la tab como origen, no el stripId stale del payload', () => {
    tabsStore.spawnTab('center', panelTab('mi-ext:uno', 'Uno'))
    tabsStore.spawnTab('left', panelTab('mi-ext:dos', 'Dos'), { activate: false })

    defaultDropResolver(
      { type: 'tab', stripId: 'bottom', tabId: 'panel:mi-ext:uno' },
      { stripId: 'left', index: 1 }
    )
    expect(tabsStore.getStrip('center')!.tabs).toHaveLength(0)
    const left = tabsStore.getStrip('left')!
    expect(left.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:dos',
      'panel:mi-ext:uno'
    ])
    expect(left.activeId).toBe('panel:mi-ext:uno')
  })

  it('no-op si la tab no existe (drag fantasma)', () => {
    tabsStore.spawnTab('right', panelTab('otra-ext:panel', 'Panel'))
    defaultDropResolver(
      { type: 'tab', stripId: 'left', tabId: 'ghost' },
      { stripId: 'right', index: 0 }
    )
    expect(tabsStore.getStrip('right')!.tabs).toHaveLength(1)
  })
})
