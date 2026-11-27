// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { api } from '@services/api'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { AppErrorBoundary } from './components/layout/AppErrorBoundary/AppErrorBoundary'
import { ThemeProvider } from '@core/theme/ThemeProvider'
import { initI18n } from '@core/i18n'
import { getPersistedHideOnClose } from '@services/storage'
import { applyStartupTheme } from '@services/extensions/types/themes/bootstrap'
import { setRadiusOverride, clearRadiusOverride } from '@services/extensions/types/themes/logic'
import { prepareContributionStyles } from '@services/extensions'
import { bootLayout, installDefaultPanel } from '@features/layout'
import {
  registerPaletteCommand,
  type LeandRuntimeApi
} from '@services/extensions/runtime/bridge'
import type {
  ExtensionNotificationsApi,
  ExtensionTooltipApi
} from '@services/extensions/extensionApi'
import { setVaultRoots } from '@services/extensions/vaultRoots'
import { bootExtensions } from '@services/extensions/boot'
import {
  getActiveVault,
  hydrateVaultStorage,
  installVaultWebStorage,
  migrateLegacyStorage
} from '@services/vault'
import { bootEvents, registerEventCommands } from '@services/events'
import { initZoomGuard } from './core/zoomGuard'

// Módulos de estilo global (tokens) — se importan aquí, una sola vez.
// Los colores NO viven en CSS: vienen de los theme.json del sistema
// de extensiones (applyStartupTheme los aplica antes del primer paint).
import '@core/theme/tokens.css'
import './styles/global.css'

// Prepara TODAS las hojas de estilo de los tipos de extensión en orden.
// El core no conoce tipos: cada uno declara su id y su prioridad en
// `services/extensions/styles.ts`. El cascade queda determinista sin nombres
// de producto hardcodeados y sin importar el orden de boot de los paquetes.
prepareContributionStyles()

// Puente para bundles .sef: no pueden importar módulos del IDE, así que lo que
// el shell les presta queda en `window.leand`.
//
// `modals` y `dialogs` ya están en `LeandRuntimeApi` (tipos del bridge) y los
// instala `installRuntimeUiApi()` desde `bootExtensions()`: NO se duplican acá.
// Se declaran explícitamente para que los paneles vean la superficie completa;
// `events`, `notifications` y `tooltips` son opcionales porque el mismo boot
// termina de completarlos.
declare global {
  interface Window {
    leand?: LeandRuntimeApi & {
      radius: { set: typeof setRadiusOverride; reset: typeof clearRadiusOverride }
      modals?: NonNullable<LeandRuntimeApi['modals']>
      dialogs?: NonNullable<LeandRuntimeApi['dialogs']>
      /** Eventos publicados por un panel (`window.leand.events.emit`). */
      events?: { emit: (name: string, detail?: unknown) => void }
      notifications?: ExtensionNotificationsApi
      tooltips?: ExtensionTooltipApi
    }
  }
}
window.leand ??= {
  radius: { set: setRadiusOverride, reset: clearRadiusOverride },
  commands: { register: registerPaletteCommand }
}

// Arranque en dos tiempos: primero el vault (roots + estado persistido), luego
// el paint. Así el tema y el idioma del vault se aplican SIN flash y las roots
// del jail ya están publicadas cuando el primer bundle .sef pide acceso a fs.
async function bootstrap(): Promise<void> {
  const active = getActiveVault()
  await setVaultRoots(active ? [active] : [])

  // Con vault hay estado donde escribir: los bundles SEF legacy siguen usando
  // window.localStorage, así que lo cambiamos por el storage del vault ANTES
  // de cargar cualquier extensión. Sin vault se deja la nativa (fail-soft).
  if (active) installVaultWebStorage()
  await hydrateVaultStorage()
  if (active) await migrateLegacyStorage()

  // El layout se hidrata AHORA, con state.json ya disponible. Antes se hacía
  // al importar el módulo y caía en "todos los slots abiertos". La decisión
  // del panel inicial se captura antes de que boot persista el snapshot vacío.
  installDefaultPanel()
  bootLayout()

  // Aplicar el tema JSON (persistido o default) antes del primer paint.
  applyStartupTheme()
  // Idioma de la interfaz (persistido o 'system') antes del primer render.
  initI18n()

  // El main necesita la preferencia de bandeja ANTES de que el usuario pueda
  // cerrar: el renderer es dueño del valor persistido y se lo sincroniza acá.
  void api.settings.setHideOnClose(getPersistedHideOnClose())

  // La UI de extensiones del core NO es un panel: vive en Ajustes y se declara
  // en el registry de secciones (`features/settings/sections`).

  // Sistema de extensiones SEF: carga builtin + extensiones del usuario.
  void bootExtensions()
  // El zoom de PÁGINA de Chromium queda guardado en el perfil: se frena en toda
  // la UI para que un Ctrl+rueda no encoja el cascarón sin forma de volver.
  initZoomGuard()
  // Eventos SEF: comandos de paleta + revisión de ventanas.
  registerEventCommands()
  bootEvents()

  const rootElement = document.getElementById('root')
  if (rootElement) {
    createRoot(rootElement).render(
      <StrictMode>
        <AppErrorBoundary>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </AppErrorBoundary>
      </StrictMode>
    )
  }
}

void bootstrap()
