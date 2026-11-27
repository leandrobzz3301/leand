// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Raíz activa del vault. Las extensiones viven DENTRO del vault seleccionado:
 * elegir vault fija la raíz de extensiones, publica las roots del jail, carga
 * el estado persistido en `<vault>/.leand/state.json` y carga las extensiones
 * instaladas ahí. El evento `vault-changed` mantiene a los suscriptores alineados.
 */

import { joinVaultPath, VAULT_INSTALLED_DIR } from '@shared/vault'
import { api } from '@services/api'
import { setVaultRoots } from '@services/extensions/vaultRoots'
import { loadInstalledExtensions } from '@services/extensions/loader/installed'
import {
  flushVaultStorage,
  hydrateVaultStorage,
  installVaultWebStorage,
  migrateLegacyStorage
} from './storage'
import { applyVaultPreferences } from './preferences'
import { getActiveVault, recordVault, removeVault } from './history'

function normalize(path: string): string {
  return path.replace(/[\\/]+$/, '')
}

/** Mientras se cambia de vault el workspace se oculta (no se montan paneles). */
let switching = false
const switchListeners = new Set<() => void>()

export function isVaultSwitching(): boolean {
  return switching
}

export function subscribeToVaultSwitch(listener: () => void): () => void {
  switchListeners.add(listener)
  return () => {
    switchListeners.delete(listener)
  }
}

function setSwitching(value: boolean): void {
  switching = value
  for (const listener of [...switchListeners]) {
    try {
      listener()
    } catch {
      // Un suscriptor roto no tumba a los demás.
    }
  }
}

/**
 * Selecciona una carpeta ya conocida (historial) como vault activo.
 *
 * Termina recargando la ventana, igual que hace VS Code al cambiar de
 * workspace: los bundles SEF (Pendientes, Notas, Rutina, …) siembran su caché
 * en `activate()` y no se enteran de que `localStorage` cambió por debajo.
 * Recargar garantiza que TODOS los módulos —y el layout— se reconstruyan desde
 * el `state.json` del vault nuevo.
 */
export async function setVaultRoot(path: string): Promise<void> {
  if (!path) return
  const target = normalize(path)
  if (getActiveVault() === target) return
  setSwitching(true)
  try {
    // 1. Vaciar escrituras del vault anterior ANTES de cambiar la raíz que
    //    resuelve el main; si no, podrían caer en el vault nuevo.
    await flushVaultStorage()
    // Las extensiones se instalan DENTRO del vault, nunca en userData.
    if (api?.extensions) {
      await api.extensions.setDir(joinVaultPath(target, VAULT_INSTALLED_DIR))
    }

    // 2. Publicar primero: el main necesita la root para resolver state.json.
    await setVaultRoots([target])
    recordVault(target)

    // 3. Hidratar y reaplicar preferencias, ya con el vault nuevo. El parche
    //    de window.localStorage también se instala si el vault se eligió en
    //    esta misma sesión (no estaba activo al arrancar).
    installVaultWebStorage()
    await hydrateVaultStorage()
    await migrateLegacyStorage()
    applyVaultPreferences()

    // 4. Recargar la ventana: las cachés de los SEF y del layout se reinician desde
    //    el estado del vault nuevo. Fallback sin `location` (tests): seguir
    //    con la carga en caliente y el evento de siempre.
    await flushVaultStorage()
    if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
      window.location.reload()
      return
    }

    await loadInstalledExtensions()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vault-changed', { detail: { path: target } }))
    }
    setSwitching(false)
  } catch (error) {
    // Un vault ilegible no debe tumbar la UI: se conserva el estado anterior.
    console.warn('[vault] no se pudo activar el vault', error)
    setSwitching(false)
  }
}

/**
 * Olvida un vault del historial. Si era el activo se cierra el workspace y se
 * recarga, igual que al cambiar de vault: los SEF deben soltar su caché.
 */
export async function forgetVault(path: string): Promise<void> {
  if (!path) return
  const wasActive = removeVault(normalize(path))
  try {
    if (wasActive) {
      await flushVaultStorage()
      await setVaultRoots([])
      if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
        window.location.reload()
      }
    }
  } catch (error) {
    console.warn('[vault] no se pudo olvidar el vault activo', error)
  }
}

/** Abre el selector nativo y aplica la carpeta elegida como vault. */
export async function openFolder(): Promise<void> {
  if (!api?.extensions) return
  try {
    const picked = await api.extensions.openDir()
    if (picked) await setVaultRoot(picked)
  } catch {
    // Sin puente o diálogo cancelado: se conserva el vault actual.
  }
}
