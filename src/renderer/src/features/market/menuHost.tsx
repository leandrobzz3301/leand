// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Host del menú contextual usado por el form de publicar.
 *
 * Es el mismo `showContextMenu` del original, pero sin arrastrar el editor:
 * el shell ya tiene `ContextMenu` en `@ui`, así que sólo montamos ese menú en
 * un root propio del body. La UI del market queda idéntica.
 *
 * Recibe el `trigger` (el botón que lo abre) para dos cosas: que su
 * `pointerdown` no cuente como clic afuera, y que un segundo clic en el
 * MISMO botón alterne (cierre) en vez de reabrir.
 */

import { ContextMenu, type ContextMenuItem } from '@ui'
import { createRoot, type Root } from 'react-dom/client'

let container: HTMLDivElement | null = null
let root: Root | null = null
/** Trigger que abrió el menú actual (null si no hay menú o es programático). */
let openTrigger: Element | null = null

export function showContextMenu(
  x: number,
  y: number,
  items: ContextMenuItem[],
  placement: 'below' | 'above' = 'below',
  trigger?: Element | null
): void {
  if (!container) {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  }
  // Segundo clic en el mismo botón: alterna (cierra) en vez de reabrir.
  if (trigger && trigger === openTrigger) {
    openTrigger = null
    root?.render(null)
    return
  }
  openTrigger = trigger ?? null
  root?.render(
    <ContextMenu
      items={items}
      x={x}
      y={y}
      placement={placement}
      trigger={trigger}
      onClose={() => {
        openTrigger = null
        root?.render(null)
      }}
    />
  )
}
