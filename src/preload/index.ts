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
import { ACCOUNT_IPC, type AccountApi } from '@shared/account'
import { MARKET_IPC, type MarketApi } from '@shared/market'
import { I18N_IPC, SHELL_IPC, WINDOW_CONTROLS_IPC, type WindowApi } from '@shared/window-controls'
import { SETTINGS_IPC, type SettingsApi } from '@shared/settings'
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
  type InstallVsixResponse,
  type InstalledExtensionInfo,
  type PickSefResponse,
  type PickVsixResponse,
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
  /** Preferencias del shell (sección Sistema de Ajustes). */
  settings: {
    setHideOnClose: (value: boolean) =>
      ipcRenderer.invoke(SETTINGS_IPC.setHideOnClose, value) as Promise<void>
  } satisfies SettingsApi,
  /** Cuenta Leand: la usa el panel de extensiones para Tienda / Mías. */
  account: {
    requestCode: (req: Parameters<AccountApi['requestCode']>[0]) =>
      ipcRenderer.invoke(ACCOUNT_IPC.requestCode, req),
    verifyCode: (req: Parameters<AccountApi['verifyCode']>[0]) =>
      ipcRenderer.invoke(ACCOUNT_IPC.verifyCode, req),
    current: (accountId: string) => ipcRenderer.invoke(ACCOUNT_IPC.current, accountId),
    update: (accountId: string, req: Parameters<AccountApi['update']>[1]) =>
      ipcRenderer.invoke(ACCOUNT_IPC.update, accountId, req),
    acceptLegal: (req: Parameters<AccountApi['acceptLegal']>[0]) =>
      ipcRenderer.invoke(ACCOUNT_IPC.acceptLegal, req),
    listAccounts: () => ipcRenderer.invoke(ACCOUNT_IPC.listAccounts),
    setDefault: (accountId: string) => ipcRenderer.invoke(ACCOUNT_IPC.setDefault, accountId),
    removeAccount: (accountId: string) => ipcRenderer.invoke(ACCOUNT_IPC.removeAccount, accountId)
  } satisfies AccountApi,
  /** Tienda de extensiones: metadata + releases + instalación desde repo. */
  market: {
    search: (req: Parameters<MarketApi['search']>[0]) => ipcRenderer.invoke(MARKET_IPC.search, req),
    categories: () => ipcRenderer.invoke(MARKET_IPC.categories),
    get: (slug: string) => ipcRenderer.invoke(MARKET_IPC.get, slug),
    mine: (accountId: string) => ipcRenderer.invoke(MARKET_IPC.mine, accountId),
    upsert: (accountId: string, req: Parameters<MarketApi['upsert']>[1]) =>
      ipcRenderer.invoke(MARKET_IPC.upsert, accountId, req),
    remove: (accountId: string, slug: string) =>
      ipcRenderer.invoke(MARKET_IPC.remove, accountId, slug),
    rate: (accountId: string, req: Parameters<MarketApi['rate']>[1]) =>
      ipcRenderer.invoke(MARKET_IPC.rate, accountId, req),
    ratings: (accountId: string | null, slug: string) =>
      ipcRenderer.invoke(MARKET_IPC.ratings, accountId, slug),
    report: (accountId: string, req: Parameters<MarketApi['report']>[1]) =>
      ipcRenderer.invoke(MARKET_IPC.report, accountId, req),
    uploadImage: (accountId: string, image: Parameters<MarketApi['uploadImage']>[1]) =>
      ipcRenderer.invoke(MARKET_IPC.uploadImage, accountId, image),
    resolveRelease: (input: Parameters<MarketApi['resolveRelease']>[0]) =>
      ipcRenderer.invoke(MARKET_IPC.resolveRelease, input),
    install: (accountId: string | null, slug: string) =>
      ipcRenderer.invoke(MARKET_IPC.install, accountId, slug),
    refresh: (accountId: string) => ipcRenderer.invoke(MARKET_IPC.refresh, accountId)
  } satisfies MarketApi,
  extensions: {
    installSef: (path: string) =>
      ipcRenderer.invoke(EXTENSIONS_IPC.installSef, { path }) as Promise<InstallSefResponse>,
    installVsix: (path: string) =>
      ipcRenderer.invoke(EXTENSIONS_IPC.installVsix, { path }) as Promise<InstallVsixResponse>,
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
    pickVsix: () => ipcRenderer.invoke(EXTENSIONS_IPC.pickVsix) as Promise<PickVsixResponse>,
    retranslateVsix: () =>
      ipcRenderer.invoke(EXTENSIONS_IPC.retranslateVsix) as Promise<{
        success: boolean
        updated: string[]
        skipped: string[]
      }>,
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
