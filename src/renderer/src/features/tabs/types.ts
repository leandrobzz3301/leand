// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import type { ComponentType } from 'react'

/**
 * Sistema de tabs — API pública.
 *
 * El cascarón solo maneja tabs de panel (`panel://<id>`), alimentadas por
 * ExtensionRegistry. Los strips son strings: el layout usa los ids de sus
 * slots como strips, pero la API es genérica.
 */

/** Qué tipo de contenido monta la tab. */
export type TabKind = 'panel'

/** Especificación de una tab. Se construye con `panelTab`. */
export interface TabSpec {
  /** Id único de la tab (por convención `panel:<id>`). */
  id: string
  kind: TabKind
  /** Etiqueta visible. Si falta, TabStrip usa el título del panel. */
  label?: string
  /** Ícono opcional (solo decorativo: se muestra antes del label). */
  icon?: ComponentType<{ size?: number }>
  /** Panel registrado a montar. */
  panelId?: string
  /** Botón de cierre (X). Default: true. */
  closable?: boolean
  /** Fija: sin X y no se arrastra. */
  fixed?: boolean
  /** Candidata a persistir en el layout. Default: true. */
  persist?: boolean
}

/** Id de un strip de tabs (en el layout, coincide con el SlotId). */
export type StripId = string

export interface StripState {
  stripId: StripId
  tabs: TabSpec[]
  /** Id de la tab activa (null si el strip está vacío). */
  activeId: string | null
  /**
   * Contenido dividido: una barra de tabs compartida y un panel por tab,
   * separados por un ResizeHandle. undefined = contenido clásico.
   */
  splitDir?: 'row' | 'column'
}
