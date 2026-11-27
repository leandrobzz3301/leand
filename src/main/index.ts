// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Punto de entrada del SHELL.
 *
 * Sólo se registran aquí los servicios del cascarón: ventana e i18n,
 * extensiones (instalar/listar/tokenize + Extension Host), el esquema
 * `leand-ext://`, el almacenamiento del host y el workspace del shell
 * (`shell:set-roots`, que es la fuente de las roots del jail de permisos).
 */

import { app, BrowserWindow, Menu, ipcMain, shell } from 'electron'
import { I18N_IPC, SHELL_IPC } from '@shared/window-controls'
import { setLocale } from '@shared/i18n'
import { registerWindowControlsIpc } from './ipc/window-controls'
import { registerAccountIpc } from './account'
import { registerMarketIpc } from './ipc/market'
import { flushAllTokens } from './supabaseClient'
import { registerExtensionsIpc } from './ipc/extensions'
import { registerExtensionFsIpc, setPermissionWorkspaceRoots } from './extensions/permissions'
import { registerVaultIpc } from './ipc/vault'
import {
  registerExtensionHostIpc,
  registerExtensionScheme,
  shutdownExtensionHosts
} from './ipc/extension-host'
import { installShutdownHandler } from './shutdown'
import { markQuitting, registerSettingsIpc } from './settings'
import { loadLocalEnv } from './env'
import { createMainWindow, isAppLocalUrl } from './windows/main-window'
import { applyChromiumSwitches, registerGpuFallback } from './perf/startup'

// Switches de Chromium/Electron (GPU, memoria) ANTES de ready.
applyChromiumSwitches()

// Si la GPU muere en Linux, relanzar UNA vez con software rendering.
registerGpuFallback()

// Esquema de las extensiones (`leand-ext://`: webviews y assets de paquetes).
// DEBE registrarse antes de `ready`.
registerExtensionScheme()

app.setName('leand-shell')
if (process.platform === 'linux') {
  app.setDesktopName('leand-shell.desktop')
}

// Instancia única: si ya hay una app corriendo, se enfoca su ventana.
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  /** Re-muestra la ventana (también si quedó oculta en la bandeja). */
  const showMainWindow = (): void => {
    const main = BrowserWindow.getAllWindows()[0]
    if (!main) return
    if (main.isMinimized()) main.restore()
    if (!main.isVisible()) main.show()
    main.focus()
  }

  /** Salida desde la bandeja: marca el cierre real y hace el shutdown ordenado. */
  const quitApp = (): void => {
    markQuitting()
    app.quit()
  }

  app.on('second-instance', () => showMainWindow())

  app.whenReady().then(() => {
    // SIN menú de aplicación: los atajos útiles (Recargar, DevTools, F11) se
    // reponen en `main-window.ts` con `before-input-event`, sin volver a
    // habilitar el zoom de Chromium sobre toda la UI.
    Menu.setApplicationMenu(null)

    // .env local (sólo desarrollo): el entorno real siempre gana.
    loadLocalEnv()

    // Idioma activo: lo persiste el renderer y lo aplica el main.
    ipcMain.on(I18N_IPC.setLocale, (_event, locale: unknown) => {
      if (locale === 'es' || locale === 'en') setLocale(locale)
    })

    /**
     * Workspace del shell → jail de extensiones.
     *
     * El renderer publica las roots aquí al arrancar y en cada cambio de
     * workspace. Antes este trabajo lo hacía `lsp:set-workspace`; sin LSP el
     * jail se quedaba sin roots y negaba TODO. Fail-closed: si el payload no
     * es una lista de strings, se publican cero roots.
     */
    ipcMain.handle(SHELL_IPC.setRoots, (_event, roots: unknown) => {
      const clean = Array.isArray(roots)
        ? roots.filter((root): root is string => typeof root === 'string' && root.length > 0)
        : []
      setPermissionWorkspaceRoots(clean)
    })

    registerWindowControlsIpc()
    registerSettingsIpc(showMainWindow, quitApp)
    registerAccountIpc()
    registerMarketIpc()
    registerExtensionsIpc()
    registerExtensionFsIpc()
    registerVaultIpc()
    registerExtensionHostIpc()

    // Links externos (target=_blank) se abren en el navegador del sistema,
    // nunca en una ventana nueva de Electron.
    app.on('web-contents-created', (_event, contents) => {
      contents.setWindowOpenHandler(({ url }) => {
        // El dev server (HMR) jamás se abre afuera.
        if (!isAppLocalUrl(url) && (url.startsWith('http://') || url.startsWith('https://'))) {
          void shell.openExternal(url)
        }
        return { action: 'deny' }
      })
      contents.on('will-navigate', (event, url) => {
        if (isAppLocalUrl(url)) return
        event.preventDefault()
        if (url.startsWith('http://') || url.startsWith('https://')) {
          void shell.openExternal(url)
        }
      })
    })

    createMainWindow()

    // macOS: re-crear la ventana al activar el dock; si quedó oculta en la
    // bandeja, mostrarla en vez de crear otra.
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
      else showMainWindow()
    })
  })

  // El cierre real (incluido "Salir" de la bandeja) desactiva la intercepción
  // de `close` de la ventana: `app.quit()` NO debe ser frenado por hide-to-tray.
  app.on('before-quit', () => markQuitting())

  // Cierre ordenado: se espera a que los extension hosts terminen antes de
  // dejar morir el proceso. El shell no tiene tokens ni search servers, pero
  // `runShutdown` espera esos hooks: se declaran explícitamente como no-op.
  installShutdownHandler(app, {
    flushTokens: flushAllTokens,
    shutdownHosts: shutdownExtensionHosts,
    stopSearchServers: () => undefined
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
