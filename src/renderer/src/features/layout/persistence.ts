// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Persistencia del layout v3 — serialización pura.
 *
 * - El cascarón no tiene paneles propios: el estado inicial es VACÍO y las
 *   tabs se crean solo desde contribuciones de extensiones (`panel://<id>`).
 * - v2: cada slot era un strip conTabs + activa.
 * - v3: además, cada slot tiene un ÁRBOL DE SPLITS: se persisten todas las
 *   strips vivas (raíces + hojas) y el árbol por slot. Un slot con árbol null
 *   quedó OCULTO a propósito y no se resucita.
 */

import { readLayoutSlotsRaw, writeLayoutSlotsRaw } from '@services/storage'
import type {
  PersistedLayoutData,
  PersistedLayoutV3Data,
  PersistedSlotData,
  PersistedSplitTree
} from '@services/storage'
import {
  panelTab,
  tabsStore,
  tabPersistsByDefault,
  type StripId,
  type StripState,
  type TabSpec
} from '@features/tabs'
import { splitTreeStore, type SlotRoots, type SplitTreeNode } from './splitTree'
import type { SlotId } from './types'

export const SLOT_IDS: SlotId[] = ['left', 'center', 'right', 'bottom']

export function toStripId(slot: SlotId): StripId {
  return slot as StripId
}

// ── Defaults ────────────────────────────────────────────────────────────────

/** Layout por defecto (primer arranque): todos los slots vacíos. */
export function defaultSlots(): Record<SlotId, StripState | null> {
  return { left: null, center: null, right: null, bottom: null }
}

// ── Serialización ───────────────────────────────────────────────────────────

function serializeTab(tab: TabSpec): PersistedSlotData['tabs'][number] | null {
  if (tab.kind !== 'panel' || !tab.panelId) return null
  return { id: tab.id, kind: 'panel', panelId: tab.panelId, label: tab.label }
}

function serializeStrip(strip: StripState, stripId: string): PersistedSlotData {
  const persisted: PersistedSlotData = { tabs: [], activeId: strip.activeId ?? null }
  if (strip.splitDir) persisted.splitDir = strip.splitDir
  for (const tab of strip.tabs) {
    if (!tabPersistsByDefault(tab, stripId)) continue
    const serialized = serializeTab(tab)
    if (serialized) persisted.tabs.push(serialized)
  }
  return persisted
}

/** Serializa los slots del layout a la forma v2 (legacy). */
export function serializeSlots(
  slots: Record<SlotId, StripState | null>
): PersistedLayoutData {
  const data: PersistedLayoutData = {
    v: 2,
    slots: { left: null, center: null, right: null, bottom: null }
  }
  for (const slot of SLOT_IDS) {
    const strip = slots[slot]
    data.slots[slot] = !strip || strip.tabs.length === 0 ? null : serializeStrip(strip, slot)
  }
  return data
}

function serializeTree(node: SplitTreeNode): PersistedSplitTree {
  if (node.type === 'leaf') return { type: 'leaf', stripId: node.stripId }
  return {
    type: 'split',
    id: node.id,
    dir: node.dir,
    ratio: node.ratio,
    children: [serializeTree(node.children[0]), serializeTree(node.children[1])]
  }
}

/** Serializa el layout v3: todas las strips + árbol + tamaños opcionales. */
export function serializeLayout(
  strips: Record<StripId, StripState | null>,
  roots: SlotRoots,
  sizes?: { left?: number; right?: number; bottom?: number }
): PersistedLayoutV3Data {
  const slots: Record<string, PersistedSlotData | null> = {}
  for (const [stripId, strip] of Object.entries(strips)) {
    slots[stripId] = !strip || strip.tabs.length === 0 ? null : serializeStrip(strip, stripId)
  }
  const tree: Record<SlotId, PersistedSplitTree | null> = {
    left: null,
    center: null,
    right: null,
    bottom: null
  }
  for (const slot of SLOT_IDS) {
    const root = roots[slot]
    tree[slot] = root ? serializeTree(root) : null
  }
  const data: PersistedLayoutV3Data = { v: 3, slots, tree }
  if (sizes && (sizes.left !== undefined || sizes.right !== undefined || sizes.bottom !== undefined)) {
    data.slotSizes = { ...sizes }
  }
  return data
}

// ── Deserialización ─────────────────────────────────────────────────────────

function deserializeTab(raw: PersistedSlotData['tabs'][number]): TabSpec | null {
  if (raw.kind !== 'panel') return null
  if (!raw.panelId) return null
  return panelTab(raw.panelId, raw.label)
}

