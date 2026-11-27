// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * VaultGate — el workspace del cascarón existe SOLO cuando hay un vault activo.
 *
 * Sin vault no se pinta ningún panel: la zona de trabajo muestra una invitación
 * a elegir uno. El widget de la titlebar sigue disponible para hacerlo.
 *
 * `VaultGuard` es la misma condición sin el estado vacío: sirve para ocultar
 * piezas de chrome (statusbar, menú de la titlebar) sin duplicar la lógica ni
 * hardcodear qué debe esconderse.
 */

import { useEffect, useState, type JSX, type ReactNode } from 'react'
import { ProductIcon } from '@services/productIcons/components'
import {
  getActiveVault,
  isVaultSwitching,
  openFolder,
  subscribeToVaults,
  subscribeToVaultSwitch
} from '@services/vault'
import styles from './VaultGate.module.css'

import { t } from '@core/i18n'

/** ¿Hay un vault usable? Re-activo ante cambios de vault o de cambio en curso. */
export function useVaultAvailable(): boolean {
  const [available, setAvailable] = useState(() => !!getActiveVault() && !isVaultSwitching())

  useEffect(() => {
    const sync = (): void => setAvailable(!!getActiveVault() && !isVaultSwitching())
    sync()
    const unsubVaults = subscribeToVaults(sync)
    const unsubSwitch = subscribeToVaultSwitch(sync)
    return () => {
      unsubVaults()
      unsubSwitch()
    }
  }, [])

  return available
}

/** Oculta sus hijos mientras no haya vault (o mientras se está cambiando). */
export function VaultGuard({ children }: { children: ReactNode }): JSX.Element | null {
  if (!useVaultAvailable()) return null
  return <>{children}</>
}

export function VaultGate({ children }: { children: ReactNode }): JSX.Element {
  if (useVaultAvailable()) return <>{children}</>

  return (
    <div className={styles.empty}>
      <span className={styles.icon} aria-hidden="true">
        <ProductIcon id="folder" size={28} />
      </span>
      <p className={styles.text}>{t('vault.elegi.para.ver')}</p>
      <button type="button" className={styles.button} onClick={() => void openFolder()}>
        <ProductIcon id="plus" size={14} />
        {t('vault.elegir')}
      </button>
    </div>
  )
}
