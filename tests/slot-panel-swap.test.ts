// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Toggle de un panel lateral: abrir otro panel REEMPLAZA el que se está viendo,
 * no apila una tab nueva. Los ids son de extensión: el shell no conoce paneles
 * propios.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('@services/extensions', () => ({
  ExtensionRegistry: {
    getPanel: (id: string) => ({ id, title: id }),
    subscribe: (): (() => void) => () => {}
  }
}))

vi.mock('@features/dnd', () => ({
  dndStore: { on: vi.fn(), off: vi.fn(), setTarget: vi.fn(), setResolver: vi.fn(), state: () => null },
  installDragHeaderDetection: vi.fn(),
  useDndState: vi.fn(() => ({ phase: 'idle', payload: null, target: null })),
  useDropZone: vi.fn(() => ({ ref: vi.fn() })),
  defaultDropResolver: vi.fn(),
  installDefaultDropResolver: vi.fn(),
  DragGhost: vi.fn(),
  SplitOverlay: vi.fn()
}))

import { splitTreeStore } from '@features/layout/splitTree'
import { panelTab, tabsStore } from '@features/tabs'
import { toggleSlotPanel } from '@features/layout/actions'

function tabIds(slot: 'left' | 'right' | 'bottom'): string[] {
  return tabsStore.getStrip(slot)?.tabs.map((t) => t.id) ?? []
}

beforeEach(() => {
  for (const stripId of Object.keys(tabsStore.getAll())) tabsStore.removeStrip(stripId)
  for (const slot of ['left', 'center', 'right', 'bottom'] as const) {
    for (const leaf of splitTreeStore.leavesOf(slot)) splitTreeStore.removeStrip(leaf)
  }
})

describe('toggle de panel lateral — un panel por slot', () => {
  it('abrir otro panel REEMPLAZA el que se está viendo (no apila tabs)', () => {
    toggleSlotPanel('left', 'mi-ext:lista')
    expect(tabIds('left')).toEqual(['panel:mi-ext:lista'])

    toggleSlotPanel('left', 'mi-ext:detalle')
    expect(tabIds('left')).toEqual(['panel:mi-ext:detalle'])
    expect(splitTreeStore.firstLeafOf('left')).toBe('left')
    expect(tabsStore.getStrip('left')?.activeId).toBe('panel:mi-ext:detalle')
    expect(tabsStore.getStrip('left')?.tabs).toHaveLength(1)
  })

  it('reemplaza en el MISMO índice cuando el panel convive con otra tab', () => {
    splitTreeStore.ensureRoot('left')
    tabsStore.spawnTab('left', panelTab('mi-ext:uno', 'Uno'))
    tabsStore.spawnTab('left', panelTab('mi-ext:dos', 'Dos'))
    tabsStore.spawnTab('left', panelTab('mi-ext:tres', 'Tres'))
    tabsStore.activateTab('left', 'panel:mi-ext:dos')
    expect(tabIds('left')).toEqual([
      'panel:mi-ext:uno',
      'panel:mi-ext:dos',
      'panel:mi-ext:tres'
    ])

    toggleSlotPanel('left', 'otra-ext:panel')
    expect(tabIds('left')).toEqual([
      'panel:mi-ext:uno',
      'panel:otra-ext:panel',
      'panel:mi-ext:tres'
    ])
    expect(tabsStore.getStrip('left')?.activeId).toBe('panel:otra-ext:panel')
  })

  it('el botón del panel abierto lo CIERRA (y si era la única, oculta el slot)', () => {
    toggleSlotPanel('left', 'mi-ext:lista')
    expect(splitTreeStore.isSlotOpen('left')).toBe(true)
    toggleSlotPanel('left', 'mi-ext:lista')
    expect(tabIds('left')).toEqual([])
    expect(splitTreeStore.isSlotOpen('left')).toBe(false)
  })

  it('reemplaza un panel aunque la tab activa sea otra tab de panel del split', () => {
    toggleSlotPanel('right', 'mi-ext:chat')
    toggleSlotPanel('right', 'otra-ext:panel')
    expect(tabIds('right')).toEqual(['panel:otra-ext:panel'])
  })
})
