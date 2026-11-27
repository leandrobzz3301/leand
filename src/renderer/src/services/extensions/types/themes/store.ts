// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { webStorage } from '@services/vault/storage'
/**
 * Tipo 'themes' — estado persistido.
 * Qué tema está activo y de qué extensión es (para restaurar al desinstalar).
 */

const STORAGE_KEY = 'leand-studio:active-theme'

export interface StoredActiveTheme {
  id: string
  extensionId: string
}

export function loadStoredActive(): StoredActiveTheme | null {
  try {
    const raw = webStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredActiveTheme>
    if (typeof parsed.id !== 'string' || typeof parsed.extensionId !== 'string') return null
    return { id: parsed.id, extensionId: parsed.extensionId }
  } catch {
    return null
  }
}

export function saveStoredActive(active: StoredActiveTheme): void {
  try {
    webStorage.setItem(STORAGE_KEY, JSON.stringify(active))
  } catch {
    // Sin almacenamiento: el tema activo queda solo en memoria.
  }
}

export function clearStoredActive(): void {
  try {
    webStorage.removeItem(STORAGE_KEY)
  } catch {
    // no-op
  }
}
