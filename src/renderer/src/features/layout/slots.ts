// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Slots del layout en un solo lugar: la fuente es `persistence.ts` y acá se
 * asocia cada slot con su etiqueta i18n. Cualquier UI que hable de los cuatro
 * paneles (Ajustes, atajos, akk) usa este mapa en vez de repetir ids o textos.
 */

import type { MessageKey } from '@core/i18n'
import type { SlotId } from './types'

export { SLOT_IDS } from './persistence'

export const SLOT_LABEL_KEYS: Record<SlotId, MessageKey> = {
  left: 'layout.slot.left',
  center: 'layout.slot.center',
  right: 'layout.slot.right',
  bottom: 'layout.slot.bottom'
}