/** Convierte un slot persistido a estado de strip (tabs de panel solas). */
function deserializeSlot(stripId: string, data: PersistedSlotData | null | undefined): StripState | null {
  if (!data) return null
  const tabs = (data.tabs ?? []).map(deserializeTab).filter((tab): tab is TabSpec => !!tab)
  if (tabs.length === 0) return null
  const activeId = data.activeId && tabs.some((tab) => tab.id === data.activeId)
    ? data.activeId
    : tabs[0].id
  return { stripId, tabs, activeId, splitDir: data.splitDir }
}

/** True si el raw tiene forma v2 ({ v: 2, slots }). */
export function isV2Layout(raw: unknown): raw is PersistedLayoutData {
  if (!raw || typeof raw !== 'object') return false
  const r = raw as Record<string, unknown>
  return r.v === 2 && !!r.slots && typeof r.slots === 'object'
}

/** True si el raw tiene forma v3 ({ v: 3, slots, tree }). */
export function isV3Layout(raw: unknown): raw is PersistedLayoutV3Data {
  if (!raw || typeof raw !== 'object') return false
  const r = raw as Record<string, unknown>
  return r.v === 3 && !!r.slots && !!r.tree && typeof r.slots === 'object' && typeof r.tree === 'object'
}

function deserializeTree(
  node: PersistedSplitTree,
  stripExists: (stripId: string) => boolean
): SplitTreeNode | null {
  if (node.type === 'leaf') {
    return stripExists(node.stripId) ? { type: 'leaf', stripId: node.stripId } : null
  }
  const a = deserializeTree(node.children[0], stripExists)
  const b = deserializeTree(node.children[1], stripExists)
  if (!a && !b) return null
  if (!a) return b
  if (!b) return a
  return { type: 'split', id: node.id, dir: node.dir, ratio: node.ratio, children: [a, b] }
}

/** Migra / parsea el storage crudo a slots + árbol (null si no hay nada). */
export function parsePersistedLayout(): {
  slots: Record<StripId, StripState | null>
  tree: SlotRoots
} | null {
  const raw = readLayoutSlotsRaw()
  if (raw === null || raw === undefined) return null
  const defaults = defaultSlots()

  if (isV3Layout(raw)) {
    const allStrips: Record<StripId, StripState | null> = {}
    for (const [stripId, data] of Object.entries(raw.slots)) {
      allStrips[stripId] = deserializeSlot(stripId, data)
    }
    for (const slot of SLOT_IDS) {
      if (allStrips[slot] === undefined && raw.tree[slot] === undefined) {
        allStrips[slot] = defaults[slot] ?? null
      }
    }
    const stripExists = (stripId: string): boolean => !!allStrips[stripId]
    const tree: SlotRoots = { left: null, center: null, right: null, bottom: null }
    for (const slot of SLOT_IDS) {
      const rawTree = raw.tree[slot]
      if (rawTree) {
        tree[slot] = deserializeTree(rawTree, stripExists)
      } else if (allStrips[slot]) {
        tree[slot] = { type: 'leaf', stripId: slot }
      }
    }
    return { slots: allStrips, tree }
  }

  if (isV2Layout(raw)) {
    const slots: Record<SlotId, StripState | null> = { left: null, center: null, right: null, bottom: null }
    for (const slot of SLOT_IDS) {
      const value = raw.slots[slot]
      // undefined = slot nunca persistido → default; null = ocultado.
      slots[slot] = value === undefined ? defaults[slot] ?? null : deserializeSlot(slot, value)
    }
    const tree: SlotRoots = { left: null, center: null, right: null, bottom: null }
    for (const slot of SLOT_IDS) {
      if (slots[slot]) tree[slot] = { type: 'leaf', stripId: slot }
    }
    return { slots, tree }
  }

  // Formatos desconocidos (v1 IDE): se ignoran. El cascarón arranca vacío.
  return null
}

/** Solo los 4 slots con nombre (compatibilidad con el parseo v2 histórico). */
export function parsePersistedSlots(): Record<SlotId, StripState | null> | null {
  const parsed = parsePersistedLayout()
  if (!parsed) return null
  const out: Record<SlotId, StripState | null> = { left: null, center: null, right: null, bottom: null }
  for (const slot of SLOT_IDS) out[slot] = parsed.slots[slot] ?? null
  return out
}

/**
 * Migra contenido dividido (legacy `splitDir`) a grupos reales del árbol.
 * Idempotente. Aplica a tabs de panel, el único contenido del cascarón.
 */
