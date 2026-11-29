// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Storage del vault — reemplazo de `window.localStorage` para TODO el estado
 * de la app (menos el registro de vaults, que vive en `vault/history.ts`).
 *
 * Implementa la interfaz `Storage` completa, con propiedades enumerables como
 * la Web Storage nativa. Eso importa porque los bundles SEF legacy (p. ej.
 * Geoda · Pendientes) hacen `Object.keys(localStorage)` para borrar un
 * "directorio" de documentos: con un objeto plano eso ya no funcionaría.
 *
 * El main es el dueño del disco: resuelve `<vault>/.leand/state.json` desde
 * las roots del shell, así que el renderer nunca elige una ruta. Acá se mantiene
 * una caché síncrona (igual que `ExtensionStorage`) y las escrituras viajan por
 * IPC sin bloquear; `flushVaultStorage()` espera las pendientes antes de
 * cambiar de vault.
 *
 * Sin puente IPC (tests/SSR) se delega a la Web Storage nativa: el
 * comportamiento es idéntico al de antes y los tests siguen siendo válidos.
 */

import { api } from '@services/api'
import { captureNativeStorage, getNativeStorage } from './nativeStorage'

type Listener = () => void

const bridge = api?.vault
const listeners = new Set<Listener>()
const pending = new Set<Promise<void>>()
let installed = false

function emit(): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // Un suscriptor roto no tumba a los demás.
    }
  }
}

function track(promise: Promise<void> | undefined): void {
  if (!promise) return
  void promise.finally(() => pending.delete(promise))
  pending.add(promise)
}

class VaultWebStorage implements Storage {
  /** Claves de datos: propiedades propias enumerables ( igual que Chromium). */
  private keys(): string[] {
    return Object.keys(this)
  }

  get length(): number {
    const native = bridge ? null : getNativeStorage()
    if (native) return native.length
    return this.keys().length
  }

  key(index: number): string | null {
    const native = bridge ? null : getNativeStorage()
    if (native) return native.key(index)
    return this.keys()[index] ?? null
  }

  getItem(key: string): string | null {
    const native = bridge ? null : getNativeStorage()
    if (native) return native.getItem(key)
    return Object.prototype.hasOwnProperty.call(this, key)
      ? (this as unknown as Record<string, string>)[key]
      : null
  }

  setItem(key: string, value: string): void {
    const raw = String(value)
    const native = bridge ? null : getNativeStorage()
    if (native) {
      native.setItem(key, raw)
      return
    }
    Object.defineProperty(this, key, {
      value: raw,
      writable: true,
      enumerable: true,
      configurable: true
    })
    track(bridge.save(key, raw))
  }

  removeItem(key: string): void {
    const native = bridge ? null : getNativeStorage()
    if (native) {
      native.removeItem(key)
      return
    }
    delete (this as unknown as Record<string, string>)[key]
    track(bridge.save(key, null))
  }

  clear(): void {
    const native = bridge ? null : getNativeStorage()
    if (native) {
      native.clear()
      return
    }
    for (const key of this.keys()) delete (this as unknown as Record<string, string>)[key]
    track(bridge.clear())
  }

  /** Reemplaza la caché con lo que leyó el main. No persiste (es una carga). */
  replaceAll(data: Record<string, string>): void {
    for (const key of this.keys()) delete (this as unknown as Record<string, string>)[key]
    for (const [key, value] of Object.entries(data)) {
      if (typeof value !== 'string') continue
      Object.defineProperty(this, key, {
        value,
        writable: true,
        enumerable: true,
        configurable: true
      })
    }
  }

  [Symbol.iterator](): IterableIterator<[string, string]> {
    const keys = this.keys()
    let i = 0
    return {
      next: (): IteratorResult<[string, string]> => {
        if (i >= keys.length) return { done: true, value: undefined as never }
        const key = keys[i]
        i += 1
        return { done: false, value: [key, this.getItem(key) ?? ''] }
      },
      [Symbol.iterator]() {
        return this
      }
    }
  }
}

/** La Storage que usa todo el renderer (shell + bundles SEF). */
export const webStorage = new VaultWebStorage()

/**
 * Carga el estado del vault activo. Se llama al arrancar (antes del primer
 * paint) y cada vez que se elige otro vault.
 */
export async function hydrateVaultStorage(): Promise<void> {
  await flushVaultStorage()
  if (!bridge) {
    webStorage.replaceAll({})
    emit()
    return
  }
  const loaded = await bridge.load()
  webStorage.replaceAll(loaded && typeof loaded === 'object' ? loaded : {})
  emit()
}

/**
 * Pasa al vault el estado que las versiones anteriores dejaron en localStorage
 * (documentos de Geoda · Pendientes/Notas/Rutina, tema, layout, …). El registro
 * de vaults NO se toca: es lo único que sigue viviendo en la Web Storage nativa.
 *
 * Idempotente SIN flag: una vez copiadas, no quedan claves legacy. El marker
 * viejo se elimina acá para no dejar basura de la transición en el perfil.
 */
export async function migrateLegacyStorage(): Promise<void> {
  if (!bridge) return
  const native = getNativeStorage()
  if (!native) return

  const keys: string[] = []
  for (let i = 0; i < native.length; i += 1) {
    const key = native.key(i)
    if (key) keys.push(key)
  }
  let moved = 0
  for (const key of keys) {
    if (key === 'leand:vault-storage-migrated') {
      native.removeItem(key)
      continue
    }
    if (key.startsWith('leand:vault')) continue
    const value = native.getItem(key)
    if (value !== null) {
      webStorage.setItem(key, value)
      moved += 1
    }
    native.removeItem(key)
  }
  if (moved > 0) await flushVaultStorage()
}

/** Espera a que todas las escrituras pendientes lleguen al disco. */
export async function flushVaultStorage(): Promise<void> {
  await Promise.all([...pending])
}

/** Avisa cuando el vault (y por lo tanto el estado) cambia. */
export function subscribeToVaultStorage(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Parchea `window.localStorage` para que los bundles SEF que escriben directo
 * (Geoda · Pendientes, Notas, Rutina, …) caigan en el vault sin tocar su
 * código. El registro de vaults sigue usando `getNativeStorage()`.
 *
 * Se llama UNA vez, antes de cargar cualquier extensión. Si el entorno no permite
 * redefinir la propiedad, se deja la nativa (fail-soft).
 */
export function installVaultWebStorage(): boolean {
  if (!bridge || typeof window === 'undefined') return false
  if (installed || window.localStorage === webStorage) return true
  captureNativeStorage()
  try {
    Object.defineProperty(window, 'localStorage', {
      value: webStorage,
      configurable: true,
      enumerable: true,
      writable: false
    })
    installed = window.localStorage === webStorage
    return installed
  } catch {
    return false
  }
}
