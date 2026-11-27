// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Estado persistido del vault (proceso main).
 *
 * El renderer NO elige la ruta: el vault activo es la primera root publicada
 * por `shell:set-roots` (la misma que usa el jail de extensiones). Sin root no
 * hay escritura: fail-closed, igual que el resto del filesystem de extensiones.
 *
 * Layout dentro del vault:
 *
 *   <vault>/.leand/state.json   → estado del shell (clave → string)
 *   <vault>/.leand/extensions/  → storage de las extensiones (ExtensionStorage)
 *
 * Todo se escribe de forma atómica para que un crash no deje un JSON a medias.
 */

import { ipcMain } from 'electron'
import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import { getPermissionWorkspaceRoots } from '../extensions/permissions'
import { VAULT_IPC, VAULT_STATE_FILE } from '@shared/vault'

/** Tope defensivo: un valor de estado nunca debería acercarse a esto. */
const MAX_VALUE_LENGTH = 1_000_000
const MAX_KEY_LENGTH = 256

/**
 * Clave válida. Las barras se permiten: las extensiones SEF guardan sus
 * documentos con claves jerárquicas (`geoda-pendientes:doc:tasks/canales.json`).
 * La clave es una entrada del mapa en `state.json`, no una ruta de archivo.
 */
function isSafeKey(key: unknown): key is string {
  return (
    typeof key === 'string' &&
    key.length > 0 &&
    key.length <= MAX_KEY_LENGTH &&
    !/[\u0000-\u001f]/.test(key)
  )
}

function stateFile(): string | null {
  const vaultRoot = getPermissionWorkspaceRoots()[0]
  return vaultRoot ? path.join(vaultRoot, VAULT_STATE_FILE) : null
}

async function readState(file: string): Promise<Record<string, string>> {
  try {
    const parsed: unknown = JSON.parse(await fs.readFile(file, 'utf-8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const out: Record<string, string> = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (isSafeKey(key) && typeof value === 'string') out[key] = value
    }
    return out
  } catch {
    return {}
  }
}

/**
 * Serializa TODAS las escrituras: `save` es read-modify-write, así que dos
 * handlers concurrentes pueden perder una clave o pisar el mismo temporal.
 * La cola hace que cada lectura vea el estado completo de la escritura previa.
 */
let writes: Promise<void> = Promise.resolve()
let sequence = 0

function serialize(run: () => Promise<void>): Promise<void> {
  const next = writes.then(run).catch((error: unknown) => {
    // Un vault ilegible no debe tumbar al renderer ni bloquear la cola.
    console.warn('[vault] no se pudo persistir el estado', error)
  })
  writes = next
  return next
}

/** Escritura atómica: tmp + rename (mismo patrón que ExtensionStorage). */
async function writeState(file: string, value: Record<string, string>): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true })
  // Nombre único por operación: dos writes concurrentes nunca comparten tmp.
  const tmp = `${file}.tmp-${process.pid}-${(sequence += 1)}`
  await fs.writeFile(tmp, JSON.stringify(value), 'utf-8')
  await fs.rename(tmp, file)
}

/** Limpia temporales huérfanos de una sesión anterior (una sola vez). */
let cleanedTemps = false
async function cleanStaleTemps(dir: string): Promise<void> {
  if (cleanedTemps) return
  cleanedTemps = true
  try {
    for (const entry of await fs.readdir(dir)) {
      if (entry.startsWith('state.json.tmp-')) {
        await fs.rm(path.join(dir, entry), { force: true })
      }
    }
  } catch {
    // Directorio aún no creado: no hay nada que limpiar.
  }
}

export function registerVaultIpc(): void {
  ipcMain.handle(VAULT_IPC.load, async (): Promise<Record<string, string>> => {
    const file = stateFile()
    if (!file) return {}
    await cleanStaleTemps(path.dirname(file))
    return readState(file)
  })

  ipcMain.handle(VAULT_IPC.save, async (_event, key: unknown, value: unknown): Promise<void> => {
    const file = stateFile()
    if (!file || !isSafeKey(key)) return
    if (value !== null && (typeof value !== 'string' || value.length > MAX_VALUE_LENGTH)) return
    await serialize(async () => {
      const current = await readState(file)
      if (value === null) delete current[key]
      else current[key] = value
      await writeState(file, current)
    })
  })

  ipcMain.handle(VAULT_IPC.clear, async (): Promise<void> => {
    const file = stateFile()
    if (!file) return
    await serialize(async () => writeState(file, {}))
  })
}
