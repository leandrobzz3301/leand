// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Modo compacto (experimental): quita la separación entre paneles y deja una
 * sola línea de 1px como VS Code, en TODO el chrome a la vez (paneles,
 * titlebar, statusbar y activity bars). El layout por defecto NO se toca.
 *
 * Igual que el resto de preferencias del cascarón, el estado se lee y se
 * escribe bajo demanda con `lsGet`/`lsSet`: el backing es el vault activo, no
 * un localStorage propio. El estado se publica en <html> con
 * `data-compact-chrome` / `data-extra-borders` para que el CSS global aplique
 * los overrides sin tocar los class names de CSS modules.
 */

import { lsGet, lsRemove, lsSet } from '@services/storage'

const KEY = 'compact-chrome'
const EXTRA_KEY = 'compact-extra-borders'
const ATTR = 'data-compact-chrome'
const EXTRA_ATTR = 'data-extra-borders'

type Listener = () => void
const listeners = new Set<Listener>()

function emit(): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // Suscriptor roto no tumba a los demás.
    }
  }
}

export function isCompactChromeEnabled(): boolean {
  return lsGet<unknown>(KEY) === true
}

export function setCompactChromeEnabled(next: boolean): void {
  if (isCompactChromeEnabled() === next) return
  lsSet(KEY, next)
  applyAttribute()
  emit()
}

export function isExtraBordersEnabled(): boolean {
  return lsGet<unknown>(EXTRA_KEY) === true
}

export function setExtraBordersEnabled(next: boolean): void {
  if (isExtraBordersEnabled() === next) return
  lsSet(EXTRA_KEY, next)
  applyAttribute()
  emit()
}

function applyAttribute(): void {
  if (typeof document === 'undefined') return
  const html = document.documentElement
  // El CSS exige AMBOS atributos: los bordes extra sólo tienen efecto en modo
  // compacto, pero se guardan aparte para no perder la preferencia.
  if (isCompactChromeEnabled()) html.setAttribute(ATTR, '')
  else html.removeAttribute(ATTR)
  if (isExtraBordersEnabled()) html.setAttribute(EXTRA_ATTR, '')
  else html.removeAttribute(EXTRA_ATTR)
}

export function subscribeToCompactChrome(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Se llama después de hidratar el vault, antes del primer paint. */
export function installCompactChrome(): () => void {
  applyAttribute()
  return () => {
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute(ATTR)
      document.documentElement.removeAttribute(EXTRA_ATTR)
    }
  }
}

/** Solo tests. */
export function _resetCompactChromeForTests(): void {
  lsRemove(KEY)
  lsRemove(EXTRA_KEY)
  listeners.clear()
  if (typeof document !== 'undefined') {
    document.documentElement.removeAttribute(ATTR)
    document.documentElement.removeAttribute(EXTRA_ATTR)
  }
}
