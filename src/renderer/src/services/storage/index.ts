// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * API pública del almacenamiento persistente del cascarón.
 *
 * Solo estado del shell: layout, onboarding, idioma, keymap y telemetría.
 */

export { lsGet, lsSet, lsRemove, lsClear } from './localStorage'
/** Backing del estado: el vault activo (o Web Storage en tests). */
export { webStorage } from '@services/vault/storage'

export type {
  LayoutSlotsData,
  PersistedLayoutData,
  PersistedLayoutV3Data,
  PersistedSplitTree,
  PersistedSlotData,
  PersistedTabData,
  StorageSchema,
  StorageKey,
  OnboardingStatus,
  TelemetryPreference
} from './schema'
export { STORAGE_KEYS } from './schema'

export {
  readLayoutSlotsRaw,
  writeLayoutSlotsRaw,
  getPersistedOnboardingStatus,
  persistOnboardingStatus,
  getPersistedOnboardingStep,
  persistOnboardingStep,
  getPersistedTelemetryEnabled,
  persistTelemetryEnabled,
  getPersistedTelemetryAskedAt,
  markTelemetryAsked,
  clearAllStorage
} from './storageService'
export { getPersistedLocalePreference, persistLocalePreference } from './storageService'
export { getPersistedHideOnClose, persistHideOnClose } from './storageService'
export { getPersistedKeymapPreset, persistKeymapPreset } from './storageService'
export {
  getPersistedKeymapOverrides,
  persistKeymapOverrides,
  type KeymapOverrides
} from './storageService'
