// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Preferencias que dependen del vault.
 *
 * Tema, iconos, idioma, keymap y layout están guardados en
 * `<vault>/.leand/state.json`, así que al cambiar de vault hay que volver a
 * aplicarlos. Este módulo es el único lugar donde se hace: mantiene el boot y
 * el cambio de vault indistinguibles para el resto de la app.
 */

import { initI18n } from '@core/i18n'
import { applyStartupTheme } from '@services/extensions/types/themes/bootstrap'

/** Reaplica las preferencias leídas del vault recién activado. */
export function applyVaultPreferences(): void {
  applyStartupTheme()
  initI18n()
}
