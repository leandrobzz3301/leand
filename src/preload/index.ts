// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Preload del SHELL: puente seguro renderer ↔ main.
 *
 * Superficie MÍNIMA: i18n, controles de ventana, extensiones (instalar/listar,
 * elegir archivos, tokenizar, fs escopado y Extension Host) y las roots del
 * workspace (`shell.setRoots`). El renderer corre con contextIsolation +
 * sandbox, sin nodeIntegration.
 */

import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { I18N_IPC, SHELL_IPC, WINDOW_CONTROLS_IPC, type WindowApi } from '@shared/window-controls'
import { APP_IPC } from '@shared/app'
import {
  UPDATES_IPC,
  type CheckLatestRequest,
  type ReleaseInfo,
  type UpdateCheckResponse,
  type UpdaterState
} from '@shared/updates'
import { SETTINGS_IPC, type SettingsApi } from '@shared/settings'
import { VAULT_IPC } from '@shared/vault'
import {
  EXTENSIONS_IPC,
  EXT_FS_IPC,
  EXTENSION_HOST_IPC,
  type DynamicTokenizeRequest,
  type DynamicTokenizeResult,
  type HostCommandRequest,
  type HostCommandResponse,
  type HostEnsureRequest,
  type HostEnsureResponse,
  type HostEventMessage,
  type HostInvokeRequest,
  type HostInvokeResult,
  type HostSimpleResponse,
  type HostTreeChildrenRequest,
  type HostTreeChildrenResponse,
  type HostTreeSelectRequest,
  type HostTreeSelectResponse,
  type HostViewMessageRequest,
  type HostViewRequest,
  type HostResolveViewResponse,
  type InstallSefResponse,
  type InstalledExtensionInfo,
  type PickSefResponse,
  type ReadPackageFileResponse,
  type ScopedFsReadResponse,
  type ScopedFsWriteRequest,
  type TokenizeRequest,
  type TokenizeResult,
  type UninstallResponse
} from '@shared/extensions'

const api: WindowApi = {
  i18n: {
    setLocale: (locale) => ipcRenderer.send(I18N_IPC.setLocale, locale)
  },
  windowControls: {
    minimize: () => ipcRenderer.send(WINDOW_CONTROLS_IPC.minimize),
    toggleMaximize: () => ipcRenderer.send(WINDOW_CONTROLS_IPC.toggleMaximize),
    close: () => ipcRenderer.send(WINDOW_CONTROLS_IPC.close),
    isMaximized: () => ipcRenderer.invoke(WINDOW_CONTROLS_IPC.isMaximized) as Promise<boolean>,
    setTitleBarOverlay: (options) => ipcRenderer.send(WINDOW_CONTROLS_IPC.setTitleBarOverlay, options),
    onMaximizedChange: (callback) => {
      const listener = (_event: IpcRendererEvent, maximized: boolean): void => {
        callback(maximized)
      }
      ipcRenderer.on(WINDOW_CONTROLS_IPC.maximizedChanged, listener)
      return () => {
        ipcRenderer.removeListener(WINDOW_CONTROLS_IPC.maximizedChanged, listener)
      }
    }
  },
  /**
   * Workspace del shell. Publica las roots al main para que el jail de fs de
   * extensiones sepa qué puede tocar. `[]` = sin workspace (fail-closed).
   */
  shell: {
    setRoots: (roots: string[]) => ipcRenderer.invoke(SHELL_IPC.setRoots, roots) as Promise<void>
  },
  /** Estado del vault activo: el main resuelve la ruta, el renderer no. */
  vault: {
    load: () => ipcRenderer.invoke(VAULT_IPC.load) as Promise<Record<string, string>>,
    save: (key: string, value: string | null) =>
      ipcRenderer.invoke(VAULT_IPC.save, key, value) as Promise<void>,
    clear: () => ipcRenderer.invoke(VAULT_IPC.clear) as Promise<void>
  },
  /** Preferencias del shell (sección Sistema de Ajustes). */
  settings: {
    setHideOnClose: (value: boolean) =>
      ipcRenderer.invoke(SETTINGS_IPC.setHideOnClose, value) as Promise<void>
  } satisfies SettingsApi,
  extensions: {
    installSef: (path: string) =>
      ipcRenderer.invoke(EXTENSIONS_IPC.installSef, { path }) as Promise<InstallSefResponse>,
    uninstall: (id: string) =>
      ipcRenderer.invoke(EXTENSIONS_IPC.uninstall, { id }) as Promise<UninstallResponse>,
    listInstalled: () =>
      ipcRenderer.invoke(EXTENSIONS_IPC.listInstalled) as Promise<InstalledExtensionInfo[]>,
    extensionsDir: () => ipcRenderer.invoke(EXTENSIONS_IPC.extensionsDir) as Promise<string>,
    setDir: (dir: string) => ipcRenderer.invoke(EXTENSIONS_IPC.setDir, dir) as Promise<void>,
    resetDir: () => ipcRenderer.invoke(EXTENSIONS_IPC.resetDir) as Promise<void>,
    openDir: () => ipcRenderer.invoke(EXTENSIONS_IPC.openDir) as Promise<string | null>,
    /**
     * loader de extensiones: lee manifest/runtime/assets del paquete instalado.
     * El main valida que la ruta no salga de userData/extensions (canal
     * `extensions:read-package-file`).
     */
    readPackageFile: (path: string) =>
      ipcRenderer.invoke(EXTENSIONS_IPC.readPackageFile, { path }) as Promise<ReadPackageFileResponse>,
    pickSef: () => ipcRenderer.invoke(EXTENSIONS_IPC.pickSef) as Promise<PickSefResponse>,
    tokenize: (request: TokenizeRequest) =>
      ipcRenderer.invoke(EXTENSIONS_IPC.tokenize, request) as Promise<TokenizeResult>,
    tokenizeDynamic: (request: DynamicTokenizeRequest) =>
      ipcRenderer.invoke(EXTENSIONS_IPC.tokenizeDynamic, request) as Promise<DynamicTokenizeResult>,
    /** FS enjaulado: el main valida manifest + roots en CADA llamada. */
    fsFor: (extensionId: string) => ({
      readFile: (path: string) =>
        ipcRenderer.invoke(EXT_FS_IPC.read, { extensionId, path }) as Promise<ScopedFsReadResponse>,
      writeFile: (path: string, content: string) =>
        ipcRenderer.invoke(EXT_FS_IPC.write, {
          extensionId,
          path,
          content
        } satisfies ScopedFsWriteRequest) as Promise<{ success: boolean; error?: string }>
    }),
    /**
     * Extension Host: ejecución del CÓDIGO de la extensión en su proceso.
     * El renderer nunca habla con ese proceso — el main valida y rutea.
     */
    host: {
      ensure: (request: HostEnsureRequest) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.ensure, request) as Promise<HostEnsureResponse>,
      resolveView: (request: HostViewRequest) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.resolveView, request) as Promise<HostResolveViewResponse>,
      treeChildren: (request: HostTreeChildrenRequest) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.treeChildren, request) as Promise<HostTreeChildrenResponse>,
      treeSelect: (request: HostTreeSelectRequest) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.treeSelect, request) as Promise<HostTreeSelectResponse>,
      disposeView: (request: HostViewRequest) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.disposeView, request) as Promise<HostSimpleResponse>,
      viewMessage: (request: HostViewMessageRequest) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.viewMessage, request) as Promise<HostSimpleResponse>,
      executeCommand: (request: HostCommandRequest) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.executeCommand, request) as Promise<HostCommandResponse>,
      shutdown: (id: string) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.shutdown, { id }) as Promise<HostSimpleResponse>,
      webviewUrl: (request: HostViewRequest) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.webviewUrl, request) as Promise<string>,
      panelUrl: (request: { id: string; panelId: string }) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.panelUrl, request) as Promise<string>,
      panelClose: (request: { id: string; panelId: string }) =>
        ipcRenderer.invoke(EXTENSION_HOST_IPC.panelClose, request) as Promise<HostSimpleResponse>,
      onEvent: (listener: (message: HostEventMessage) => void) => {
        const handler = (_event: IpcRendererEvent, payload: HostEventMessage): void =>
          listener(payload)
        ipcRenderer.on(EXTENSION_HOST_IPC.event, handler)
        return () => {
          ipcRenderer.removeListener(EXTENSION_HOST_IPC.event, handler)
        }
      },
      onInvoke: (listener: (request: HostInvokeRequest) => void) => {
        const handler = (_event: IpcRendererEvent, payload: HostInvokeRequest): void =>
          listener(payload)
        ipcRenderer.on(EXTENSION_HOST_IPC.invoke, handler)
        return () => {
          ipcRenderer.removeListener(EXTENSION_HOST_IPC.invoke, handler)
        }
      },
      respondInvoke: (result: HostInvokeResult) =>
        ipcRenderer.send(EXTENSION_HOST_IPC.invokeResult, result),
      signalReady: () => ipcRenderer.send(EXTENSION_HOST_IPC.uiReady),
      setTelemetryEnabled: (enabled: boolean) =>
        ipcRenderer.send(EXTENSION_HOST_IPC.telemetry, { enabled })
    }
  }
