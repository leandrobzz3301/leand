// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).
import { webStorage } from '@services/vault/storage'

/**
 * ProductIcons — persistencia del tema activo (webStorage).
 * Espejo de services/fileIcons/store.ts.
 */

const STORAGE_KEY = 'leand:active-product-icon-theme'

export interface StoredActiveProductIconTheme {
  id: string
}

export function loadStoredActiveProductTheme(): StoredActiveProductIconTheme | null {
  try {
    const raw = webStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredActiveProductIconTheme>
    if (typeof parsed.id !== 'string') return null
    return { id: parsed.id }
  } catch {
    return null
  }
}

export function saveStoredActiveProductTheme(active: StoredActiveProductIconTheme): void {
  try {
    webStorage.setItem(STORAGE_KEY, JSON.stringify(active))
  } catch {
    // Sin almacenamiento: el tema activo queda solo en memoria.
  }
}

export function clearStoredActiveProductTheme(): void {
  try {
    webStorage.removeItem(STORAGE_KEY)
  } catch {
    // no-op
  }
}
