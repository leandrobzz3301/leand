// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Contrato IPC de preferencias del SHELL (sección Sistema de Ajustes).
 *
 * El renderer es dueño del valor persistido (igual que idioma/keymap) y el
 * main recibe una copia validada: es quien decide, al cerrar la ventana, si
 * la oculta en la bandeja o deja que el cierre continúe.
 */

/** El renderer sincroniza al main la preferencia de ocultar al cerrar. */
export const SETTINGS_IPC = {
  setHideOnClose: 'settings:set-hide-on-close'
} as const

export interface SettingsApi {
  setHideOnClose: (value: boolean) => Promise<void>
}
