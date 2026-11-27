// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * VaultGate — el workspace del cascarón existe SOLO cuando hay un vault activo.
 *
 * Sin vault no se pinta ningún panel: la zona de trabajo muestra una invitación
 * a elegir uno. El widget de la titlebar sigue disponible para hacerlo.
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

export function VaultGate({ children }: { children: ReactNode }): JSX.Element {
  const [vault, setVault] = useState<string | null>(() => getActiveVault())
  const [switching, setSwitching] = useState(() => isVaultSwitching())

  useEffect(() => {
    const sync = (): void => setVault(getActiveVault())
    sync()
    const unsubVaults = subscribeToVaults(sync)
    const unsubSwitch = subscribeToVaultSwitch(() => setSwitching(isVaultSwitching()))
    return () => {
      unsubVaults()
      unsubSwitch()
    }
  }, [])

  // Durante el cambio se desmontan los paneles: ningún SEF puede escribir en
  // el vault nuevo con la caché del anterior antes de que recargue la ventana.
  if (switching) return <div className={styles.empty} />

  if (vault) return <>{children}</>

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
