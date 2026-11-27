// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * La Web Storage NATIVA de Chromium: la ÚNICA superficie que todavía escribe
 * en localStorage (el registro de vaults de `vault/history.ts`).
 *
 * Se resuelve LAZY para no romper los tests que stubbean `window` en runtime,
 * y se captura explícitamente justo antes de parchear `window.localStorage`
 * con el storage del vault (así el parche no se traga su propia fuente).
 */

let captured: Storage | null = null

/** Web Storage nativa (o la capturada si ya instalamos el parche). */
export function getNativeStorage(): Storage | null {
  if (captured) return captured
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage ?? null
  } catch {
    return null
  }
}

/** Captura la native antes de reemplazarla. Idempotente. */
export function captureNativeStorage(): Storage | null {
  captured = getNativeStorage()
  return captured
}
