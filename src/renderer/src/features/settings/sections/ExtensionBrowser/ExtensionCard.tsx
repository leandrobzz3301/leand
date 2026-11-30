// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/** Fila de una extensión: roles y eventos, sin lógica de datos. */

import type { JSX, KeyboardEvent } from 'react'
import { ToggleSwitch } from '@ui'
import { t } from '@core/i18n'
import styles from '../ExtensionsSection/ExtensionsSection.module.css'
import type { Item } from './types'

export interface ExtensionCardProps {
  item: Item
  enabled: boolean
  expanded: boolean
  onToggle: (next: boolean) => void
  onToggleDetails: () => void
}

export function ExtensionCard({
  item,
  enabled,
  expanded,
  onToggle,
  onToggleDetails
}: ExtensionCardProps): JSX.Element {
  const actionLabel = enabled ? t('settings.desactivar') : t('settings.activar')
  const displayName = item.orphan
    ? t('settings.extension.nombre.huerfano', { name: item.name })
    : item.name

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.target !== event.currentTarget) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onToggleDetails()
  }

  return (
    <div
      className={styles.card}
      data-extension-id={item.id}
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      aria-controls={`extension-data-${item.id}`}
      aria-label={t(expanded ? 'settings.extension.contraer' : 'settings.extension.desplegar', { name: item.name })}
      onClick={onToggleDetails}
      onKeyDown={onKeyDown}
    >
      <span className={styles.cardName}>{displayName}</span>
      <span className={styles.cardMeta}>
        {item.orphan ? null : (
          <span onClick={(event) => event.stopPropagation()}>
            <ToggleSwitch
              checked={enabled}
              onChange={onToggle}
              label={`${actionLabel} ${item.name}`}
            />
          </span>
        )}
      </span>
    </div>
  )
}
