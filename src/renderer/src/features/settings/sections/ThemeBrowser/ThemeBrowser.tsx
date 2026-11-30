// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Explorador de temas SEF. El contenedor, el buscador, el botón Filtrar y el
 * menú salen del módulo compartido `Explorer/`; acá solo vive la grilla de
 * tarjetas y las acciones propias de temas.
 */

import type { JSX, MouseEvent } from 'react'
import { ContextMenu, IconButton } from '@ui'
import { ProductIcon } from '@services/productIcons/components'
import { DEFAULT_THEME_ID } from '@services/extensions'
import { ExplorerShell, FilterButton, explorerStyles } from '../Explorer'
import { useT } from '@core/i18n'
import { ThemeCard } from './ThemeCard'
import { useThemeBrowser } from './useThemeBrowser'
import styles from './ThemeBrowser.module.css'

export function ThemeBrowser(): JSX.Element {
  const t = useT()
  const browser = useThemeBrowser(t)
  const q = browser.query.trim()

  const onFallbackMenu = (event: MouseEvent<HTMLButtonElement>): void => {
    browser.openFallbackMenu(event.currentTarget)
  }

  return (
    <>
      {browser.allThemes.length === 0 ? (
        <p className={styles.empty}>{t('appearance.empty')}</p>
      ) : (
        <ExplorerShell
          query={browser.query}
          onQuery={browser.setQuery}
          placeholder={t('appearance.search.placeholder')}
          ariaLabel={t('appearance.search.aria')}
          containerRef={browser.browserRef}
          actions={
            <>
              <FilterButton groups={browser.filterGroups} />
              <IconButton
                label={t('appearance.font.fallbackAria')}
                title={t('appearance.font.actual', {
                  source: t('appearance.font.source'),
                  font: browser.activeFontFamily ?? t('appearance.font.none')
                })}
                size="sm"
                shape="rounded"
                aria-haspopup="menu"
                onClick={onFallbackMenu}
              >
                <ProductIcon id="font" size={14} />
              </IconButton>
              {browser.activeId !== null && browser.activeId !== DEFAULT_THEME_ID ? (
                <button
                  type="button"
                  className={explorerStyles.resetBtn}
                  onClick={browser.handleReset}
                >
                  {t('appearance.active.reset')}
                </button>
              ) : null}
            </>
          }
        >
          {browser.visibleThemes.length === 0 ? (
            <p className={explorerStyles.empty}>
              {q
                ? t('appearance.search.noResults', { query: q })
                : t('appearance.filter.empty')}
            </p>
          ) : (
            <div className={styles.grid}>
              {browser.visibleThemes.map((theme) => (
                <ThemeCard
                  key={theme.id}
                  theme={theme}
                  isActive={theme.id === browser.activeId}
                  onActivate={browser.handleActivate}
                />
              ))}
            </div>
          )}
        </ExplorerShell>
      )}

      {browser.activeId === null ? <p className={styles.baseNote}>{t('appearance.base.note')}</p> : null}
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
