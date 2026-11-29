// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { ProductIcon } from '@services/productIcons/components'
import { useEffect, useRef, useState, type JSX } from 'react'
import { SearchBar } from './components/SearchBar'
import { ExtensionItems } from './components/ExtensionItems/ExtensionItems'
import { LayoutToggles } from './components/LayoutToggles/LayoutToggles'
import { NotificationsHistoryPanel } from '@features/notifications/NotificationsHistoryPanel'
import {
  showAnchoredModal,
  anchoredModalId,
  subscribeToModals,
  type AnchoredRect
} from '@services/modals'
import styles from './StatusBar.module.css'

import { t } from '@core/i18n'
interface StatusBarProps {
  onOpenSettings: () => void
}

/** Key del popover de historial en el registry de modales (para toggle). */
const NOTIFICATIONS_POPOVER_KEY = 'notifications-history'

/**
 * Barra de estado inferior del cascarón. Izquierda: items de extensiones.
 * Centro: SearchBar (paleta de comandos), flotante absoluto. Derecha: toggles
 * de visibilidad de slots, items de extensiones, notificaciones y ajustes.
 */
export function StatusBar({ onOpenSettings }: StatusBarProps): JSX.Element {
  const bellRef = useRef<HTMLButtonElement | null>(null)
  const [popoverOpen, setPopoverOpen] = useState(false)

  useEffect(
    () =>
      subscribeToModals(() => {
        setPopoverOpen(anchoredModalId(NOTIFICATIONS_POPOVER_KEY) !== null)
      }),
    []
  )

  const toggleNotifications = (): void => {
    const button = bellRef.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    const anchor: AnchoredRect = {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height
    }
    showAnchoredModal({
      key: NOTIFICATIONS_POPOVER_KEY,
      title: t('statusbar.notificaciones'),
      anchor,
      trigger: button,
      width: 300,
      hideHeader: true,
      render: () => <NotificationsHistoryPanel />
    })
  }

  return (
    <footer className={styles.bar} data-chrome-bar="statusbar" aria-label={t('statusbar.barra.de.estado')}>
      <div className={styles.group}>
        {/* Items que las extensiones crean con `window.createStatusBarItem`. */}
        <ExtensionItems alignment="left" />
      </div>

      {/* SearchBar flotante: centrado absoluto respecto al .bar. */}
      <SearchBar />

      <div className={[styles.group, styles.groupRight].join(' ')}>
        <ExtensionItems alignment="right" />
        <LayoutToggles />
        <span className={styles.separator} aria-hidden="true" />
        <button
          ref={bellRef}
          type="button"
          className={styles.chipBtn}
          aria-label={t('statusbar.historial.de.notificaciones')}
          aria-expanded={popoverOpen}
          title={t('statusbar.notificaciones')}
          onClick={toggleNotifications}
        >
          <ProductIcon id="bell" size={14} />
        </button>
        <button
          type="button"
          className={styles.chipBtn}
          aria-label={t('statusbar.ajustes')}
          title={t('statusbar.ajustes')}
          onClick={onOpenSettings}
        >
          <ProductIcon id="settings-gear" size={14} />
        </button>
      </div>
    </footer>
  )
}
