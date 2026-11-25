// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Schema del almacenamiento persistente de Leand Shell.
 *
 * Solo claves del cascarón: layout, onboarding, idioma y atajos. El estado de
 * cada extensión vive en su propio storage, no aquí.
 */

import type { SlotId } from '@features/layout'
import type { LocalePreference } from '@shared/i18n'

export const STORAGE_KEYS = {
  /** Distribución de paneles por slot. */
  LAYOUT_SLOTS: 'layout.slots',
  /** Estado de la pantalla de configuración inicial ('running' | 'done'). */
  ONBOARDING_STATUS: 'onboarding.status',
  /** Paso donde quedó la configuración inicial (se reanuda al arrancar). */
  ONBOARDING_STEP: 'onboarding.step',
  /** Idioma de la interfaz ('system' sigue al SO). Default: system. */
  I18N_LOCALE: 'i18n.locale',
  /** Keymap elegido: re-mapea los comandos. */
  KEYMAP_PRESET: 'keymap.preset',
  /** Rebind por comando (`{ command.id: 'ctrl+s' | null }`). */
  KEYMAP_OVERRIDES: 'keymap.overrides',
  /** Telemetría del cascarón (global). Default: apagada. */
  TELEMETRY_ENABLED: 'telemetry.enabled',
  /** Epoch ms de la primera vez que se preguntó por telemetría. */
  TELEMETRY_ASKED_AT: 'telemetry.askedAt',
  /** Ocultar la ventana en la bandeja al cerrar (sección Sistema). */
  SYSTEM_HIDE_ON_CLOSE: 'system.hideOnClose'
} as const

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]

/** Tab persistida de un slot: siempre un panel contribuido por una extensión. */
export interface PersistedTabData {
  id: string
  kind: 'panel'
  panelId?: string
  label?: string
}

/** Estado persistido de un slot: lista de tabs + activa. */
export interface PersistedSlotData {
  tabs: PersistedTabData[]
  activeId: string | null
  splitDir?: 'row' | 'column'
}

/** Layout v2: un array de tabs por slot. */
export interface PersistedLayoutData {
  v: 2
  slots: Record<SlotId, PersistedSlotData | null>
}

/** Nodo de split persistido del árbol v3. */
export interface PersistedSplitData {
  type: 'split'
  id: string
  dir: 'row' | 'column'
  ratio: number
  children: [PersistedSplitTree, PersistedSplitTree]
}

/** Árbol de splits persistido: split recursivo o leaf (strip del tabsStore). */
export type PersistedSplitTree = PersistedSplitData | { type: 'leaf'; stripId: string }

/** Layout v3: árbol de splits por slot + TODAS las strips vivas. */
export interface PersistedLayoutV3Data {
  v: 3
  slots: Record<string, PersistedSlotData | null>
  tree: Record<SlotId, PersistedSplitTree | null>
  slotSizes?: { left?: number; right?: number; bottom?: number }
}

export type LayoutSlotsData = PersistedLayoutData | PersistedLayoutV3Data

/** Estado de la configuración inicial. Ausente = primer arranque. */
export type OnboardingStatus = 'running' | 'done'

/** Preferencia de telemetría del cascarón. Default: apagada. */
export interface TelemetryPreference {
  enabled: boolean
  askedAt: number | null
}

export interface StorageSchema {
  [STORAGE_KEYS.LAYOUT_SLOTS]: LayoutSlotsData
  [STORAGE_KEYS.ONBOARDING_STATUS]: OnboardingStatus
  [STORAGE_KEYS.ONBOARDING_STEP]: number
  [STORAGE_KEYS.I18N_LOCALE]: LocalePreference
  [STORAGE_KEYS.TELEMETRY_ENABLED]: boolean
  [STORAGE_KEYS.TELEMETRY_ASKED_AT]: number | null
  [STORAGE_KEYS.SYSTEM_HIDE_ON_CLOSE]: boolean
}
