// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/** Modo de un tema: la forma canónica sale del tipo del registro. */

import type { TFunction } from '@core/i18n'
import type { RegisteredThemeEntry } from '@services/extensions'

export type ThemeMode = RegisteredThemeEntry['type']
export type ThemeModeFilter = ThemeMode | 'all'

/** Los dos modos, sin repetir los literales del dominio en la UI. */
export const THEME_MODES = ['light', 'dark'] as const satisfies readonly ThemeMode[]

const LABEL_KEYS: Record<ThemeMode, Parameters<TFunction>[0]> = {
  light: 'appearance.theme.light',
  dark: 'appearance.theme.dark'
}

/** Una sola fuente de la etiqueta: la usa la card y el filtro. */
export function themeModeLabel(mode: ThemeMode, t: TFunction): string {
  return t(LABEL_KEYS[mode])
}
