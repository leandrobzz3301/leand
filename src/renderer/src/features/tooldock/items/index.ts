// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Items builtin del ToolDock.
 *
 * El cascarón no trae ninguno: los paneles de extensión registran sus propios
 * `ToolDockItem` con `registerToolDockItem()` desde el registry. Se conserva el
 * punto de importación para que el registro exista sin wiring extra.
 */

export function registerBuiltinToolDockItems(): void {
  // Sin items propios.
}

registerBuiltinToolDockItems()
