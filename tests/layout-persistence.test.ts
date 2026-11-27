// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Persistencia del layout del cascarón: defaults vacíos, round trip de tabs de
 * panel y migración de `splitDir` al árbol de splits real.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

const mem = new Map<string, string>()
vi.stubGlobal('window', {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i: number) => [...mem.keys()][i] ?? null,
    get length() {
      return mem.size
    }
  }
})

import { tabsStore } from '../src/renderer/src/features/tabs/store'
import {
  serializeSlots,
  parsePersistedSlots,
  isV2Layout,
  defaultSlots,
  toStripId,
  migrateContentSplits,
  hydrateLayout
} from '../src/renderer/src/features/layout/persistence'
import type { StripState } from '../src/renderer/src/features/tabs/types'

const KEY = 'leand:layout.slots'

function setRaw(value: unknown): void {
  mem.set(KEY, JSON.stringify(value))
}

beforeEach(() => {
  mem.clear()
  tabsStore.hydrate({})
})

describe('layout del cascarón', () => {
  it('el layout por defecto está vacío', () => {
    expect(defaultSlots()).toEqual({ left: null, center: null, right: null, bottom: null })
  })

  it('sin layout guardado NO hay slots abiertos (ni frames vacíos)', () => {
    const { tree } = hydrateLayout()
    expect(tree).toEqual({ left: null, center: null, right: null, bottom: null })
  })

  it('los formatos del IDE (v1) se ignoran: arranca vacío', () => {
    setRaw({ left: 'explorer', center: 'welcome', right: 'chat', bottom: 'innerta-terminal' })
    expect(parsePersistedSlots()).toBeNull()
  })

  it('respeta slots ocultos (null) del formato v2', () => {
    setRaw({
      v: 2,
      slots: { left: null, center: null, right: {
        tabs: [{ id: 'panel:mi-ext:chat', kind: 'panel', panelId: 'mi-ext:chat', label: 'Chat' }],
        activeId: 'panel:mi-ext:chat'
      }, bottom: null }
    })
    const slots = parsePersistedSlots()!
    expect(slots.left).toBeNull()
    expect(slots.center).toBeNull()
    expect(slots.right!.tabs[0].panelId).toBe('mi-ext:chat')
    expect(slots.bottom).toBeNull()
  })

  it('serializa y deserializa multi-tab de paneles (round trip)', () => {
    const defaults = defaultSlots()
    defaults.left = {
      stripId: 'left',
      tabs: [
        { id: 'panel:mi-ext:uno', kind: 'panel', panelId: 'mi-ext:uno', label: 'Uno' },
        { id: 'panel:otra-ext:dos', kind: 'panel', panelId: 'otra-ext:dos', label: 'Dos' }
      ],
      activeId: 'panel:otra-ext:dos'
    }

    const data = serializeSlots(defaults)
    expect(isV2Layout(data)).toBe(true)

    setRaw(data)
    const parsed = parsePersistedSlots()!
    expect(parsed.left!.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:uno',
      'panel:otra-ext:dos'
    ])
    expect(parsed.left!.activeId).toBe('panel:otra-ext:dos')
    expect(parsed.right).toBeNull()
  })

  it('toStripId mapea slot → strip (helper)', () => {
    expect(toStripId('bottom')).toBe('bottom')
  })
})

describe('split del contenido (splitDir)', () => {
  it('round trip: splitDir sobrevive a serializar/parsear', () => {
    const defaults = defaultSlots()
    defaults.right = {
      stripId: 'right',
      tabs: [
        { id: 'panel:mi-ext:panel', kind: 'panel', panelId: 'mi-ext:panel', label: 'Panel' },
        { id: 'panel:mi-ext:detalle', kind: 'panel', panelId: 'mi-ext:detalle', label: 'Detalle' }
      ],
      activeId: 'panel:mi-ext:detalle',
      splitDir: 'row'
    }

    setRaw(serializeSlots(defaults))
    const parsed = parsePersistedSlots()!
    expect(parsed.right!.tabs.map((t) => t.id)).toEqual([
      'panel:mi-ext:panel',
      'panel:mi-ext:detalle'
    ])
    expect(parsed.right!.splitDir).toBe('row')
  })

  it('eleva el contenido dividido a GRUPOS REALES del árbol', () => {
    const slots: Record<string, StripState | null> = {
      right: {
        stripId: 'right',
        tabs: [
          { id: 'panel:mi-ext:panel', kind: 'panel', panelId: 'mi-ext:panel', label: 'Panel' },
          { id: 'panel:mi-ext:detalle', kind: 'panel', panelId: 'mi-ext:detalle', label: 'Detalle' }
        ],
        activeId: 'panel:mi-ext:detalle',
        splitDir: 'row'
      }
    }
    const tree = {
      left: null,
      center: null,
      right: { type: 'leaf' as const, stripId: 'right' },
      bottom: null
    }

    const { slots: migrated, tree: migratedTree, migrated: changed } =
      migrateContentSplits(slots, tree)
    expect(changed).toBe(true)
    expect(migrated.right!.tabs.map((t) => t.id)).toEqual(['panel:mi-ext:panel'])
    expect(migrated['right:split-1']!.tabs.map((t) => t.id)).toEqual(['panel:mi-ext:detalle'])
    expect(migrated['right:split-1']!.activeId).toBe('panel:mi-ext:detalle')
    expect(migratedTree.right).toMatchObject({ type: 'split', dir: 'row' })
    expect(migrated.right!.splitDir).toBeUndefined()

    const again = migrateContentSplits(migrated, migratedTree)
    expect(again.migrated).toBe(false)
    expect(again.tree.right).toEqual(migratedTree.right)
  })
})
