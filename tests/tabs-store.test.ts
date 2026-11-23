// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Tests del sistema de tabs del cascarón: solo tabs de panel.
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { tabsStore, panelTab } from '../src/renderer/src/features/tabs/store'

describe('tabsStore — spawn/close/activate', () => {
  beforeEach(() => {
    tabsStore.hydrate({})
  })

  it('spawnea tabs y activa la última por defecto', () => {
    tabsStore.spawnTab('left', panelTab('mi-ext:lista', 'Lista'))
    tabsStore.spawnTab('left', panelTab('mi-ext:detalle', 'Detalle'))
    const strip = tabsStore.getStrip('left')!
    expect(strip.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:lista',
      'panel:mi-ext:detalle'
    ])
    expect(strip.activeId).toBe('panel:mi-ext:detalle')
  })

  it('no duplica tabs con el mismo id (solo activa)', () => {
    tabsStore.spawnTab('center', panelTab('mi-ext:uno', 'Uno'))
    tabsStore.spawnTab('center', panelTab('otra-ext:dos', 'Dos'))
    tabsStore.spawnTab('center', panelTab('otra-ext:dos', 'Dos'))
    const strip = tabsStore.getStrip('center')!
    expect(strip.tabs).toHaveLength(2)
    expect(strip.activeId).toBe('panel:otra-ext:dos')
  })

  it('cierra la tab y activa el vecino', () => {
    tabsStore.spawnTab('center', panelTab('mi-ext:uno', 'Uno'))
    tabsStore.spawnTab('center', panelTab('mi-ext:dos', 'Dos'), { activate: false })
    tabsStore.spawnTab('center', panelTab('mi-ext:tres', 'Tres'), { activate: false })
    const removed = tabsStore.closeTab('center', 'panel:mi-ext:dos')
    expect(removed?.panelId).toBe('mi-ext:dos')
    const strip = tabsStore.getStrip('center')!
    expect(strip.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:uno',
      'panel:mi-ext:tres'
    ])
    expect(strip.activeId).toBe('panel:mi-ext:uno')
  })

  it('cierra el activo y activa el siguiente panel', () => {
    tabsStore.spawnTab('center', panelTab('mi-ext:uno', 'Uno'))
    tabsStore.spawnTab('center', panelTab('mi-ext:dos', 'Dos'), { activate: false })
    tabsStore.closeTab('center', 'panel:mi-ext:uno')
    const strip = tabsStore.getStrip('center')!
    expect(strip.activeId).toBe('panel:mi-ext:dos')
  })
})

describe('tabsStore — reorder y move entre strips', () => {
  beforeEach(() => {
    tabsStore.hydrate({})
  })

  it('reorderTab usa POSICIÓN FINAL (0 = primera)', () => {
    tabsStore.spawnTab('center', panelTab('mi-ext:uno', 'Uno'))
    tabsStore.spawnTab('center', panelTab('mi-ext:dos', 'Dos'), { activate: false })
    tabsStore.spawnTab('center', panelTab('mi-ext:tres', 'Tres'), { activate: false })
    tabsStore.reorderTab('center', 2, 0)
    const strip = tabsStore.getStrip('center')!
    expect(strip.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:tres',
      'panel:mi-ext:uno',
      'panel:mi-ext:dos'
    ])
  })

  it('moveTabToStrip mueve la tab (no duplica) y la activa en destino', () => {
    tabsStore.spawnTab('left', panelTab('mi-ext:lista', 'Lista'))
    tabsStore.spawnTab('right', panelTab('otra-ext:chat', 'Chat'))
    const ok = tabsStore.moveTabToStrip('left', 'panel:mi-ext:lista', 'right', 0)
    expect(ok).toBe(true)
    expect(tabsStore.getStrip('left')!.tabs).toHaveLength(0)
    const right = tabsStore.getStrip('right')!
    expect(right.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:lista',
      'panel:otra-ext:chat'
    ])
    expect(right.activeId).toBe('panel:mi-ext:lista')
  })

  it('findTab localiza una tab en cualquier strip', () => {
    tabsStore.spawnTab('bottom', panelTab('mi-ext:panel', 'Panel'))
    expect(tabsStore.findTab('panel:mi-ext:panel')?.stripId).toBe('bottom')
    expect(tabsStore.findTab('nope')).toBeNull()
  })
})

describe('helpers de specs', () => {
  it('panelTab construye un spec de panel correcto', () => {
    const p = panelTab('mi-ext:panel', 'Panel')
    expect(p).toMatchObject({
      id: 'panel:mi-ext:panel',
      kind: 'panel',
      panelId: 'mi-ext:panel',
      label: 'Panel'
    })
  })
})
