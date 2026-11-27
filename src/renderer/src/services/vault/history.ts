// Copyright 2026 Scrakk Studio
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Historial de vaults (proyectos) — servicio singleton.
 *
 * La app y el widget de la titlebar usan ESTA MISMA API:
 * - `recordVault(path)` registra (dedupe, nuevas primero, tope 20).
 * - `listVaults()` / `getActiveVault()` / `prevVault()` / `nextVault()`.
 * - `subscribeToVaults()` para re-render.
 *
 * Persistencia en localStorage: el historial en `leand:vaults-history` y el
 * vault ACTIVO en `leand:vault-root`. El nombre del proyecto deriva de la
 * carpeta real vía `baseNameOf()` — nada hardcodeado.
 *
 * Auto-registro: en renderer escucha 'vault-changed' (el evento que ya
 * emite `setVaultRoot`), así abrir carpeta desde cualquier lado
 * (menú, comandos, widget de la titlebar) entra al historial sin tocar ese código.
 */

import { getNativeStorage } from './nativeStorage'

const HISTORY_KEY = 'leand:vaults-history'
/** Vault activo: sobrevive al reinicio para que el gate sepa qué mostrar. */
const ROOT_KEY = 'leand:vault-root'
/** Tope del historial (memoria acotada: los viejos se descartan). */
const MAX_HISTORY = 20

export type VaultListener = () => void

/** Nombre de carpeta real (último segmento, sin slashes finales). */
export function baseNameOf(path: string): string {
  const clean = path.trim().replace(/[/\\]+$/, '')
  if (!clean) return path
  return clean.slice(Math.max(clean.lastIndexOf('/'), clean.lastIndexOf('\\')) + 1) || clean
}

function normalize(path: string): string {
  return path.trim().replace(/[/\\]+$/, '')
}

function readStorage(key: string): string | null {
  try {
    return getNativeStorage()?.getItem(key) ?? null
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    getNativeStorage()?.setItem(key, value)
  } catch {
    // Sin almacenamiento: el historial queda en memoria.
  }
}

let cached: string[] | null = null
/** Fallback en memoria (tests/node sin localStorage, o sin storage). */
let memoryFallback: string[] = []
/** Último path registrado (activo en entornos sin localStorage). */
let lastRecorded: string | null = null
const listeners = new Set<VaultListener>()

function load(): string[] {
  if (cached) return cached
  const raw = readStorage(HISTORY_KEY)
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        cached = (parsed as unknown[]).filter((p): p is string => typeof p === 'string' && p.length > 0)
        return cached
      }
    } catch {
      // JSON corrupto: se arranca vacío.
    }
  }
  cached = [...memoryFallback]
  return cached
}

function persist(): void {
  const list = cached ?? []
  memoryFallback = [...list]
  writeStorage(HISTORY_KEY, JSON.stringify(list))
}

function emit(): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // Suscriptor roto no tumba a los demás.
    }
  }
}

/** Historial (nuevos primero). Solo lectura: devuelve copia. */
export function listVaults(): string[] {
  return [...load()]
}

/** Vault activo. Null si no hay. */
export function getActiveVault(): string | null {
  return readStorage(ROOT_KEY) ?? lastRecorded
}

export function subscribeToVaults(listener: VaultListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Registra un vault: dedupe + al frente + tope. Emite solo si cambió.
 */
export function recordVault(path: string): void {
  const clean = normalize(path)
  if (!clean) return
  lastRecorded = clean
  writeStorage(ROOT_KEY, clean)
  const list = load()
  const without = list.filter((p) => p !== clean)
  const next = [clean, ...without].slice(0, MAX_HISTORY)
  const changed = next.length !== list.length || next.some((p, i) => p !== list[i])
  cached = next
  persist()
  if (changed) emit()
}

/**
 * Quita un vault del historial. Si era el activo, limpia la raíz para que el
 * gate muestre el estado vacío. Devuelve si era el vault activo.
 */
export function removeVault(path: string): boolean {
  const clean = normalize(path)
  if (!clean) return false
  const wasActive = getActiveVault() === clean
  cached = load().filter((item) => item !== clean)
  persist()
  if (wasActive) {
    lastRecorded = null
    try {
      getNativeStorage()?.removeItem(ROOT_KEY)
    } catch {
      // Sin almacenamiento: ya quedó fuera del historial en memoria.
    }
  }
  emit()
  return wasActive
}

/** Anterior en el historial respecto a `current`. Null si no hay. */
export function prevVault(current: string | null): string | null {
  if (!current) return null
  const list = load()
  const index = list.indexOf(current)
  if (index === -1) return list[0] ?? null
  return list[index - 1] ?? null
}

/** Siguiente en el historial respecto a `current`. Null si no hay. */
export function nextVault(current: string | null): string | null {
  if (!current) return null
  const list = load()
  const index = list.indexOf(current)
  if (index === -1) return null
  return list[index + 1] ?? null
}

/** Solo tests: resetea memoria + storage. */
export function _resetVaultsForTests(): void {
  cached = []
  memoryFallback = []
  lastRecorded = null
  listeners.clear()
  writeStorage(HISTORY_KEY, JSON.stringify([]))
  try {
    getNativeStorage()?.removeItem(ROOT_KEY)
  } catch {
    // Sin almacenamiento: nada que limpiar.
  }
}

// Auto-registro ante cambios de raíz (menú, comandos, explorador…).
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('vault-changed', (event: Event) => {
    const path = (event as CustomEvent<{ path?: string }>).detail?.path
    if (typeof path === 'string' && path.length > 0) recordVault(path)
  })
}
