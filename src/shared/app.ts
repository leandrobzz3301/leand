// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/** Ciclo de vida de la app expuesto al renderer (canales + contrato). */

export const APP_IPC = {
  /** Desinstala la app del sistema con el mecanismo nativo del formato. */
  uninstall: 'app:uninstall'
} as const

export type UninstallMethod = 'dev' | 'nsis' | 'appimage' | 'deb' | 'portable' | 'unsupported'

export interface UninstallResult {
  ok: boolean
  method: UninstallMethod
  error?: string
}

export interface AppApi {
  /**
   * Desinstala la app del sistema. En éxito, la app se cierra sola (el
   * desinstalador necesita que el proceso termine para borrar sus archivos).
   * Si devuelve `ok: false`, la app sigue abierta y hay que mostrar `error`.
   */
  uninstall: () => Promise<UninstallResult>
}
