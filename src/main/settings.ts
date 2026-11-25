// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Preferencias del shell en el proceso main.
 *
 * El renderer persiste el valor (igual que idioma/keymap) y acá recibe una
 * copia validada por IPC. Este módulo decide dos cosas:
 *  - si el cierre de la ventana se transforma en `hide()` (bandeja), y
 *  - si la app está saliendo de verdad, para no frenar `app.quit()`.
 */

import { ipcMain } from 'electron'
import { SETTINGS_IPC } from '@shared/settings'
import { createTray, destroyTray } from './windows/tray'

let hideOnClose = false
let quitting = false

export function shouldHideOnClose(): boolean {
  return hideOnClose
}

/** Se llama desde `before-quit` y desde "Salir" del menú de la bandeja. */
export function markQuitting(): void {
  quitting = true
}

export function isQuitting(): boolean {
  return quitting
}

/**
 * Registra el canal de la sección Sistema. `showWindow` re-muestra la ventana
 * oculta; `quitApp` hace el cierre ordenado (nunca `app.exit()`).
 */
export function registerSettingsIpc(showWindow: () => void, quitApp: () => void): void {
  ipcMain.handle(SETTINGS_IPC.setHideOnClose, (_event, value: unknown) => {
    if (typeof value !== 'boolean') return
    // Sin bandeja no hay a dónde ocultar: no interceptar el cierre.
    if (value && !createTray(showWindow, quitApp)) return
    if (!value) destroyTray()
    hideOnClose = value
  })
}
