// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { t } from '@core/i18n'
import { MARKET_PANEL_ID } from '@features/market/panel'
import { ExtensionRegistry, subscribeToRemoval } from '@services/extensions'
import {
  forgetPanelModule,
  loadedPanel,
  preloadPanelEntry,
  preloadPanelsLazily
} from './components/PanelHost/panelModules'
import type { PanelEntry, PanelId } from './types'

/**
 * Paneles built-in del cascarón.
 *
 * Son DATA: id, título desde i18n e import dinámico. El resto del sistema
 * (ActivityBar, comandos, tabs, precarga) trabaja con el id y los resuelve
 * acá; ningún consumidor conoce el componente ni repite el id.
 */
const BUILTIN_PANELS: PanelEntry[] = [
  {
    id: MARKET_PANEL_ID,
    get title() {
      return t('layout.panel.extensions')
    },
    load: () =>
      import('./panels/ExtensionsPanel/ExtensionsPanel').then(
        (module) => module.ExtensionsPanel
      )
  }
]

const builtinPanels = new Map<PanelId, PanelEntry>(
  BUILTIN_PANELS.map((entry) => [entry.id, entry])
)

/**
 * Registro de paneles del cascarón.
 *
 * Dos fuentes, una sola resolución: los built-in declarados arriba y los que
 * las extensiones registran en runtime (ExtensionRegistry). `PanelHost` los
 * monta en su ErrorBoundary, sin Suspense; los que traen `load` se precargan
 * de a uno para que la primera apertura sea un cache hit.
 */
export function getPanel(id: PanelId | null | undefined): PanelEntry | null {
  if (!id) return null
  return builtinPanels.get(id) ?? ExtensionRegistry.getPanel(id)
}

/** Paneles built-in + los aportados por extensiones (para precarga genérica). */
export function getRegisteredPanels(): PanelEntry[] {
  return [...BUILTIN_PANELS, ...ExtensionRegistry.getAllPanels()]
}

/** Precalienta un panel concreto (hover de un botón, por ejemplo). */
export function preloadPanel(id: PanelId | null | undefined): void {
  preloadPanelEntry(getPanel(id))
}

/** Precalienta todos los paneles registrados con import dinámico, de a uno. */
export function preloadAllPanels(): void {
  preloadPanelsLazily(getRegisteredPanels())
}

/**
 * Suscripción a cambios del registro (altas/bajas de paneles y extensiones).
 *
 * El layout la usa para re-resolver `getPanel` en runtime: las extensiones se
 * registran DESPUÉS del primer render (boot diferido), así que una tab
 * restaurada del snapshot puede montar su `PanelHost` antes de que su panel
 * exista. Sin esta suscripción, el contenido quedaba en blanco hasta que
 * alguna mutación de `tabsStore` forzara un re-render (p. ej. ocultar y
 * volver a mostrar el panel).
 */
export function subscribeToPanels(listener: () => void): () => void {
  return ExtensionRegistry.subscribe(listener)
}

/**
 * El caché de módulos está keyado por `panelId`, no por extensión. Cuando una
 * extensión se va, se invalidan SOLO los paneles que aportaba: así una
 * reinstalación con el mismo id vuelve a importar el bundle nuevo en vez de
 * reutilizar el componente anterior. Los builtin no se tocan.
 */
export function installPanelModuleCleanup(): () => void {
  return subscribeToRemoval(({ panelIds }) => {
    for (const panelId of panelIds) forgetPanelModule(panelId)
  })
}

/** ¿El módulo de este panel ya está cargado (montaje instantáneo)? */
export function isPanelLoaded(id: PanelId): boolean {
  return loadedPanel(id) !== null
}