export function migrateContentSplits(
  slots: Record<StripId, StripState | null>,
  tree: SlotRoots
): { slots: Record<StripId, StripState | null>; tree: SlotRoots; migrated: boolean } {
  const nextSlots: Record<StripId, StripState | null> = { ...slots }
  const nextTree: SlotRoots = { ...tree }
  let migrated = false
  for (const slot of SLOT_IDS) {
    const root = nextTree[slot]
    if (!root || root.type !== 'leaf') continue
    const strip = nextSlots[root.stripId]
    if (!strip?.splitDir || strip.tabs.length < 2) continue
    const [first, ...rest] = strip.tabs
    if (!first || rest.length === 0) continue
    const secondId = `${slot}:split-1`
    if (nextSlots[secondId]) continue
    const active = strip.activeId
    nextSlots[root.stripId] = { stripId: root.stripId, tabs: [first], activeId: first.id }
    nextSlots[secondId] = {
      stripId: secondId,
      tabs: rest,
      activeId: active && rest.some((tab) => tab.id === active) ? active : rest[0].id
    }
    nextTree[slot] = {
      type: 'split',
      id: `split:${slot}:1`,
      dir: strip.splitDir,
      ratio: 0.5,
      children: [
        { type: 'leaf', stripId: root.stripId },
        { type: 'leaf', stripId: secondId }
      ]
    }
    migrated = true
  }
  return { slots: nextSlots, tree: nextTree, migrated }
}

/** Estado inicial del layout (persistido o vacío) + árbol de splits. */
export function hydrateLayout(): {
  slots: Record<StripId, StripState | null>
  tree: SlotRoots
  migrated: boolean
} {
  const parsed = parsePersistedLayout()
  if (!parsed) {
    // Primer arranque (o vault nuevo): NINGÚN slot abierto. El panel inicial
    // lo elige `defaultPanel.ts` desde el primer botón de la activity bar.
    const closed: SlotRoots = { left: null, center: null, right: null, bottom: null }
    return { slots: defaultSlots(), tree: closed, migrated: false }
  }
  return migrateContentSplits(parsed.slots, parsed.tree)
}

/** Persiste los slots del layout (forma v2, legacy). */
export function persistSlots(strips: Record<SlotId, StripState | null>): void {
  writeLayoutSlotsRaw(serializeSlots(strips))
}

/** Snapshot actual de los 4 slots. */
export function layoutSlotsSnapshot(): Record<SlotId, StripState | null> {
  const out: Record<SlotId, StripState | null> = { left: null, center: null, right: null, bottom: null }
  for (const slot of SLOT_IDS) out[slot] = tabsStore.getStrip(slot)
  return out
}

/** Persiste el layout v3 completo (strips + árbol) desde los stores. */
export function persistLayoutSnapshot(): void {
  if (!slotSizesCache) {
    const stored = loadSlotSizes()
    if (Object.keys(stored).length > 0) slotSizesCache = stored
  }
  writeLayoutSlotsRaw(
    serializeLayout(tabsStore.getAll(), splitTreeStore.getAll(), slotSizesCache ?? undefined)
  )
}

// ── Tamaños px de slots externos ────────────────────────────────────────────

export interface SlotSizes {
  left?: number
  right?: number
  bottom?: number
}

let slotSizesCache: SlotSizes | null = null

export function setSlotSizesCache(sizes: SlotSizes): void {
  slotSizesCache = { ...sizes }
}

function validSize(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined
}

/** Lee los tamaños persistidos (boot). Basura → {} (valen los defaults). */
export function loadSlotSizes(): SlotSizes {
  try {
    const raw = readLayoutSlotsRaw() as { slotSizes?: Record<string, unknown> } | null
    const sizes = raw?.slotSizes
    if (!sizes || typeof sizes !== 'object') return {}
    const out: SlotSizes = {}
    const left = validSize(sizes.left)
    const right = validSize(sizes.right)
    const bottom = validSize(sizes.bottom)
    if (left !== undefined) out.left = left
    if (right !== undefined) out.right = right
    if (bottom !== undefined) out.bottom = bottom
    return out
  } catch {
    return {}
  }
}

/** Boot del layout: hidrata strips + árbol UNA vez (idempotente). */
let booted = false
export function bootLayoutStrips(): void {
  if (booted) return
  booted = true
  const raw = readLayoutSlotsRaw()
  const { slots, tree, migrated } = hydrateLayout()
  const hydrated: Record<StripId, StripState> = {}
  for (const slot of SLOT_IDS) {
    collectTreeStrips(tree[slot]).forEach((stripId) => {
      const strip = slots[stripId]
      if (strip && strip.tabs.length > 0) hydrated[stripId] = strip
    })
  }
  tabsStore.hydrate(hydrated)
  splitTreeStore.hydrate(tree)
  if (!isV3Layout(raw) || migrated) persistLayoutSnapshot()
}

/** Strips hoja de un árbol persistido. */
function collectTreeStrips(node: SplitTreeNode | null): StripId[] {
  if (!node) return []
  if (node.type === 'leaf') return [node.stripId]
  return [...collectTreeStrips(node.children[0]), ...collectTreeStrips(node.children[1])]
}
