// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Bandeja del sistema del cascarón.
 *
 * Se crea sólo cuando la sección Sistema activa "ocultar al cerrar". Si no hay
 * icono (o el entorno no soporta bandeja), `createTray` devuelve false y el
 * main NO intercepta el cierre: nunca dejamos una app zombie sin forma de salir.
 */

import { Menu, Tray, nativeImage } from 'electron'
import { t } from '@shared/i18n'
import { getAppIcon } from './app-icon'

let tray: Tray | null = null

/** Crea el ícono. Devuelve false si no se pudo (el cierre queda normal). */
export function createTray(show: () => void, quit: () => void): boolean {
  if (tray) return true
  const icon = getAppIcon()
  if (!icon) return false
  try {
    tray = new Tray(nativeImage.createFromPath(icon))
    tray.setToolTip(t('settings.system.tray.tooltip'))
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: t('settings.system.tray.show'), click: show },
        { type: 'separator' },
        { label: t('settings.system.tray.quit'), click: quit }
      ])
    )
    return true
  } catch {
    tray = null
    return false
  }
}

export function destroyTray(): void {
  tray?.destroy()
  tray = null
}
