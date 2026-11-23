// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * El cascarón no tiene paneles propios: no hay toggles hardcodeados.
 * Las extensiones registran sus comandos de panel; el layout aporta los
 * toggles genéricos de visibilidad de slots en `CommandsBridge`.
 */

export interface LayoutToggleDef {
  id: string
  title: string
  slot: 'left' | 'right' | 'center' | 'bottom'
  panelId: string
  keybinding?: string
}

export const LAYOUT_TOGGLES: LayoutToggleDef[] = []
