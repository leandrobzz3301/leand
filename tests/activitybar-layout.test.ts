// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Tests del layout drageable de la activity bar (lado + orden por botón).
 * Los botones son contribuidos por extensiones: el shell no trae ninguno.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'

const EXT_BUTTONS = [
  { id: 'mi-ext:uno', label: 'Uno', icon: '', side: 'left', target: 'left', panelId: 'mi-ext:uno', order: 10 },
  { id: 'mi-ext:dos', label: 'Dos', icon: '', side: 'left', target: 'left', panelId: 'mi-ext:dos', order: 20 },
  { id: 'mi-ext:tres', label: 'Tres', icon: '', side: 'left', target: 'left', panelId: 'mi-ext:tres', order: 30 },
  { id: 'otra-ext:cuatro', label: 'Cuatro', icon: '', side: 'left', target: 'left', panelId: 'otra-ext:cuatro', order: 40 },
  { id: 'otra-ext:cinco', label: 'Cinco', icon: '', side: 'left', target: 'left', panelId: 'otra-ext:cinco', order: 50 },
  { id: 'otra-ext:seis', label: 'Seis', icon: '', side: 'left', target: 'left', panelId: 'otra-ext:seis', order: 60 },
  { id: 'mi-ext:derecha-uno', label: 'D1', icon: '', side: 'right', target: 'right', panelId: 'mi-ext:derecha-uno', order: 10 },
  { id: 'mi-ext:derecha-dos', label: 'D2', icon: '', side: 'right', target: 'right', panelId: 'mi-ext:derecha-dos', order: 20 },
  { id: 'otra-ext:derecha-tres', label: 'D3', icon: '', side: 'right', target: 'right', panelId: 'otra-ext:derecha-tres', order: 30 },
  { id: 'otra-ext:derecha-cuatro', label: 'D4', icon: '', side: 'right', target: 'right', panelId: 'otra-ext:derecha-cuatro', order: 40 }
]

vi.mock('@services/extensions', () => ({
  ExtensionRegistry: {
    getActivityButtons: () => EXT_BUTTONS,
    subscribe: (): (() => void) => () => {}
  }
}))

import {
  allActivityButtons,
  getOrderedButtons,
  getToolDockedButtons,
  buttonPosition,
  moveButton,
  resetButtonLayout,
  snapshotButtonLayout,
  restoreButtonLayout,
  subscribeToButtonLayout,
  _resetButtonLayoutForTests
} from '../src/renderer/src/features/activitybar/layout'

// El shell trae UN botón propio: el gestor de extensiones (id `extensions`).
// El resto lo aportan las extensiones (mockeadas arriba).
const ALL_BUTTONS = allActivityButtons()
const byOrder = (a: { order?: number }, b: { order?: number }) => (a.order ?? 0) - (b.order ?? 0)
const LEFT = ALL_BUTTONS.filter((b) => b.side === 'left').sort(byOrder).map((b) => b.id)
const RIGHT = ALL_BUTTONS.filter((b) => b.side === 'right').sort(byOrder).map((b) => b.id)

beforeEach(() => {
  _resetButtonLayoutForTests()
})

describe('activitybar layout — contribuido por extensiones', () => {
  it('respeta lado y orden declarados', () => {
    expect(getOrderedButtons('left').map((b) => b.id)).toEqual(LEFT)
    expect(getOrderedButtons('right').map((b) => b.id)).toEqual(RIGHT)
  })

  it('buttonPosition ubica lado e índice', () => {
    expect(buttonPosition('mi-ext:dos')).toEqual({ side: 'left', index: 1 })
    expect(buttonPosition('otra-ext:derecha-tres')).toEqual({ side: 'right', index: 2 })
    expect(buttonPosition('nope')).toBeNull()
  })
})

