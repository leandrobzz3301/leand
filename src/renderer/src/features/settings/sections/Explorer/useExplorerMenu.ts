// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/** Estado del menú contextual del explorador: anclado al botón que lo abre. */

import { useCallback, useState } from 'react'
import type { ContextMenuItem } from '@ui'

export interface ExplorerMenuState {
  x: number
  y: number
  trigger: Element
  items: ContextMenuItem[]
}

/** Margen de seguridad con respecto al borde de la ventana (coincide con el
 *  valor que usa el menú genérico para clampear su posición). */
const MENU_MARGIN = 8
const MIN_MENU_WIDTH = 180

export function useExplorerMenu() {
  const [menu, setMenu] = useState<ExplorerMenuState | null>(null)

  const showBelow = useCallback((trigger: Element, items: ContextMenuItem[]): void => {
    const rect = trigger.getBoundingClientRect()
    const margin = MENU_MARGIN
    const menuWidth = MIN_MENU_WIDTH
    // Elegimos anchor x: preferimos pegar el menú a la derecha del botón cuando
    // cabe (para que los submenús a la derecha no queden cortados), pero si no
    // hay espacio a la derecha, alineamos el menú a la izquierda del botón y lo
    // desplazamos hacia la izquierda hasta que quepa dentro de la ventana.
    const xFromRight = rect.right - menuWidth
    const xChoice =
      xFromRight >= margin ? xFromRight : Math.max(margin, rect.left - menuWidth)
    const x = Math.min(Math.max(margin, xChoice), window.innerWidth - menuWidth - margin)
    setMenu((prev) =>
      prev?.trigger === trigger
        ? null
        : { x, y: rect.bottom, trigger, items }
    )
  }, [])

  const close = useCallback((): void => setMenu(null), [])

  return { menu, showBelow, close }
}
