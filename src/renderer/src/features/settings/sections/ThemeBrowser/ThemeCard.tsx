// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/** Tarjeta presentacional de un tema. No conoce filtros ni el storage. */

import type { JSX } from 'react'
import { useT } from '@core/i18n'
import { ExtensionRegistry, type RegisteredThemeEntry } from '@services/extensions'
import { themeModeLabel } from './themeMode'
import { swatchGradient } from './helpers'
import styles from './ThemeBrowser.module.css'

export interface ThemeCardProps {
  theme: RegisteredThemeEntry
  isActive: boolean
  onActivate: (id: string) => void
}

export function ThemeCard({ theme, isActive, onActivate }: ThemeCardProps): JSX.Element {
  const t = useT()
  const extension = theme.isBuiltin ? null : ExtensionRegistry.getExtension(theme.extensionId)
  const extensionName = theme.isBuiltin
    ? t('settings.leand')
    : (extension?.name ?? theme.extensionId)
  const author = theme.isBuiltin
    ? t('settings.leand')
    : (extension?.author?.trim() || extensionName)

  return (
    <button
      type="button"
      className={[styles.card, isActive ? styles.cardActive : null]
        .filter(Boolean)
        .join(' ')}
      data-theme-id={theme.id}
      onClick={() => onActivate(theme.id)}
      title={`${theme.name} · ${extensionName} (${theme.type})`}
    >
      <span className={styles.cardName}>{theme.name}</span>
      <span className={styles.cardSource}>{extensionName}</span>
      <div
        className={styles.swatches}
        style={{ backgroundImage: swatchGradient(theme) }}
        aria-hidden="true"
      />
      <span className={styles.cardMeta}>
        <span className={[styles.badge, theme.type === 'light' ? styles.badgeLight : null]
          .filter(Boolean)
          .join(' ')}>
          {themeModeLabel(theme.type, t)}
        </span>
        {author !== extensionName ? <span className={styles.author}>{author}</span> : null}
      </span>
    </button>
  )
}
