// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Atajos globales del layout.
 *
 * Los toggles de slots y de presentación de tabs viven como COMANDOS con
 * keybinding propio en `CommandsBridge` → el registry los registra en el
 * sistema global de atajos automáticamente. Este componente queda para futuros
 * atajos que no sean comandos.
 */

import type { JSX } from 'react'

export function LayoutShortcuts(): JSX.Element | null {
  return null
}
