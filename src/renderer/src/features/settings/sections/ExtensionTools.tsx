// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Temas de iconos de la sección Extensiones. La carpeta ya no se elige acá:
 * las extensiones viven dentro del vault activo. Módulo compartido: lo usa el
 * tab Extensiones de Apariencia, debajo del explorador de tarjetas.
 */

import { useCallback, useEffect, useState, type JSX } from 'react'
import {
  listFileIconThemes,
  getActiveFileIconThemeId,
  setActiveFileIconTheme,
  subscribeToFileIcons
} from '@services/fileIcons'
import {
  listProductIconThemes,
  getActiveProductIconThemeId,
  setActiveProductIconTheme,
  subscribeToProductIcons,
  LEAND_PRODUCT_ICON_THEME_ID
} from '@services/productIcons'
import { t } from '@core/i18n'
import styles from './ExtensionsSection/ExtensionsSection.module.css'

export function ExtensionTools(): JSX.Element {
  const [iconThemes, setIconThemes] = useState(() => listFileIconThemes())
  const [activeIconTheme, setActiveIconTheme] = useState<string | null>(() =>
    getActiveFileIconThemeId()
  )
  const [productThemes, setProductThemes] = useState(() => listProductIconThemes())
  const [activeProductTheme, setActiveProductTheme] = useState<string>(() =>
    getActiveProductIconThemeId()
  )

  const refreshIconThemes = useCallback((): void => {
    setIconThemes(listFileIconThemes())
    setActiveIconTheme(getActiveFileIconThemeId())
  }, [])
  const refreshProductThemes = useCallback((): void => {
    setProductThemes(listProductIconThemes())
    setActiveProductTheme(getActiveProductIconThemeId())
  }, [])

  // Al montar se lee el estado actual: el boot pudo registrar los builtin
  // antes de que existiera el suscriptor y no hay emit posterior que avise.
  useEffect(() => {
    refreshIconThemes()
    refreshProductThemes()
    return subscribeToFileIcons(refreshIconThemes)
  }, [refreshIconThemes, refreshProductThemes])
  useEffect(() => subscribeToProductIcons(refreshProductThemes), [refreshProductThemes])

  return (
    <>
      {iconThemes.length > 0 && (
        <>
          <div className={styles.headerText} style={{ marginTop: 16 }}>
            <h3>{t('settings.iconos.de.archivos')}</h3>
            <p>{t('settings.el.explorer.y.las.tabs')}</p>
          </div>
          <ul className={styles.list}>
            {iconThemes.map((theme) => (
              <li key={theme.id} className={styles.row}>
                <div className={styles.rowInfo}>
                  <span className={styles.rowName}>{theme.name}</span>
                  <span className={styles.rowMeta}>{theme.id}</span>
                </div>
                <button
                  type="button"
                  className={styles.primaryButton}
                  disabled={activeIconTheme === theme.id}
                  onClick={() => setActiveFileIconTheme(theme.id)}
                >
                  {activeIconTheme === theme.id ? t('settings.activo') : t('settings.activar')}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className={styles.headerText} style={{ marginTop: 16 }}>
        <h3>{t('settings.iconos.de.la.interfaz')}</h3>
        <p>Botones, tabs y chevrons usan el tema activo (Leand = ProIcons).</p>
      </div>
      <ul className={styles.list}>
        <li className={styles.row}>
          <div className={styles.rowInfo}>
            <span className={styles.rowName}>{t('settings.leand')}</span>
            <span className={styles.rowMeta}>{LEAND_PRODUCT_ICON_THEME_ID}</span>
          </div>
          <button
            type="button"
            className={styles.primaryButton}
            disabled={activeProductTheme === LEAND_PRODUCT_ICON_THEME_ID}
            onClick={() => setActiveProductIconTheme(LEAND_PRODUCT_ICON_THEME_ID)}
          >
            {activeProductTheme === LEAND_PRODUCT_ICON_THEME_ID ? t('settings.activo') : t('settings.activar')}
          </button>
        </li>
        {productThemes.map((theme) => (
          <li key={theme.id} className={styles.row}>
            <div className={styles.rowInfo}>
              <span className={styles.rowName}>{theme.name}</span>
              <span className={styles.rowMeta}>{theme.id}</span>
            </div>
            <button
              type="button"
              className={styles.primaryButton}
              disabled={activeProductTheme === theme.id}
              onClick={() => setActiveProductIconTheme(theme.id)}
            >
              {activeProductTheme === theme.id ? t('settings.activo') : t('settings.activar')}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
