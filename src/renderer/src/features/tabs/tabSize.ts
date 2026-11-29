// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Ancho fijo OPCIONAL para las tabs (todos los strips: centro, laterales,
 * inferior). Desactivado por defecto: cada tab mide su contenido como siempre.
 *
 * Store PURO (sin importar React), igual que `dock.ts`: lo consume el
 * `TabStrip` y el panel de Ajustes. Lee y escribe bajo demanda con
 * `lsGet`/`lsSet`, el mismo storage del vault que usa el resto del cascarón,
 * y notifica a los suscriptores para que las barras se repinten al instante.
 */

import { lsGet, lsRemove, lsSet } from '@services/storage'

const ENABLED_KEY = 'tabs-fixed-width'
const WIDTH_KEY = 'tabs-fixed-width-px'
const CENTER_KEY = 'tabs-center-label'

/** Rango del ancho configurable (px). */
export const TAB_WIDTH_MIN = 80
export const TAB_WIDTH_MAX = 320
export const TAB_WIDTH_DEFAULT = 140

export function clamp(width: number): number {
  return Math.min(TAB_WIDTH_MAX, Math.max(TAB_WIDTH_MIN, Math.round(width)))
}

const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // Suscriptor roto no tumba a los demás.
    }
  }
}

/** ¿Las tabs usan ancho fijo? */
export function isTabWidthFixed(): boolean {
  return lsGet<unknown>(ENABLED_KEY) === true
}

/** Ancho fijo configurado (px), esté o no activo. */
export function getTabWidth(): number {
  try {
    const raw = Number.parseInt(String(lsGet<unknown>(WIDTH_KEY) ?? ''), 10)
    if (Number.isFinite(raw)) return clamp(raw)
  } catch {
    // Sin storage: valor por defecto.
  }
  return TAB_WIDTH_DEFAULT
}

/** Activa/desactiva el modo. Persiste y notifica (idempotente). */
export function setTabWidthFixed(next: boolean): void {
  if (isTabWidthFixed() === next) return
  lsSet(ENABLED_KEY, next)
  emit()
}

/** Fija el ancho (acotado al rango). Persiste y notifica. */
export function setTabWidth(next: number): void {
  const clamped = clamp(next)
  if (getTabWidth() === clamped) return
  lsSet(WIDTH_KEY, clamped)
  emit()
}

export function toggleTabWidthFixed(): void {
  setTabWidthFixed(!isTabWidthFixed())
}

/** ¿Centrar el texto de la tab cuando hay ancho fijo? */
export function isTabLabelCentered(): boolean {
  return lsGet<unknown>(CENTER_KEY) === true
}

/** Activa/desactiva el centrado del texto (sólo tiene efecto con ancho fijo). */
export function setTabLabelCentered(next: boolean): void {
  if (isTabLabelCentered() === next) return
  lsSet(CENTER_KEY, next)
  emit()
}

export function subscribeToTabWidth(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Solo tests: resetea las claves sin tocar otros storage. */
export function _resetTabWidthForTests(): void {
  lsRemove(ENABLED_KEY)
  lsRemove(WIDTH_KEY)
  lsRemove(CENTER_KEY)
  listeners.clear()
}
