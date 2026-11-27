// Copyright 2026 Scrakk Studio
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { useCallback, useEffect, useRef, useState, type JSX } from 'react'
import { ProductIcon } from '@services/productIcons/components'
import { setVaultRoot } from '@services/vault'
import {
  baseNameOf,
  getActiveVault,
  nextVault,
  prevVault,
  subscribeToVaults
} from '@services/vault'
import {
  showAnchoredModal,
  anchoredModalId,
  subscribeToModals,
  type AnchoredRect
} from '@services/modals'
import { VaultHistoryPanel } from './VaultHistoryPanel'
import { openFolder } from '@services/vault'
import styles from './VaultWidget.module.css'

import { t } from '@core/i18n'
/** Key del popover de vaults en el registry de modales (para toggle). */
const VAULT_POPOVER_KEY = 'vaults-history'

/**
 * Widget Vaults de la titlebar: botón con el nombre de la carpeta del
 * proyecto activo (real, nunca hardcodeado) + navegación ‹ › por el
 * historial. Si no hay vault a la derecha, muestra + (agregar).
 * El nombre abre el historial en el popover anclado global (sin overlay).
 */
export function VaultWidget(): JSX.Element {
  const nameRef = useRef<HTMLButtonElement | null>(null)
  const [current, setCurrent] = useState<string | null>(() => getActiveVault())
  const [, setTick] = useState(0)
  const [popoverOpen, setPopoverOpen] = useState(false)

  useEffect(() => {
    const sync = (): void => {
      setCurrent(getActiveVault())
      setTick((t) => t + 1)
    }
    sync()
    const unsubHistory = subscribeToVaults(sync)
    const onVaultChanged = (): void => sync()
    window.addEventListener('vault-changed', onVaultChanged)
    const unsubModals = subscribeToModals(() => {
      setPopoverOpen(anchoredModalId(VAULT_POPOVER_KEY) !== null)
    })
    return () => {
      unsubHistory()
      window.removeEventListener('vault-changed', onVaultChanged)
      unsubModals()
    }
  }, [])

  const openHistory = useCallback((): void => {
    const button = nameRef.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    const anchor: AnchoredRect = {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height
    }
    showAnchoredModal({
      key: VAULT_POPOVER_KEY,
      title: t('titlebar.vaults'),
      anchor,
      width: 300,
      placement: 'below',
      align: 'center',
      /* El panel pinta su propia cabecera para llevar ahí el paginador. */
      hideHeader: true,
      render: ({ close }) => <VaultHistoryPanel onNavigate={close} />
    })
  }, [])

  // El "+" no duplica la lógica: ejecuta el comando `vault.openFolder`
  // (que ya registra en el historial y setea la raíz). Así también respeta su
  // atajo y aparece en la paleta.
  const addVault = useCallback((): void => {
    void openFolder()
  }, [])

  const goTo = useCallback((path: string | null): void => {
    if (!path) return
    void setVaultRoot(path)
  }, [])

  const prev = prevVault(current)
  const next = nextVault(current)
  const label = current ? baseNameOf(current) : t('titlebar.sin.vault')

  return (
    <div className={styles.widget} role="group" aria-label={t('titlebar.vaults')}>
      <button
        type="button"
        className={styles.nav}
        aria-label={t('titlebar.vault.anterior')}
        title={prev ? `Ir a ${baseNameOf(prev)}` : t('titlebar.sin.vault.anterior')}
        disabled={!prev}
        onClick={() => goTo(prev)}
      >
        <ProductIcon id="chevron-right" size={13} style={{ transform: 'rotate(180deg)' }} />
      </button>
      <button
        ref={nameRef}
        type="button"
        className={[styles.name, popoverOpen ? styles.nameOpen : null].filter(Boolean).join(' ')}
        aria-label={`Vault activo: ${label}. Abrir historial`}
        aria-expanded={popoverOpen}
        title={current ?? label}
        onClick={openHistory}
      >
        <span className={styles.nameText}>{label}</span>
      </button>
      {next ? (
        <button
          type="button"
          className={styles.nav}
          aria-label={t('titlebar.vault.siguiente')}
          title={`Ir a ${baseNameOf(next)}`}
          onClick={() => goTo(next)}
        >
          <ProductIcon id="chevron-right" size={13} />
        </button>
      ) : (
        <button
          type="button"
          className={styles.nav}
          aria-label={t('titlebar.agregar.vault')}
          title={t('titlebar.agregar.vault')}
          onClick={addVault}
        >
          <ProductIcon id="plus" size={13} />
        </button>
      )}
    </div>
  )
}
