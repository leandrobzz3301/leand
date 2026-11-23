// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Acciones del layout multi-tab (sin React: operan sobre tabsStore).
 *
 * El cascarón solo mueve tabs de panel (`panel://<id>`), aportadas por
 * extensiones. Conserva slots, splits, drag & drop y toggles.
 */

import type { ComponentType } from 'react'
import {
  tabsStore,
  panelTab,
  getTabTitle,
  tabHeaderKey,
  type StripId,
  type TabSpec
} from '@features/tabs'
import { ExtensionRegistry } from '@services/extensions'
import { getPanel } from './registry'
import { splitTreeStore } from './splitTree'
import type { PanelId, SlotId } from './types'

/** Todas las strips vivas (raíces + hojas de splits). */
function allStripIds(): StripId[] {
  return Object.keys(tabsStore.getAll())
}

/** Strip destino por defecto de un slot: su primera hoja viva. */
function targetStripOf(slot: SlotId): StripId {
  splitTreeStore.ensureRoot(slot)
  return splitTreeStore.firstLeafOf(slot) ?? slot
}

function panelLabel(panelId: PanelId): string {
  return getPanel(panelId)?.title ?? panelId
}

/**
 * Cierra la tab de un panel en CUALQUIER strip (si está abierta).
 * Lo usan las extensiones cuando cierran su panel: la tab se va aunque el
 * usuario la haya movido a otro slot o split.
 */
export function closePanelTabEverywhere(panelId: PanelId): void {
  const tabId = `panel:${panelId}`
  for (const stripId of allStripIds()) {
    const strip = tabsStore.getStrip(stripId)
    if (strip?.tabs.some((tab) => tab.id === tabId)) tabsStore.closeTab(stripId, tabId)
  }
}

// ── Último panel abierto por slot ─────────────────────────────────────────
const LAST_PANEL_KEY = 'leand-studio:last-panel-per-slot'
const lastPanelPerSlot: Record<SlotId, PanelId | null> = {
  left: null,
  center: null,
  right: null,
  bottom: null
}

function loadLastPanelPerSlot(): void {
  if (typeof localStorage === 'undefined') return
  try {
    const raw = localStorage.getItem(LAST_PANEL_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Record<string, unknown>
    if (!parsed || typeof parsed !== 'object') return
    for (const slot of ['left', 'center', 'right', 'bottom'] as SlotId[]) {
      const value = parsed[slot]
      if (typeof value === 'string') lastPanelPerSlot[slot] = value
    }
  } catch {
    // JSON corrupto: se arranca sin historial.
  }
}

function persistLastPanelPerSlot(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(LAST_PANEL_KEY, JSON.stringify(lastPanelPerSlot))
  } catch {
    // Sin storage: queda en memoria.
  }
}

function rememberLastPanel(slot: SlotId, panelId: PanelId): void {
  lastPanelPerSlot[slot] = panelId
  persistLastPanelPerSlot()
}

loadLastPanelPerSlot()

export function getLastPanelForSlot(slot: SlotId): PanelId | null {
  return lastPanelPerSlot[slot] ?? null
}

/**
 * Abre (o activa) la tab de un panel de extensión en un slot.
 * Un id no registrado no produce una tab vacía: simplemente no se abre.
 */
export function openPanelTab(slot: SlotId, panelId: PanelId): void {
  if (!getPanel(panelId)) return
  rememberLastPanel(slot, panelId)
  const id = `panel:${panelId}`
  const stripId = targetStripOf(slot)
  const strip = tabsStore.getStrip(stripId)
  if (strip?.tabs.some((tab) => tab.id === id)) {
    tabsStore.activateTab(stripId, id)
    return
  }
  tabsStore.spawnTab(stripId, panelTab(panelId, panelLabel(panelId)))
}

/** Cierra una tab (el cascarón no tiene sesiones que destruir). */
export function closeTabSmart(stripId: string, tab: TabSpec): void {
  tabsStore.closeTab(stripId, tab.id)
}

