// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/** Tipos del explorador de temas. */

export type ThemeSort = 'creator' | 'version' | 'name'

/** Entrada de un grupo del menú Filtrar (creador o extensión). */
export interface FilterEntry {
  key: string
  label: string
  count: number
}
