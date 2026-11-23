// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Barra de menú mínima de la titlebar del cascarón.
 *
 * Solo Ajustes y Salir. Los dropdowns se pintan con el ContextMenu global
 * de @ui.
 */

import { useCallback, useRef, useState, type JSX } from 'react'
import { ContextMenu, type ContextMenuItem } from '@ui'
import { api } from '@services/api'
import styles from './MenuBar.module.css'

import { t } from '@core/i18n'

interface MenuBarProps {
  onOpenSettings?: () => void
}

export function MenuBar({ onOpenSettings }: MenuBarProps): JSX.Element {
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null)
  const hamRef = useRef<HTMLButtonElement>(null)

  const close = useCallback(() => setAnchor(null), [])

  const toggleMenu = useCallback((): void => {
    if (anchor) {
      close()
      return
    }
    const button = hamRef.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    setAnchor({ x: rect.left, y: rect.bottom + 2 })
  }, [anchor, close])

  const items: ContextMenuItem[] = [
    {
      label: t('statusbar.ajustes'),
      onClick: () => {
        close()
        onOpenSettings?.()
      }
    },
    {
      label: t('menu.file.closeWindow'),
      shortcut: 'Alt+F4',
      separatorBefore: true,
      onClick: () => {
        close()
        api?.windowControls.close()
      }
    }
  ]

  return (
    <div className={styles.menubar} role="menubar" aria-label={t('titlebar.menu.de.la.aplicacion')}>
      <div className={styles.menu}>
        <button
          ref={hamRef}
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={!!anchor}
          aria-label={t('titlebar.menu.de.la.aplicacion')}
          className={[styles.button, anchor ? styles.buttonOpen : null].filter(Boolean).join(' ')}
          onClick={toggleMenu}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <line x1="4" y1="7" x2="20" y2="7" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="17" x2="20" y2="17" />
          </svg>
        </button>
      </div>
      {anchor ? (
        <ContextMenu items={items} x={anchor.x} y={anchor.y} trigger={hamRef.current} onClose={close} />
      ) : null}
    </div>
  )
}
