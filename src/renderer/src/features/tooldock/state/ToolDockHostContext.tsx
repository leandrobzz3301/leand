// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * ToolDock — estado POR INSTANCIA de host.
 *
 * Cada panel que monta <ToolDock hostId="…" /> envuelve su propia copia del
 * estado (panel activo, tamaño del panel flotante, animación de cierre).
 * Dos hosts abiertos son completamente independientes.
 *
 * El cascarón no conoce archivos: `currentFile` es siempre null.
 * Los items de extensión reciben el `hostId` para decidir en qué hosts pintar.
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type JSX,
  type ReactNode
} from 'react'
import { lsGet, lsSet } from '@services/storage'
import type { ToolDockHostInfo } from '../types'

import { t } from '@core/i18n'
interface ToolDockHostState {
  hostId: string
  /** Info de contexto para items/filtros (sin archivo activo en el cascarón). */
  hostInfo: ToolDockHostInfo
  /** Panel abierto del dock (id de ToolDockItem) o null. */
  activePanelId: string | null
  openPanel: (panelId: string) => void
  togglePanel: (panelId: string) => void
  closePanel: () => void
  /** Altura del panel flotante (persistida por hostId). */
  panelHeight: number
  setPanelHeight: (height: number) => void
  /** true durante la animación de salida del panel. */
  closing: boolean
}

const ToolDockHostContext = createContext<ToolDockHostState | null>(null)

const HEIGHT_MIN = 120

function heightKey(hostId: string): string {
  return `leand-studio:tooldock:${hostId}:height`
}

function loadHeight(hostId: string): number {
  try {
    const saved = lsGet<number>(heightKey(hostId))
    if (typeof saved === 'number' && saved >= HEIGHT_MIN) return saved
  } catch {
    // Sin storage: default.
  }
  return 280
}

export function ToolDockHostProvider({
  hostId,
  children
}: {
  hostId: string
  children: ReactNode
}): JSX.Element {
  const [activePanelId, setActivePanelId] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const [panelHeight, setPanelHeightState] = useState<number>(() => loadHeight(hostId))

  const setPanelHeight = useCallback(
    (height: number) => {
      const clamped = Math.max(HEIGHT_MIN, height)
      setPanelHeightState(clamped)
      try {
        lsSet(heightKey(hostId), clamped)
      } catch {
        // Sin storage: queda en memoria.
      }
    },
    [hostId]
  )

  const openPanel = useCallback((panelId: string) => {
    setClosing(false)
    setActivePanelId(panelId)
  }, [])

  const closePanel = useCallback(() => {
    setClosing(true)
    window.setTimeout(() => {
      setActivePanelId(null)
      setClosing(false)
    }, 150)
  }, [])

  const togglePanel = useCallback(
    (panelId: string) => {
      if (activePanelId === panelId) closePanel()
      else openPanel(panelId)
    },
    [activePanelId, closePanel, openPanel]
  )

  const value = useMemo<ToolDockHostState>(
    () => ({
      hostId,
      hostInfo: { hostId, currentFile: null },
      activePanelId,
      openPanel,
      togglePanel,
      closePanel,
      panelHeight,
      setPanelHeight,
      closing
    }),
    [hostId, activePanelId, openPanel, togglePanel, closePanel, panelHeight, setPanelHeight, closing]
  )

  return <ToolDockHostContext.Provider value={value}>{children}</ToolDockHostContext.Provider>
}

export function useToolDockHost(): ToolDockHostState {
  const ctx = useContext(ToolDockHostContext)
  if (!ctx) throw new Error(t('features.usetooldockhost.fuera.de.tooldockhostprovider'))
  return ctx
}

/** Contexto nullable para items que quieren saber su host (opcional). */
export function useToolDockHostInfo(): ToolDockHostInfo | null {
  const ctx = useContext(ToolDockHostContext)
  return ctx ? ctx.hostInfo : null
}
