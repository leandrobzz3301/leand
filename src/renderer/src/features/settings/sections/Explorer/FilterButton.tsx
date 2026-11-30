// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Botón Filtrar compartido por Temas y Extensiones. Cada vista entrega sus
 * grupos; el componente solo pinta el botón del shell y su menú con submenús.
 */

import type { JSX } from 'react'
import { IconButton, ContextMenu, type ContextMenuItem } from '@ui'
import { ProductIcon } from '@services/productIcons/components'
import { t } from '@core/i18n'
import { useExplorerMenu } from './useExplorerMenu'

export interface FilterGroup {
  label: string
  options: ContextMenuItem[]
}

export function FilterButton({ groups }: { groups: FilterGroup[] }): JSX.Element {
  const menu = useExplorerMenu()
  const items: ContextMenuItem[] = groups.map((group) => ({
    label: group.label,
    submenu: group.options
  }))

  return (
    <>
      <IconButton
        label={t('common.filtrar')}
        size="sm"
        shape="rounded"
        aria-haspopup="menu"
        onClick={(event) => menu.showBelow(event.currentTarget, items)}
      >
        <ProductIcon id="filter" size={14} />
      </IconButton>
      {menu.menu ? (
        <ContextMenu
          x={menu.menu.x}
          y={menu.menu.y}
          items={menu.menu.items}
          trigger={menu.menu.trigger}
          onClose={menu.close}
        />
      ) : null}
    </>
  )
}
