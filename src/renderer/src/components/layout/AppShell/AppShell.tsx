// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { type JSX, type ReactNode } from 'react'
import { TooltipHost } from '@services/tooltips'
import { NotificationHost } from '@features/notifications/NotificationHost'
import { ModalHost } from '@features/modals/ModalHost'
import { EffectsOverlay } from '@services/effects'
import { OverlayHost } from '@services/events/OverlayHost'
import { ThemeBackground } from './ThemeBackground'
import styles from './AppShell.module.css'

interface AppShellProps {
  children: ReactNode
}

/**
 * Módulo de layout — estructura base de la ventana:
 * titlebar arriba + contenido que llena el resto + hosts genéricos.
 */
export function AppShell({ children }: AppShellProps): JSX.Element {
  return (
    <div className={styles.shell}>
      <ThemeBackground />
      {/* Fondo que aporta el pack (cielo, niebla): detrás del contenido. */}
      <OverlayHost layer="background" />
      {children}
      {/* Capa de efectos de los eventos SEF (canvas + niebla). `pointer-events:
          none`, debajo de los modales: no intercepta nada ni suma layout. */}
      <EffectsOverlay />
      <TooltipHost />
      <NotificationHost />
      <ModalHost />
    </div>
  )
}
