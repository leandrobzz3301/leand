// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Store de la preferencia experimental de la Activity Bar: desactivar una de
 * las dos barras. Patrón del repo: clave propia + getter/setter/subscribe con
 * normalización.
 */

import type { DisabledActivitySide } from './types'

const DISABLED_KEY = 'leand:activitybar-disabled-side'

type Listener = () => void
const listeners = new Set<Listener>()

export function normalizeDisabledSide(raw: unknown): DisabledActivitySide {
  return raw === 'left' || raw === 'right' ? raw : 'none'
}

function read(): DisabledActivitySide {
  try {
    const raw = localStorage.getItem(DISABLED_KEY)
    return raw === null ? 'none' : normalizeDisabledSide(raw)
  } catch {
    return 'none'
  }
}

let disabledSide = read()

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
  return disabledSide
}

/** Sólo una barra puede estar desactivada: el valor es un enum, no una lista. */
export function setDisabledActivitySide(next: DisabledActivitySide): void {
  const value = normalizeDisabledSide(next)
  if (disabledSide === value) return
  disabledSide = value
  try {
    localStorage.setItem(DISABLED_KEY, value)
  } catch { /* sin storage: solo memoria */ }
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
  disabledSide = 'none'
  listeners.clear()
}
