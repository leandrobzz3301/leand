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

export function useExplorerMenu() {
  const [menu, setMenu] = useState<ExplorerMenuState | null>(null)

  const showBelow = useCallback((trigger: Element, items: ContextMenuItem[]): void => {
    const rect = trigger.getBoundingClientRect()
    setMenu((prev) =>
      prev?.trigger === trigger
        ? null
        : { x: rect.left, y: rect.bottom, trigger, items }
    )
  }, [])

  const close = useCallback((): void => setMenu(null), [])

  return { menu, showBelow, close }
}
