// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Store de la preferencia experimental de la Activity Bar: desactivar una de
 * las dos barras. Misma familia que el resto del shell: se lee y se escribe
 * bajo demanda con `lsGet`/`lsSet`, sobre el storage del vault activo.
 */

import { lsGet, lsRemove, lsSet } from '@services/storage'
import type { DisabledActivitySide } from './types'

const KEY = 'activitybar-disabled-side'

type Listener = () => void
const listeners = new Set<Listener>()

export function normalizeDisabledSide(raw: unknown): DisabledActivitySide {
  return raw === 'left' || raw === 'right' ? raw : 'none'
}

function emit(): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // Suscriptor roto no tumba a los demás.
    }
  }
}

export function getDisabledActivitySide(): DisabledActivitySide {
  return normalizeDisabledSide(lsGet<unknown>(KEY))
}

/** Sólo una barra puede estar desactivada: el valor es un enum, no una lista. */
export function setDisabledActivitySide(next: DisabledActivitySide): void {
  const value = normalizeDisabledSide(next)
  if (getDisabledActivitySide() === value) return
  lsSet(KEY, value)
  emit()
}

export function subscribeToActivityBarSettings(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Solo tests. */
export function _resetActivityBarSettingsForTests(): void {
  lsRemove(KEY)
  listeners.clear()
}
