// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react'
import { tabsStore } from '@features/tabs'
import type { TabSpec } from '@features/tabs'
import { bootLayoutStrips, persistLayoutSnapshot } from '../persistence'
import { splitTreeStore } from '../splitTree'
import {
  openPanelTab,
  setSlotPanel as legacySetSlotPanel,
  toggleSlotPanel as legacyToggleSlotPanel,
  activateTabSmart,
  closeTabSmart
} from '../actions'
import { installLayoutDropResolver } from '../dropResolver'
import { installPanelModuleCleanup, preloadAllPanels } from '../registry'
import type { PanelId, SlotId } from '../types'

import { installDragHeaderDetection } from '@features/dnd'

import { t } from '@core/i18n'
let persistTimer: ReturnType<typeof setTimeout> | null = null

function schedulePersist(): void {
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    persistTimer = null
    persistLayoutSnapshot()
  }, 200)
}

function cancelScheduledPersist(): void {
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = null
}

/** Escribe el snapshot AHORA y cancela el trailing pendiente. */
export function flushLayoutPersist(): void {
  cancelScheduledPersist()
  persistLayoutSnapshot()
}

/**
 * Boot del layout — lo llama el composition root DESPUÉS de hidratar el vault.
 *
 * Antes se hacía al importar el módulo, o sea antes de que `state.json` estuviera
 * disponible: `readLayoutSlotsRaw()` veía una caché vacía y el layout caía en
 * `defaultRoots()` (los cuatro slots abiertos), ignorando lo guardado.
 */
export function bootLayout(): void {
  const g = globalThis as unknown as { __boreal_layout_booted__?: boolean }
  if (g.__boreal_layout_booted__) return
  bootLayoutStrips()
  installLayoutDropResolver()
  installPanelModuleCleanup()
  installDragHeaderDetection()
  g.__boreal_layout_booted__ = true
}

export type LayoutSlots = Record<SlotId, PanelId | null>

interface LayoutContextValue {
  /** Panel representativo (tab activa) de cada slot. null = vacío/oculto. */
  slots: LayoutSlots
  setSlotPanel: (slot: SlotId, panelId: PanelId | null) => void
  toggleSlotPanel: (slot: SlotId, panelId: PanelId) => void
  openPanelTab: (slot: SlotId, panelId: PanelId) => void
  getActiveTab: (slot: SlotId) => TabSpec | null
  isSlotOpen: (slot: SlotId) => boolean
}

const LayoutContext = (() => {
  const g = globalThis as unknown as {
    __boreal_layout_context__?: ReturnType<typeof createContext<LayoutContextValue | null>>
  }
  if (g.__boreal_layout_context__) return g.__boreal_layout_context__
  const ctx = createContext<LayoutContextValue | null>(null)
  g.__boreal_layout_context__ = ctx
  return ctx
})()

/** Proyección de una tab de panel a su PanelId. */
function projectTab(tab: TabSpec | null | undefined): PanelId | null {
  return tab?.kind === 'panel' ? (tab.panelId ?? null) : null
}

function computeLayoutSlots(): LayoutSlots {
  const slots: LayoutSlots = { left: null, center: null, right: null, bottom: null }
  for (const slot of ['left', 'center', 'right', 'bottom'] as SlotId[]) {
    // La tab representativa del slot = la activa de su primera hoja viva
    // (el slot puede estar partido en splits).
    const stripId = splitTreeStore.firstLeafOf(slot)
    const strip = stripId ? tabsStore.getStrip(stripId) : null
    const active = strip?.tabs.find((tab) => tab.id === strip.activeId)
    slots[slot] = projectTab(active)
  }
  return slots
}

export function LayoutProvider({ children }: { children: ReactNode }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const unsubTabs = tabsStore.subscribe(() => {
      setTick((value) => value + 1)
      schedulePersist()
    })
    const unsubTree = splitTreeStore.subscribe(() => {
      setTick((value) => value + 1)
      schedulePersist()
    })
    return () => {
      unsubTabs()
      unsubTree()
      cancelScheduledPersist()
    }
  }, [])
  void tick

  // Precarga en idle de los paneles de extensión con import dinámico.
  useEffect(() => {
    const run = (): void => preloadAllPanels()
    const idle = (
      globalThis as {
        requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
        cancelIdleCallback?: (handle: number) => void
      }
    ).requestIdleCallback
    if (typeof idle === 'function') {
      const handle = idle(run, { timeout: 3000 })
      return () => {
        ;(globalThis as { cancelIdleCallback?: (handle: number) => void }).cancelIdleCallback?.(handle)
      }
    }
    const timer = setTimeout(run, 1500)
    return () => clearTimeout(timer)
  }, [])

  const setSlotPanel = useCallback((slot: SlotId, panelId: PanelId | null): void => {
    legacySetSlotPanel(slot, panelId)
  }, [])

  const toggleSlotPanel = useCallback((slot: SlotId, panelId: PanelId): void => {
    legacyToggleSlotPanel(slot, panelId)
  }, [])

  const openPanelTabCb = useCallback((slot: SlotId, panelId: PanelId): void => {
    openPanelTab(slot, panelId)
  }, [])

  const isSlotOpenCb = useCallback((slot: SlotId): boolean => {
    return splitTreeStore.isSlotOpen(slot)
  }, [])

  const value = useMemo<LayoutContextValue>(() => {
    return {
      slots: computeLayoutSlots(),
      setSlotPanel,
      toggleSlotPanel,
      openPanelTab: openPanelTabCb,
      getActiveTab(slot) {
        const strip = tabsStore.getStrip(slot)
        if (!strip) return null
        return strip.tabs.find((tab) => tab.id === strip.activeId) ?? null
      },
      isSlotOpen: isSlotOpenCb
    }
  }, [tick, setSlotPanel, toggleSlotPanel, openPanelTabCb, isSlotOpenCb])

  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>
}

export function useLayout(): LayoutContextValue {
  const context = useContext(LayoutContext)
  if (!context) {
    throw new Error(t('layout.uselayout.debe.usarse.dentro.de'))
  }
  return context
}

export { activateTabSmart, closeTabSmart }
