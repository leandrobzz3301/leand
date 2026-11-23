// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Registro de widgets de la titlebar — el "widgetcontainer".
 *
 * El cascarón no trae widgets propios. Esta registry genérica queda abierta
 * para que las extensiones aporten los suyos en el futuro; WidgetContainer
 * los monta con el PanelErrorBoundary de layouts y un Suspense por widget.
 */
import type { ComponentType, LazyExoticComponent } from 'react'

export interface TitlebarWidgetEntry {
  id: string
  /** Título accesible del widget. */
  title: string
  /** Orden de pintado (menor primero). */
  order?: number
  component: LazyExoticComponent<ComponentType>
}

export const TITLEBAR_WIDGET_REGISTRY: Record<string, TitlebarWidgetEntry> = {}

/** Widgets ordenados por `order` (estable por id). */
export function getTitlebarWidgets(): TitlebarWidgetEntry[] {
  return Object.values(TITLEBAR_WIDGET_REGISTRY).sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id)
  )
}
