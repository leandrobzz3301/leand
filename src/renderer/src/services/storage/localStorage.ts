// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Motor de bajo nivel del estado persistido del cascarón.
 *
 * Sigue siendo la misma API Web Storage de siempre, pero el backing ya no es
 * `window.localStorage`: es el archivo `state.json` del vault activo (ver
 * `services/vault/storage.ts`). El prefijo `leand:` se mantiene para no romper
 * las claves existentes ni los tests.
 *
 * No contiene lógica de negocio: solo get / set / remove / clear.
 */

import { webStorage } from '@services/vault/storage'

const PREFIX = 'leand:'

function prefixedKey(k: string): string {
  return PREFIX + k
}

export function lsGet<T>(k: string): T | null {
  try {
    const raw = webStorage.getItem(prefixedKey(k))
    if (raw === null) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function lsSet<T>(k: string, value: T): void {
  try {
    webStorage.setItem(prefixedKey(k), JSON.stringify(value))
  } catch {
    // Sin vault o sin cuota: se ignora silenciosamente.
  }
}

export function lsRemove(k: string): void {
  try {
    webStorage.removeItem(prefixedKey(k))
  } catch {
    /* noop */
  }
}

export function lsClear(): void {
  try {
    const toRemove: string[] = []
    for (let i = 0; i < webStorage.length; i++) {
      const raw = webStorage.key(i)
      if (raw && raw.startsWith(PREFIX)) toRemove.push(raw)
    }
    toRemove.forEach((k) => webStorage.removeItem(k))
  } catch {
    /* noop */
  }
}
