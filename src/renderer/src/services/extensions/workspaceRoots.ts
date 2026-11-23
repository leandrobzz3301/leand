// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Roots del workspace para el Extension Host — getter inyectable del shell.
 *
 * El cascarón no tiene explorador, así que el shell (o quien abra un workspace)
 * publica las raíces aquí con `setExtensionWorkspaceRoots()`. Las vistas de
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
export function getExtensionWorkspaceRoots(): string[] {
  return [...roots]
}

/**
 * Publica las raíces desde el shell. Avisa a las vistas montadas y mantiene
 * el jail del main (`shell:set-roots`) alineado con el getter del renderer.
 */
export function setExtensionWorkspaceRoots(next: readonly string[]): void {
  roots = next.filter((root) => typeof root === 'string' && root.length > 0)
  emit()
  void api?.shell?.setRoots?.(roots)
}

export function subscribeToExtensionWorkspaceRoots(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * El shell puede publicar el cambio con un evento DOM en vez de importar este
 * módulo. Se aceptan `detail.roots` y `detail.workspaceRoot` (un solo root).
 */
if (typeof window !== 'undefined') {
  window.addEventListener('workspace-changed', (event: Event) => {
    const detail = (event as CustomEvent<{ roots?: unknown; workspaceRoot?: unknown }>).detail
    const fromRoots = Array.isArray(detail?.roots)
      ? detail.roots.filter((root): root is string => typeof root === 'string')
      : null
    const fromSingle = typeof detail?.workspaceRoot === 'string' ? [detail.workspaceRoot] : null
    if (fromRoots ?? fromSingle) setExtensionWorkspaceRoots(fromRoots ?? fromSingle ?? [])
  })
}
