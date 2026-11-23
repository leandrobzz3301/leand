// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Puente de RUNTIME para bundles `.sef` (lo que el paquete registra en el IDE).
 *
 * Un bundle corre en el renderer pero no puede importar módulos del IDE (salvo
 * los que el loader le presta): lo que necesita del IDE lo registra acá. Dos:
 *
 *  - **Comandos de paleta** (`window.leand.commands.register`): quedan en la
 *    barra de comandos del IDE.
 *  - **UI del shell** (`window.leand.modals`, `window.leand.dialogs`): los
 *    paneles no reciben `ctx.api`, así que el boot publica aquí las mismas
 *    primitivas que `ctx.api` usa. Un solo ModalHost y un solo tema.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * OWNERSHIP
 *
 * El loader importa los bundles de a uno y marca cuál es el dueño mientras
 * corre su top-level (`withExtensionOwner`). Todo lo que se registre en ese
 * momento queda a nombre de esa extensión: se puede atribuir (no se pisan ids
 * entre paquetes) y se desregistra al desinstalarla/desactivarla
 * (`disposeRuntimeHandlers`), que es lo que evita comandos fantasma.
 *
 * Un registro hecho DESPUÉS del import (dentro de un `setTimeout`, por ejemplo)
 * queda sin dueño y se descarta con un warning: el contrato es registrar en el
 * top-level del bundle.
 */

import { commandRegistry } from '@services/commands'
import {
  createExtensionModalsApi,
  createExtensionDialogsApi,
  type ExtensionModalsApi,
  type ExtensionDialogsApi
} from '@services/modals'

/** Función que un bundle registra (comando de paleta). */
export type RuntimeFn = (...args: unknown[]) => unknown | Promise<unknown>

/** Registro de un comando de paleta desde un bundle. */
export interface RuntimeCommandInput {
  /** Id sin namespace: el IDE lo prefija con el id de la extensión. */
  id: string
  title: string
  category?: string
  run: RuntimeFn
}

/** La superficie que el IDE le presta a los bundles, en `window.leand`. */
export interface LeandRuntimeApi {
  commands: {
    /** Registra un comando de la paleta. Devuelve su baja. */
    register: (input: RuntimeCommandInput) => () => void
  }
  /**
   * Opcionales en el tipo porque el bootstrap de `main.tsx` (fuera de este
   * módulo) crea el global sin ellos; `installRuntimeUiApi()` los agrega al
   * arrancar el boot de extensiones.
   */
  modals?: ExtensionModalsApi
  dialogs?: ExtensionDialogsApi
}

/**
 * Completa `window.leand` con la UI del shell para paneles de extensión.
 * Idempotente: no pisa nada que el bootstrap del shell ya haya instalado.
 */
export function installRuntimeUiApi(): void {
  if (typeof window === 'undefined') return
  // Cast suelto a propósito: la declaración global de `main.tsx` exige `radius`
  // y aquí sólo completamos las primitivas de UI que faltan.
  const scope = globalThis as unknown as { leand?: Partial<LeandRuntimeApi> }
  const target = (scope.leand ??= {})
  target.modals ??= createExtensionModalsApi()
  target.dialogs ??= createExtensionDialogsApi()
}

/** Dueño actual (el bundle que se está importando). */
let owner: string | null = null

const disposers = new Map<string, Array<() => void>>()

/**
 * Corre `fn` con `extensionId` como dueño de lo que registre.
 *
 * El loader lo usa alrededor del `import()` del bundle (ver `installed.ts`).
 */
export async function withExtensionOwner<T>(extensionId: string, fn: () => Promise<T>): Promise<T> {
  const previous = owner
  owner = extensionId
  try {
    return await fn()
  } finally {
    owner = previous
  }
}

/** Dueño actual, o `null` si el registro viene de fuera del import. */
function requireOwner(what: string): string | null {
  if (owner) return owner
  console.warn(
    `[extensions] ${what} sin extensión dueña: registrá en el top-level del bundle`
  )
  return null
}

/** Anota una baja para que `disposeRuntimeHandlers` la corra al desinstalar. */
function track(extensionId: string, off: () => void): void {
  const list = disposers.get(extensionId) ?? []
  list.push(off)
  disposers.set(extensionId, list)
}

/** Registra un comando de paleta en nombre de la extensión dueña. */
export function registerPaletteCommand(input: RuntimeCommandInput): () => void {
  const extensionId = requireOwner('commands.register')
  if (!extensionId) return () => undefined
  const off = commandRegistry.register({
    id: `${extensionId}:${input.id}`,
    title: input.title,
    category: input.category,
    // La paleta corre `run()` sin args; el comando puede ignorarlos.
    run: () => {
      void input.run()
    }
  })
  track(extensionId, off)
  return off
}

/** Desregistra TODO lo que la extensión registró en runtime. */
export function disposeRuntimeHandlers(extensionId: string): void {
  const list = disposers.get(extensionId)
  disposers.delete(extensionId)
  if (!list) return
  for (const off of list) {
    try {
      off()
    } catch (error) {
      console.warn(`[extensions] error dando de baja un handler de "${extensionId}":`, error)
    }
  }
}
