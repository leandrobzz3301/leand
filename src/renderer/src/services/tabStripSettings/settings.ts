// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Preferencia experimental: mostrar u ocultar la barra de tabs cuando un slot
 * tiene UNA sola tab. Se decide por slot y se persiste con el mismo storage
 * que el resto del cascarón (`lsGet`/`lsSet`, backing = vault activo).
 */

import { SLOT_IDS, type SlotId } from '@features/layout'
import { lsGet, lsRemove, lsSet } from '@services/storage'

export type StripSlot = SlotId

/** Los cuatro slots vienen del layout: acá no se repiten ids. */
export const STRIP_SLOTS: readonly StripSlot[] = SLOT_IDS

/** Default: igual que el cascarón antes de esta preferencia. */
const DEFAULTS: Record<StripSlot, boolean> = {
  left: false,
  center: true,
  right: false,
  bottom: true
}

function keyOf(slot: StripSlot): string {
  return `tabs-strip-single:${slot}`
}

type Listener = () => void
const listeners = new Set<Listener>()

function emit(): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // Suscriptor roto no tumba a los demás.
    }
  }
}

/** ¿Este slot muestra el strip aunque tenga una sola tab? */
export function showsSingleTabStrip(slot: StripSlot): boolean {
  const stored = lsGet<unknown>(keyOf(slot))
  return stored === null ? DEFAULTS[slot] : stored === true
}

export function setSingleTabStrip(slot: StripSlot, next: boolean): void {
  if (showsSingleTabStrip(slot) === next) return
  lsSet(keyOf(slot), next)
  emit()
}

export function subscribeToTabStripSettings(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Solo tests. */
export function _resetTabStripSettingsForTests(): void {
  for (const slot of STRIP_SLOTS) lsRemove(keyOf(slot))
  listeners.clear()
}
