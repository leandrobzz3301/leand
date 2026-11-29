// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Sección Experimental — sólo las preferencias de chrome del cascarón:
 * modo compacto, bordes extra, desactivar una activity bar, tabs del mismo
 * tamaño y centrado del texto de la tab. Las opciones de IDE se dejaron fuera.
 */

import { useEffect, useState, type JSX, type MouseEvent } from 'react'
import { ContextMenu, ToggleSwitch, type ContextMenuItem } from '@ui'
import { ProductIcon } from '@services/productIcons/components'
import {
  getDisabledActivitySide,
  setDisabledActivitySide,
  subscribeToActivityBarSettings,
  type DisabledActivitySide
} from '@services/activityBarSettings'
import {
  isCompactChromeEnabled,
  setCompactChromeEnabled,
  isExtraBordersEnabled,
  setExtraBordersEnabled,
  subscribeToCompactChrome
} from '@services/compactChrome'
import {
  setSingleTabStrip,
  showsSingleTabStrip,
  STRIP_SLOTS,
  subscribeToTabStripSettings,
  type StripSlot
} from '@services/tabStripSettings'
import {
  clampTabWidth,
  getTabWidth,
  isTabLabelCentered,
  isTabWidthFixed,
  setTabLabelCentered,
  setTabWidth,
  setTabWidthFixed,
  subscribeToTabWidth,
  TAB_WIDTH_MAX,
  TAB_WIDTH_MIN
} from '@features/tabs'
import { t } from '@core/i18n'
import { LayoutMini } from './components/LayoutMini'
import styles from './ExperimentalSection.module.css'

