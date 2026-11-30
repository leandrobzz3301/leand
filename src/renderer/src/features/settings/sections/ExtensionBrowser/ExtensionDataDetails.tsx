// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Ficha desplegable de una extensión: quién la hizo, qué versión dejó datos y
 * qué aporta al shell. El contenido de esos datos NO se muestra acá; se gestiona
 * desde el menú contextual de la extensión.
 */

import { useEffect, useState, type JSX, type MouseEvent } from 'react'
import { IconButton } from '@ui'
import { ProductIcon } from '@services/productIcons/components'
import { t } from '@core/i18n'
import { dataSize, listData, subscribeToExtensionData } from '@services/extensionData'
import styles from './ExtensionDataDetails.module.css'

export interface ExtensionDataTarget {
  id: string
  namespace: string
  author: string
  version: string
  contributions: string
}

function sizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function ExtensionDataDetails({ id, namespace, author, version, contributions, onMenu }: ExtensionDataTarget & { onMenu: (event: MouseEvent<HTMLButtonElement>) => void }): JSX.Element {
  const [, setTick] = useState(0)

  useEffect(() => subscribeToExtensionData(() => setTick((value) => value + 1)), [])

  const count = listData(namespace).length
  const bytes = dataSize(namespace)

  return (
    <div className={styles.details} id={`extension-data-${id}`}>
      <div className={styles.info}>
        <span>{t('settings.extension.detalle.autor', { author })}</span>
        <span>{t('settings.extension.detalle.version', { version })}</span>
        <span>{t('settings.extension.detalle.aportes', { contributions })}</span>
      </div>
      <div className={styles.footer}>
        <span className={styles.meta}>
          {t('settings.extension.datos.claves', { count })}
          {' · '}
          {t('settings.extension.datos.tamaño', { size: sizeText(bytes) })}
        </span>
        <IconButton
          label={t('settings.extension.acciones')}
          size="sm"
          shape="rounded"
          onClick={onMenu}
        >
          <ProductIcon id="more" size={14} />
        </IconButton>
      </div>
    </div>
  )
}
