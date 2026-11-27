// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Módulo compartido (main + preload + renderer).
 *
 * Un único lugar define los canales IPC y la forma de la API del cascarón:
 * i18n, controles de ventana, extensiones y el estado del workspace del shell.
 * Así el contrato no puede desincronizarse entre procesos.
 */
import type { AccountApi } from './account'
import type { ExtensionsApi } from './extensions'
import type { MarketApi } from './market'
import type { SettingsApi } from './settings'

export const WINDOW_CONTROLS_IPC = {
  minimize: 'window-controls:minimize',
  toggleMaximize: 'window-controls:toggle-maximize',
  close: 'window-controls:close',
  isMaximized: 'window-controls:is-maximized',
  maximizedChanged: 'window-controls:maximized-changed',
  setTitleBarOverlay: 'window-controls:set-titlebar-overlay'
} as const

/** i18n: el renderer sincroniza el idioma activo con el proceso main. */
export const I18N_IPC = {
  setLocale: 'i18n:setLocale'
} as const

/**
 * Estado del workspace del SHELL.
 *
 * Antes las roots llegaban como efecto colateral de `lsp:set-workspace`: al
 * quitar el LSP, el jail de permisos de extensiones se quedaba sin roots y
 * negaba TODO silenciosamente. Este canal es la fuente explícita: el renderer
 * lo llama al arrancar (y cada vez que cambia el workspace) con las mismas
 * roots que usa para el layout.
 */
export const SHELL_IPC = {
  setRoots: 'shell:set-roots'
} as const

export interface I18nApi {
  setLocale: (locale: import('./i18n').Locale) => void
}

/** Estilo del overlay donde el OS dibuja los botones nativos (min/max/close). */
export interface TitleBarOverlayOptions {
  color?: string
  symbolColor?: string
  height?: number
}

/**
 * API expuesta por el preload para controlar la ventana.
 * Los botones nativos (min/max/close) los dibuja el OS vía `titleBarOverlay`;
 * esta API queda para acciones programáticas y para sincronizar el color del
 * overlay con el tema.
 */
export interface WindowControlsApi {
  minimize: () => void
  toggleMaximize: () => void
  close: () => void
  isMaximized: () => Promise<boolean>
  /** Suscribirse a cambios de maximizado. Devuelve unsubscriber. */
  onMaximizedChange: (callback: (maximized: boolean) => void) => () => void
  /** Actualiza el color del overlay de botones nativos (match con el tema). */
  setTitleBarOverlay: (options: TitleBarOverlayOptions) => void
}

/** API del estado del workspace shared con el proceso main. */
export interface ShellApi {
  /**
   * Publica las roots abiertas. El main las usa como jail de fs de extensiones;
   * pasar `[]` significa "sin workspace" (no amplía permisos).
   */
  setRoots: (roots: string[]) => Promise<void>
}

/** API global que el preload expone en `window.api`. */
export interface WindowApi {
  /** i18n: mantiene el idioma del proceso main en sync con el renderer. */
  i18n: I18nApi
  windowControls: WindowControlsApi
  /** Extensiones SEF: instalar/listar/tokenize + Extension Host. */
  extensions: ExtensionsApi
  /**
   * Cuenta y tienda de extensiones: son parte del sistema de extensiones, no
   * del IDE. El MarketPanel original necesita ambas para Tienda / Mías.
   */
  account: AccountApi
  market: MarketApi
  /** Workspace del shell (roots para el jail de extensiones). */
  shell: ShellApi
  /** Estado persistido DENTRO del vault activo. */
  vault: import('./vault').VaultStorageApi
  /** Preferencias del shell (sección Sistema de Ajustes). */
  settings: SettingsApi
}
