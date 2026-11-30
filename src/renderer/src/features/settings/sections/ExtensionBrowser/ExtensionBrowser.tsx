// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Explorador de extensiones. Compone piezas presentacionales y el hook que
 * dueño del estado; ninguna pieza conoce el registry ni el storage directamente.
 */

import { Fragment, type JSX, type MouseEvent } from 'react'
import { ContextMenu, IconButton } from '@ui'
import { ProductIcon } from '@services/productIcons/components'
import { ExtensionRegistry } from '@services/extensions'
import { isExtensionEnabled } from '@services/extensions'
import { inferNamespace } from '@services/extensionData'
import { LEAND_PRODUCT_ICON_THEME_ID } from '@services/productIcons'
import { t } from '@core/i18n'
import styles from '../ExtensionsSection/ExtensionsSection.module.css'
import { ExtensionCard } from './ExtensionCard'
import { ExplorerShell, FilterButton, explorerStyles, type FilterGroup } from '../Explorer'
import { ExtensionDataDetails } from './ExtensionDataDetails'
import { contributionsText } from './helpers'
import { useExtensionBrowser } from './useExtensionBrowser'
import { useIconThemes } from './useIconThemes'

export interface ExtensionBrowserProps {
  compact?: boolean
}

export function ExtensionBrowser({ compact = false }: ExtensionBrowserProps): JSX.Element {
  const browser = useExtensionBrowser()
  const iconThemes = useIconThemes()

  const filterGroups: FilterGroup[] = [
    {
      label: t('appearance.filter.creator'),
      options: [
        { label: t('appearance.filter.all'), checked: browser.creator === 'all', onClick: () => browser.setCreator('all') },
        ...browser.creators.map((entry) => ({
          label: entry.label,
          shortcut: String(entry.count),
          checked: browser.creator === entry.key,
          onClick: () => browser.setCreator(entry.key)
        }))
      ]
    },
    {
      label: t('appearance.sort.label'),
      options: [
        { label: t('appearance.sort.version'), checked: browser.sort === 'version', onClick: () => browser.setSort('version') },
        { label: t('appearance.sort.name'), checked: browser.sort === 'name', onClick: () => browser.setSort('name') }
      ]
    }
  ]

  const onIconsMenu = (event: MouseEvent<HTMLButtonElement>): void => {
    const trigger = event.currentTarget
    browser.menu.showBelow(trigger, [
      {
        label: t('settings.iconos.de.archivos'),
        submenu: iconThemes.fileThemes.map((theme) => ({
          label: theme.name,
          checked: iconThemes.activeFileTheme === theme.id,
          onClick: () => iconThemes.selectFile(theme.id)
        }))
      },
      {
        label: t('settings.iconos.de.la.interfaz'),
        submenu: [
          {
            label: t('settings.leand'),
            checked: iconThemes.activeProductTheme === LEAND_PRODUCT_ICON_THEME_ID,
            onClick: () => iconThemes.selectProduct(LEAND_PRODUCT_ICON_THEME_ID)
          },
          ...iconThemes.productThemes.map((theme) => ({
            label: theme.name,
            checked: iconThemes.activeProductTheme === theme.id,
            onClick: () => iconThemes.selectProduct(theme.id)
          }))
        ]
      }
    ])
  }

  return (
    <>
      <ExplorerShell
        query={browser.query}
        onQuery={browser.setQuery}
        placeholder={t('settings.extensiones.buscar')}
        ariaLabel={t('settings.extensiones.buscar.aria')}
        compact={compact}
        actions={
          <>
            <FilterButton groups={filterGroups} />
            <IconButton
              label={t('settings.iconos')}
              size="sm"
              shape="rounded"
              aria-haspopup="menu"
              onClick={onIconsMenu}
            >
              <ProductIcon id="file-multiple" size={14} />
            </IconButton>
            <button
              type="button"
              className={explorerStyles.resetBtn}
              disabled={browser.busy}
              onClick={() => void browser.handleInstall()}
            >
              {t('settings.instalar.sef')}
            </button>
          </>
        }
      >

        {browser.items.length === 0 ? (
          <p className={explorerStyles.empty}>
            {browser.query.trim()
              ? t('appearance.search.noResults', { query: browser.query.trim() })
              : t('settings.no.hay.extensiones.cargadas')}
          </p>
        ) : (
          <div className={styles.grid} aria-busy={browser.busy}>
            {browser.items.map((item) => {
              const enabled = isExtensionEnabled(item.id)
              return (
                <Fragment key={item.id}>
                  <ExtensionCard
                    item={item}
                    enabled={enabled}
                    expanded={browser.expandedIds.has(item.id)}
                    onToggle={(next) => void browser.handleToggle(item, next)}
                    onToggleDetails={() => browser.toggleDetails(item)}
                  />
                  {browser.expandedIds.has(item.id) ? (
                    <ExtensionDataDetails
                      id={item.id}
                      namespace={inferNamespace(item.id, item.namespace ?? ExtensionRegistry.getExtension(item.id)?.dataNamespace)}
                      author={item.isBuiltin ? t('settings.leand') : (item.author?.trim() || item.name)}
                      version={item.version}
                      contributions={contributionsText(item, enabled)}
                      onMenu={(event) => browser.openDetailsMenu(event, item)}
                    />
                  ) : null}
                </Fragment>
              )
            })}
          </div>
        )}
      </ExplorerShell>

      {browser.status ? (
        <p className={browser.status.kind === 'ok' ? explorerStyles.statusOk : explorerStyles.statusError}>
          {browser.status.text}
        </p>
      ) : null}

      {browser.menu.menu ? (
        <ContextMenu
          x={browser.menu.menu.x}
          y={browser.menu.menu.y}
          items={browser.menu.menu.items}
          trigger={browser.menu.menu.trigger}
          onClose={browser.menu.close}
        />
      ) : null}
    </>
  )
}
