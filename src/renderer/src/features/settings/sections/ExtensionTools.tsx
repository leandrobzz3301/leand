// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Herramientas de la sección Extensiones: carpeta configurable, instalación
 * de `.sef`/`.vsix` y temas de iconos. Módulo compartido: lo usa la sección
 * Extensiones y también el tab Extensiones de Apariencia, debajo del
 * explorador de tarjetas.
 */

import { useCallback, useEffect, useState, type JSX } from 'react'
import { ProductIcon } from '@services/productIcons/components'
import { enableExtension, ExtensionRegistry } from '@services/extensions'
import {
  loadInstalledExtensions,
  registerInstalledExtension,
  unregisterInstalledExtension
} from '@services/extensions/loader/installed'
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
import { api } from '@services/api'
import { t } from '@core/i18n'
import styles from './ExtensionsSection/ExtensionsSection.module.css'

type Status = { kind: 'ok' | 'error'; text: string } | null

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function activateIconThemes(extensionId: string): string[] {
  const applied: string[] = []
  const fileTheme = listFileIconThemes().find((theme) => theme.extensionId === extensionId)
  if (fileTheme && setActiveFileIconTheme(fileTheme.id)) {
    applied.push(`iconos de archivos: ${fileTheme.name}`)
  }
  const productTheme = listProductIconThemes().find((theme) => theme.extensionId === extensionId)
  if (productTheme && setActiveProductIconTheme(productTheme.id)) {
    applied.push(`iconos UI: ${productTheme.name}`)
  }
  return applied
}

