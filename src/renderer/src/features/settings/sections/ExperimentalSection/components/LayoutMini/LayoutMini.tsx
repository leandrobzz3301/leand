// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Miniatura del layout: los cuatro slots del propio shell, en su posición,
 * como interruptores. Los ids salen de `SLOT_IDS` y las etiquetas del catálogo
 * i18n del layout; acá no se repite ningún nombre ni texto.
 */

import type { JSX } from 'react'
import { SLOT_IDS, SLOT_LABEL_KEYS } from '@features/layout'
import { t } from '@core/i18n'
import type { StripSlot } from '@services/tabStripSettings'
import styles from './LayoutMini.module.css'

export interface LayoutMiniProps {
  /** Qué slots muestran la barra de tabs con una sola tab. */
  values: Record<StripSlot, boolean>
  /** El toggle pide el estado nuevo para ese slot. */
  onToggle: (slot: StripSlot, next: boolean) => void
}

export function LayoutMini({ values, onToggle }: LayoutMiniProps): JSX.Element {
  return (
    <div className={styles.mini} role="group" aria-label={t('settings.tabs.strip.titulo')}>
      {SLOT_IDS.map((slot) => {
        const label = t(SLOT_LABEL_KEYS[slot])
        const on = values[slot]
        return (
          <button
            key={slot}
            type="button"
            className={[styles.cell, styles[slot], on ? styles.on : null]
              .filter(Boolean)
              .join(' ')}
            data-on={on ? '' : undefined}
            aria-pressed={on}
            aria-label={label}
            title={label}
            onClick={() => onToggle(slot, !on)}
          >
            <span className={styles.strip} aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
