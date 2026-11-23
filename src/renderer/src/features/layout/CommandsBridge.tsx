// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Registra los comandos genéricos de layout: visibilidad de slots y modo de
 * presentación de las tabs. Vive dentro de LayoutProvider.
 */

import { useEffect, type JSX } from 'react'
import { commandRegistry } from '@services/commands'
import { t, type MessageKey } from '@core/i18n'
import { isTabsDocked, setTabsDocked } from '@features/tabs'
import { toggleSlotVisibility } from './actions'
import type { SlotId } from './types'

const SLOT_COMMANDS: Array<{ id: string; slot: SlotId; titleKey: MessageKey }> = [
  { id: 'layout.toggleLeft', slot: 'left', titleKey: 'statusbar.toggle.left' },
  { id: 'layout.toggleCenter', slot: 'center', titleKey: 'statusbar.toggle.center' },
  { id: 'layout.toggleRight', slot: 'right', titleKey: 'statusbar.toggle.right' },
  { id: 'layout.toggleBottom', slot: 'bottom', titleKey: 'statusbar.toggle.bottom' }
]

export function LayoutCommandsBridge(): JSX.Element | null {
  useEffect(() => {
    const unsubs = SLOT_COMMANDS.map(({ id, slot, titleKey }) =>
      commandRegistry.register({
        id,
        get title() { return t(titleKey) },
        category: 'Paneles',
        run: () => toggleSlotVisibility(slot)
      })
    )
    return () => unsubs.forEach((unsub) => unsub())
  }, [])

  useEffect(() => {
    const unsub = commandRegistry.register({
      id: 'tabs.toggleDocked',
      get title() {
        return isTabsDocked() ? t('layout.tabs.arriba') : t('layout.tabs.al.panel')
      },
      category: 'Paneles',
      run: () => setTabsDocked(!isTabsDocked())
    })
    return unsub
  }, [])

  return null
}