export function ExtensionTools(): JSX.Element {
  const [dir, setDir] = useState('')
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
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

  const refreshDir = useCallback(async (): Promise<void> => {
    if (!api?.extensions) return
    try {
      setDir(await api.extensions.extensionsDir())
    } catch {
      // Sin puente nativo: se muestra la ruta vacía.
    }
  }, [])
  useEffect(() => {
    void refreshDir()
  }, [refreshDir])

  // Al cambiar la raíz hay que desregistrar lo viejo y volver a cargar, o el
  // registry seguiría mostrando las extensiones de la carpeta anterior.
  const reloadInstalledRuntime = useCallback(async (): Promise<void> => {
    for (const extension of [...ExtensionRegistry.getExtensions()]) {
      if (!extension.isBuiltin) unregisterInstalledExtension(extension.id)
    }
    await loadInstalledExtensions()
  }, [])

  const dirBridgeReady = useCallback((): boolean => {
    const methods = ['extensionsDir', 'setDir', 'resetDir', 'openDir'] as const
    if (methods.every((method) => typeof api.extensions?.[method] === 'function')) return true
    setStatus({ kind: 'error', text: t('settings.extensiones.carpeta.sin.bridge') })
    return false
  }, [])

  const handleOpenDir = useCallback(async (): Promise<void> => {
    if (!dirBridgeReady()) return
    try {
      const picked = await api.extensions.openDir()
      if (picked) setDir(picked)
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    }
  }, [dirBridgeReady])

  const handleApplyDir = useCallback(async (): Promise<void> => {
    if (!dirBridgeReady()) return
    setBusy(true)
    setStatus(null)
    try {
      await api.extensions.setDir(dir.trim())
      await reloadInstalledRuntime()
      await refreshDir()
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }, [dir, dirBridgeReady, reloadInstalledRuntime, refreshDir])

  const handleResetDir = useCallback(async (): Promise<void> => {
    if (!dirBridgeReady()) return
    setBusy(true)
    setStatus(null)
    try {
      await api.extensions.resetDir()
      await reloadInstalledRuntime()
      await refreshDir()
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }, [dirBridgeReady, reloadInstalledRuntime, refreshDir])

  const handleInstall = useCallback(async (): Promise<void> => {
    if (!api?.extensions) {
      setStatus({ kind: 'error', text: t('settings.el.puente.nativo.no.esta') })
      return
    }
    setBusy(true)
    setStatus(null)
    try {
      const picked = await api.extensions.pickSef()
      if (!picked.success || !picked.path) return
      const result = await api.extensions.installSef(picked.path)
      if (!result.success) {
        setStatus({ kind: 'error', text: result.error })
        return
      }
      await registerInstalledExtension(result.extension)
      enableExtension(result.extension.id)
      const applied = activateIconThemes(result.extension.id)
      setStatus({
        kind: 'ok',
        text: `"${result.extension.name}" instalada.` +
          (applied.length > 0 ? ` Aplicados: ${applied.join(' + ')}.` : '')
      })
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }, [])

  const handleInstallVsix = useCallback(async (): Promise<void> => {
    if (!api?.extensions) {
      setStatus({ kind: 'error', text: t('settings.el.puente.nativo.no.esta') })
      return
    }
    setBusy(true)
    setStatus(null)
    try {
      const picked = await api.extensions.pickVsix()
      if (!picked.success || !picked.path) return
      const result = await api.extensions.installVsix(picked.path)
      if (!result.success) {
        setStatus({ kind: 'error', text: result.error })
        return
      }
      await registerInstalledExtension(result.extension)
      enableExtension(result.extension.id)
      const pct = Math.round(result.compat.coverage * 100)
      const parts: string[] = []
      if (result.compat.translatedFileIcons > 0) parts.push(`${result.compat.translatedFileIcons} tema(s) de iconos`)
      if (result.compat.translatedThemes > 0) parts.push(`${result.compat.translatedThemes} tema(s) de color`)
      if (result.compat.translatedProductIcons > 0) parts.push(`${result.compat.translatedProductIcons} tema(s) de iconos UI`)
      const base = `"${result.extension.name}" convertida (${pct}% compatible, ${parts.join(' + ') || t('settings.sin.aportes')}).`
      const applied = activateIconThemes(result.extension.id)
      const appliedText = applied.length > 0 ? ` Aplicados: ${applied.join(' + ')}.` : ''
      setStatus({
        kind: result.compat.warning ? 'error' : 'ok',
        text: result.compat.warning ? `${base} ${result.compat.warning}${appliedText}` : `${base}${appliedText}`
      })
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }, [])

  return (
    <>
      <div className={styles.dirBox} title={t('settings.extensiones.carpeta')}>
        <div className={styles.dirInputWrap}>
          <input
            className={styles.dirInput}
            value={dir}
            onChange={(event) => setDir(event.target.value)}
            aria-label={t('settings.extensiones.carpeta.aria')}
            spellCheck={false}
          />
          <button
            type="button"
            className={styles.dirIcon}
            title={t('settings.extensiones.carpeta.restablecer')}
            aria-label={t('settings.extensiones.carpeta.restablecer')}
            disabled={busy}
            onClick={() => void handleResetDir()}
          >
            <ProductIcon id="refresh" size={13} />
          </button>
          <button
            type="button"
            className={styles.dirIcon}
            title={t('settings.extensiones.carpeta.abrir')}
            aria-label={t('settings.extensiones.carpeta.abrir')}
            onClick={() => void handleOpenDir()}
          >
            <ProductIcon id="folder" size={13} />
          </button>
        </div>
        <button
          type="button"
          className={styles.dirButton}
          disabled={busy}
          onClick={() => void handleApplyDir()}
        >
          {t('settings.extensiones.carpeta.aplicar')}
        </button>
      </div>

      <div className={styles.footer}>
        <button type="button" className={styles.primaryButton} disabled={busy} onClick={() => void handleInstall()}>
          <ProductIcon id="download" size={14} />
          {t('settings.instalar.sef')}
        </button>
        <button type="button" className={styles.primaryButton} disabled={busy} onClick={() => void handleInstallVsix()}>
          <ProductIcon id="download" size={14} />
          {t('settings.instalar.vsix')}
        </button>
        {status ? (
          <span className={status.kind === 'ok' ? styles.statusOk : styles.statusError}>{status.text}</span>
        ) : null}
      </div>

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
                  disabled={busy || activeIconTheme === theme.id}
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
            disabled={busy || activeProductTheme === LEAND_PRODUCT_ICON_THEME_ID}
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
              disabled={busy || activeProductTheme === theme.id}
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