/** Activa una tab. */
export function activateTabSmart(stripId: string, tab: TabSpec): void {
  tabsStore.activateTab(stripId, tab.id)
}

/** Oculta todas las hojas de un slot (toggle off). */
function hideSlot(slot: SlotId): void {
  for (const stripId of splitTreeStore.leavesOf(slot)) {
    splitTreeStore.removeStrip(stripId)
  }
}

/** Muestra u oculta un slot (toggle de visibilidad de la statusbar). */
export function toggleSlotVisibility(slot: SlotId): void {
  if (splitTreeStore.isSlotOpen(slot)) {
    hideSlot(slot)
    return
  }
  splitTreeStore.ensureRoot(slot)
  tabsStore.createStrip(slot)
  const lastPanel = getLastPanelForSlot(slot)
  if (lastPanel) openPanelTab(slot, lastPanel)
}

/** Equivalente legacy: null oculta el slot; un id abre su tab de panel. */
export function setSlotPanel(slot: SlotId, panelId: PanelId | null): void {
  if (panelId === null) {
    hideSlot(slot)
    return
  }
  openPanelTab(slot, panelId)
}

/**
 * Reemplaza la tab de panel activa del slot en el mismo índice.
 * Así un botón de la activity bar no apila tabs: cambia lo que se está viendo.
 */
function swapActivePanel(slot: SlotId, panelId: PanelId): boolean {
  if (!getPanel(panelId)) return false
  rememberLastPanel(slot, panelId)
  for (const stripId of splitTreeStore.leavesOf(slot)) {
    const strip = tabsStore.getStrip(stripId)
    if (!strip?.activeId) continue
    const active = strip.tabs.find((tab) => tab.id === strip.activeId)
    if (!active || active.kind !== 'panel') continue
    const index = strip.tabs.findIndex((tab) => tab.id === active.id)
    tabsStore.closeTab(stripId, active.id)
    tabsStore.spawnTab(stripId, panelTab(panelId, panelLabel(panelId)), { index })
    return true
  }
  return false
}

/** Cierra la tab; si era la última del slot, el slot desaparece. */
function closeTabAndHideIfLast(stripId: StripId, tab: TabSpec): void {
  closeTabSmart(stripId, tab)
  const strip = tabsStore.getStrip(stripId)
  if (strip && strip.tabs.length === 0) splitTreeStore.removeStrip(stripId)
}

/** Alterna un panel en un slot: si está abierto se cierra, si no se abre. */
export function toggleSlotPanel(slot: SlotId, panelId: PanelId): void {
  const id = `panel:${panelId}`
  for (const stripId of splitTreeStore.leavesOf(slot)) {
    const strip = tabsStore.getStrip(stripId)
    const tab = strip?.tabs.find((item) => item.id === id)
    if (tab) {
      closeTabAndHideIfLast(stripId, tab)
      return
    }
  }
  if (swapActivePanel(slot, panelId)) return
  openPanelTab(slot, panelId)
}

/**
 * Ícono de una tab: el que trae el spec o el declarado por una `centerTab`
 * de extensión. No hay iconos de contenidos IDE.
 */
export function tabIconFor(tab: TabSpec): ComponentType<{ size?: number }> | undefined {
  if (tab.icon) return tab.icon
  if (tab.kind !== 'panel' || !tab.panelId) return undefined
  return ExtensionRegistry.getCenterTabs().find(
    (centerTab) => centerTab.id === tab.panelId || centerTab.panelId === tab.panelId
  )?.icon
}

/** Etiqueta visible de una tab (dynamic title → label → panel → id). */
export function tabLabelFor(stripId: StripId, tab: TabSpec): string {
  if (tab.label) return tab.label
  const dynamic = getTabTitle(tabHeaderKey(stripId, tab.id))
  if (dynamic) return dynamic
  if (tab.kind === 'panel' && tab.panelId) return getPanel(tab.panelId)?.title ?? tab.panelId
  return tab.id
}