export function ExperimentalSection(): JSX.Element {
  const [compactChrome, setCompactChrome] = useState<boolean>(() => isCompactChromeEnabled())
  const [extraBorders, setExtraBorders] = useState<boolean>(() => isExtraBordersEnabled())
  const [disabledSide, setDisabledSide] = useState<DisabledActivitySide>(getDisabledActivitySide)
  const [fixedTabs, setFixedTabs] = useState<boolean>(() => isTabWidthFixed())
  const [tabWidth, setTabWidthState] = useState<number>(() => getTabWidth())
  const [centerLabel, setCenterLabel] = useState<boolean>(() => isTabLabelCentered())
  // El slider conserva el ancho configurado: la manija muestra el valor real.
  const [sliderValue, setSliderValue] = useState<number>(() => getTabWidth())
  const [singleStrips, setSingleStrips] = useState<Record<StripSlot, boolean>>(() =>
    Object.fromEntries(
      STRIP_SLOTS.map((slot) => [slot, showsSingleTabStrip(slot)])
    ) as Record<StripSlot, boolean>
  )
  const [menu, setMenu] = useState<{
    x: number
    y: number
    items: ContextMenuItem[]
    trigger: Element
  } | null>(null)

  useEffect(
    () =>
      subscribeToCompactChrome(() => {
        setCompactChrome(isCompactChromeEnabled())
        setExtraBorders(isExtraBordersEnabled())
      }),
    []
  )

  useEffect(
    () =>
      subscribeToActivityBarSettings(() => {
        setDisabledSide(getDisabledActivitySide())
      }),
    []
  )

  useEffect(
    () =>
      subscribeToTabStripSettings(() => {
        setSingleStrips(
          Object.fromEntries(
            STRIP_SLOTS.map((slot) => [slot, showsSingleTabStrip(slot)])
          ) as Record<StripSlot, boolean>
        )
      }),
    []
  )

  useEffect(
    () =>
      subscribeToTabWidth(() => {
        setFixedTabs(isTabWidthFixed())
        const width = getTabWidth()
        setTabWidthState(width)
        setSliderValue(width)
        setCenterLabel(isTabLabelCentered())
      }),
    []
  )

  const sideLabel: Record<DisabledActivitySide, string> = {
    none: t('settings.activitybar.none'),
    left: t('settings.activitybar.left'),
    right: t('settings.activitybar.right')
  }

  const openDisabledSideMenu = (event: MouseEvent<HTMLButtonElement>): void => {
    const trigger = event.currentTarget
    const rect = trigger.getBoundingClientRect()
    const sides: DisabledActivitySide[] = ['none', 'left', 'right']
    setMenu((prev) =>
      prev?.trigger === trigger
        ? null
        : {
            x: rect.left,
            y: rect.bottom,
            trigger,
            items: sides.map((value): ContextMenuItem => ({
              label: sideLabel[value],
              checked: disabledSide === value,
              onClick: () => {
                setDisabledActivitySide(value)
                setMenu(null)
              }
            }))
          }
    )
  }

  return (
    <div className={styles.section}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h3>{t('settings.experimental')}</h3>
          <p>{t('settings.experimental.descripcion')}</p>
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{t('settings.chrome.compacto')}</span>
          <span className={styles.rowHint}>{t('settings.chrome.compacto.hint')}</span>
        </div>
        <ToggleSwitch
          checked={compactChrome}
          onChange={(next) => {
            setCompactChromeEnabled(next)
            setCompactChrome(next)
          }}
          label={t('settings.chrome.compacto')}
        />
      </div>

      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{t('settings.chrome.bordes.extra')}</span>
          <span className={styles.rowHint}>{t('settings.chrome.bordes.extra.hint')}</span>
        </div>
        <ToggleSwitch
          checked={extraBorders}
          disabled={!compactChrome}
          onChange={(next) => {
            setExtraBordersEnabled(next)
            setExtraBorders(next)
          }}
          label={t('settings.chrome.bordes.extra')}
        />
      </div>

      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{t('settings.activitybar.desactivar')}</span>
          <span className={styles.rowHint}>{t('settings.activitybar.desactivar.hint')}</span>
        </div>
        <div className={styles.rowControl}>
          <button type="button" className={styles.pickerBtn} onClick={openDisabledSideMenu}>
            <span className={styles.pickerValue}>{sideLabel[disabledSide]}</span>
            <ProductIcon id="chevron-down" size={12} className={styles.pickerCaret} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{t('settings.tabs.mismo.tamano')}</span>
          <span className={styles.rowHint}>{t('settings.tabs.mismo.tamano.hint')}</span>
        </div>
        <div className={styles.rowControl}>
          <div className={styles.sliderWrap}>
            <input
              className={styles.widthSlider}
              type="range"
              min={TAB_WIDTH_MIN}
              max={TAB_WIDTH_MAX}
              value={sliderValue}
              disabled={!fixedTabs}
              aria-label={t('settings.tabs.mismo.tamano.ancho')}
              onChange={(event) => {
                const next = clampTabWidth(Number(event.target.value))
                setSliderValue(next)
                setTabWidth(next)
                setTabWidthState(next)
              }}
            />
            <span className={styles.widthValue}>{tabWidth} px</span>
          </div>
          <ToggleSwitch
            checked={fixedTabs}
            onChange={(next) => {
              setTabWidthFixed(next)
              setFixedTabs(next)
            }}
            label={t('settings.tabs.mismo.tamano')}
          />
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{t('settings.tabs.centrar.texto')}</span>
          <span className={styles.rowHint}>{t('settings.tabs.centrar.texto.hint')}</span>
        </div>
        <ToggleSwitch
          checked={centerLabel}
          disabled={!fixedTabs}
          onChange={(next) => {
            setTabLabelCentered(next)
            setCenterLabel(next)
          }}
          label={t('settings.tabs.centrar.texto')}
        />
      </div>

      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{t('settings.tabs.strip.titulo')}</span>
          <span className={styles.rowHint}>{t('settings.tabs.strip.hint')}</span>
        </div>
        <LayoutMini
          values={singleStrips}
          onToggle={(slot, next) => {
            setSingleTabStrip(slot, next)
            setSingleStrips((current) => ({ ...current, [slot]: next }))
          }}
        />
      </div>

      {menu ? (
        <ContextMenu
          items={menu.items}
          x={menu.x}
          y={menu.y}
          trigger={menu.trigger}
          onClose={() => setMenu(null)}
        />
      ) : null}
    </div>
  )
}
