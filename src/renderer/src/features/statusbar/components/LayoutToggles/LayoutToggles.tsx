// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * LayoutToggles — botones de la statusbar para mostrar/ocultar slots.
 *
 * Son toggles de VISIBILIDAD del slot completo, no de un panel puntual:
 *  - Activo = el slot está abierto (el árbol de splits tiene raíz).
 *  - Click con slot abierto → lo oculta por completo.
 *  - Click con slot cerrado → lo abre (y restaura el último panel que el
 *    usuario tuvo ahí, si alguna extensión registró uno).
 *
 * El estado se lee del store real (`isSlotOpen`), no de la proyección legacy
 * `slots`: así un slot abierto pero vacío se ve activo y se puede ocultar.
 */

import { type ComponentType, type JSX } from 'react'
import { productIcon } from '@services/productIcons/components'
import { CenterPanelViewIcon } from '@ui'
import { useLayout, toggleSlotVisibility } from '@features/layout'
import type { SlotId } from '@features/layout'
import styles from './LayoutToggles.module.css'

import { t } from '@core/i18n'
/**
 * Por slot: ícono del estado inactivo (cerrado) y del estado activo (abierto).
 */
const TOGGLES: Array<{
  slot: SlotId
  label: string
  Icon: ComponentType<{ size?: number }>
  OpenIcon: ComponentType<{ size?: number }>
}> = [
  {
    slot: 'left',
    get label() {
      return t('statusbar.toggle.left')
    },
    Icon: productIcon('panel-left'),
    OpenIcon: productIcon('panel-left-open')
  },
  {
    slot: 'bottom',
    get label() {
      return t('statusbar.toggle.bottom')
    },
    Icon: productIcon('panel-bottom'),
    OpenIcon: productIcon('panel-bottom-open')
  },
  {
    slot: 'center',
    get label() {
      return t('statusbar.toggle.center')
    },
    Icon: productIcon('center-panel'),
    OpenIcon: productIcon('center-panel')
  },
  {
    slot: 'right',
    get label() {
      return t('statusbar.toggle.right')
    },
    Icon: productIcon('panel-right'),
    OpenIcon: productIcon('panel-right-open')
  }
]

export function LayoutToggles(): JSX.Element {
  const { isSlotOpen } = useLayout()

  return (
    <div className={styles.group} role="group" aria-label={t('statusbar.visibilidad.de.paneles')}>
      {TOGGLES.map(({ slot, label, Icon, OpenIcon }) => {
        const open = isSlotOpen(slot)
        return (
          <button
            key={slot}
            type="button"
            className={[styles.btn, open ? styles.active : null].filter(Boolean).join(' ')}
            onClick={() => toggleSlotVisibility(slot)}
            title={`${open ? t('statusbar.ocultar') : t('statusbar.mostrar')} ${label.toLowerCase()}`}
            aria-label={label}
            aria-pressed={open}
          >
            {slot === 'center' ? (
              <CenterPanelViewIcon size={17} active={open} />
            ) : open ? (
              <OpenIcon size={17} />
            ) : (
              <Icon size={17} />
            )}
          </button>
        )
      })}
    </div>
  )
}
