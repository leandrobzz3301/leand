// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/** Preferencia experimental de la Activity Bar (desactivar una de las dos). */

export type { DisabledActivitySide } from './types'
export {
  getDisabledActivitySide,
  setDisabledActivitySide,
  subscribeToActivityBarSettings,
  normalizeDisabledSide,
  _resetActivityBarSettingsForTests
} from './settings'