describe('activitybar layout — moveButton', () => {
  it('reordena dentro del lado', () => {
    moveButton('otra-ext:cuatro', 'left', 0)
    expect(getOrderedButtons('left').map((b) => b.id)).toEqual([
      'otra-ext:cuatro', ...LEFT.filter((id) => id !== 'otra-ext:cuatro')
    ])
  })

  it('mueve entre barras (cambia el lado)', () => {
    moveButton('otra-ext:derecha-tres', 'left', 1)
    expect(getOrderedButtons('left').map((b) => b.id)).toEqual([
      'mi-ext:uno', 'otra-ext:derecha-tres', ...LEFT.slice(1)
    ])
    expect(getOrderedButtons('right').map((b) => b.id)).toEqual(
      RIGHT.filter((id) => id !== 'otra-ext:derecha-tres')
    )
  })

  it('clampea índices fuera de rango', () => {
    moveButton('mi-ext:uno', 'right', 99)
    expect(getOrderedButtons('right').map((b) => b.id).at(-1)).toBe('mi-ext:uno')
    moveButton('mi-ext:uno', 'right', -5)
    expect(getOrderedButtons('right').map((b) => b.id)[0]).toBe('mi-ext:uno')
  })

  it('no-op si no cambia nada o el id no existe', () => {
    let calls = 0
    const unsub = subscribeToButtonLayout(() => calls++)
    moveButton('mi-ext:dos', 'left', 1)
    moveButton('nope', 'left', 0)
    expect(calls).toBe(0)
    unsub()
  })

  it('emite al mover', () => {
    let calls = 0
    const unsub = subscribeToButtonLayout(() => calls++)
    moveButton('mi-ext:dos', 'left', 0)
    expect(calls).toBe(1)
    unsub()
  })

  it('snapshot/restore para cancelar (Escape)', () => {
    moveButton('otra-ext:derecha-tres', 'left', 0)
    const snap = snapshotButtonLayout()
    moveButton('mi-ext:derecha-uno', 'left', 0)
    expect(getOrderedButtons('left')[0].id).toBe('mi-ext:derecha-uno')
    restoreButtonLayout(snap)
    expect(getOrderedButtons('left')[0].id).toBe('otra-ext:derecha-tres')
  })

  it('reset vuelve a los botones declarados por extensiones', () => {
    moveButton('otra-ext:derecha-tres', 'left', 0)
    resetButtonLayout()
    expect(getOrderedButtons('left').map((b) => b.id)).toEqual(LEFT)
  })

  it('restore inválido no rompe', () => {
    restoreButtonLayout('{{{')
    expect(getOrderedButtons('left')).toHaveLength(LEFT.length)
  })
})

describe('activitybar layout — drag entre barra y ToolDock', () => {
  it('mueve el ÚLTIMO icono de una barra al dock (y lo saca de la barra)', () => {
    const left = getOrderedButtons('left')
    const last = left[left.length - 1]
    moveButton(last.id, 'toolDock', 0)
    expect(getOrderedButtons('left').map((b) => b.id)).not.toContain(last.id)
    expect(getToolDockedButtons().map((b) => b.id)).toEqual([last.id])
    expect(buttonPosition(last.id)).toEqual({ side: 'toolDock', index: 0 })
  })

  it('devuelve el ÚLTIMO botón del dock a la barra', () => {
    moveButton('otra-ext:seis', 'toolDock', 0)
    moveButton('otra-ext:cinco', 'toolDock', 1)
    const dock = getToolDockedButtons()
    const last = dock[dock.length - 1]
    moveButton(last.id, 'left', 99)
    expect(getOrderedButtons('left').map((b) => b.id).at(-1)).toBe(last.id)
    expect(getToolDockedButtons().map((b) => b.id)).not.toContain(last.id)
    expect(buttonPosition(last.id)?.side).toBe('left')
  })

  it('restore del drag devuelve el botón del dock a su barra', () => {
    const snap = snapshotButtonLayout()
    moveButton('otra-ext:seis', 'toolDock', 0)
    expect(getToolDockedButtons()).toHaveLength(1)
    restoreButtonLayout(snap)
    expect(getToolDockedButtons()).toHaveLength(0)
    expect(getOrderedButtons('left').map((b) => b.id)).toContain('otra-ext:seis')
  })
})
