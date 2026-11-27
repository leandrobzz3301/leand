// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Roots del vault para el Extension Host — getter inyectable del shell.
 *
 * El cascarón no tiene explorador, así que el shell (o quien abra un vault)
 * publica las raíces aquí con `setVaultRoots()`. Las vistas de
 * extensión leen de este módulo (el cascarón no tiene explorador propio).
 * Sin inyección no hay roots: el host recibe `[]`, no un path inventado.
 */

import { api } from '@services/api'

type Listener = () => void

let roots: string[] = []
const listeners = new Set<Listener>()

function emit(): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch {
      // Un suscriptor roto no tumba a los demás.
    }
  }
}

/** Copia de las raíces actuales (vacía si el shell no las publicó). */
export function getVaultRoots(): string[] {
  return [...roots]
}

/**
 * Publica las raíces desde el shell. Avisa a las vistas montadas y mantiene
 * el jail del main (`shell:set-roots`) alineado con el getter del renderer.
 */
export function setVaultRoots(next: readonly string[]): Promise<void> {
  roots = next.filter((root) => typeof root === 'string' && root.length > 0)
  emit()
  return api?.shell?.setRoots?.(roots) ?? Promise.resolve()
}

export function subscribeToVaultRoots(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * El shell puede publicar el cambio con un evento DOM en vez de importar este
 * módulo. Se aceptan `detail.roots` y `detail.vaultRoot` (un solo root).
 */
if (typeof window !== 'undefined') {
  window.addEventListener('vault-changed', (event: Event) => {
    const detail = (event as CustomEvent<{ roots?: unknown; vaultRoot?: unknown }>).detail
    const fromRoots = Array.isArray(detail?.roots)
      ? detail.roots.filter((root): root is string => typeof root === 'string')
      : null
    const fromSingle = typeof detail?.vaultRoot === 'string' ? [detail.vaultRoot] : null
    if (fromRoots ?? fromSingle) setVaultRoots(fromRoots ?? fromSingle ?? [])
  })
}