,
  updates: {
    getLatest: () => ipcRenderer.invoke(UPDATES_IPC.getLatest) as Promise<UpdateCheckResponse>,
    checkLatest: (repo?: string) =>
      ipcRenderer.invoke(UPDATES_IPC.checkLatest, { repo } satisfies CheckLatestRequest) as Promise<UpdateCheckResponse>,
    updaterState: () => ipcRenderer.invoke(UPDATES_IPC.updaterStateGet) as Promise<UpdaterState>,
    updaterCheck: () => ipcRenderer.invoke(UPDATES_IPC.updaterCheck) as Promise<UpdaterState>,
    updaterDownload: () => ipcRenderer.invoke(UPDATES_IPC.updaterDownload) as Promise<UpdaterState>,
    updaterInstall: () => ipcRenderer.invoke(UPDATES_IPC.updaterInstall) as Promise<void>,
    onRelease: (listener: (release: ReleaseInfo) => void) => {
      const handler = (_event: IpcRendererEvent, release: ReleaseInfo): void => listener(release)
      ipcRenderer.on(UPDATES_IPC.onRelease, handler)
      return () => ipcRenderer.removeListener(UPDATES_IPC.onRelease, handler)
    },
    onUpdaterState: (listener: (state: UpdaterState) => void) => {
      const handler = (_event: IpcRendererEvent, state: UpdaterState): void => listener(state)
      ipcRenderer.on(UPDATES_IPC.onUpdaterState, handler)
      return () => ipcRenderer.removeListener(UPDATES_IPC.onUpdaterState, handler)
    }
  },
  app: {
    uninstall: () => ipcRenderer.invoke(APP_IPC.uninstall)
  }
}

/**
 * Handoff ONE-SHOT de la API.
 *
 * Antes quedaba en `window.api` para siempre, así que cualquier bundle de
 * extensión (o XSS) podía usar el bridge completo. El renderer la captura en
 * `services/api.ts` antes de cargar extensiones; después de eso `takeApi()`
 * devuelve null.
 */
let apiTaken = false
contextBridge.exposeInMainWorld('__takeApi', () => {
  if (apiTaken) return null
  apiTaken = true
  return api
})
