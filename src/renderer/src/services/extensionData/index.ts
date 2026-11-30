// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Datos de extensiones dentro del vault.
 *
 * El dueño de cada grupo es el `dataNamespace` declarado en el manifest; el
 * shell no conoce el significado de las claves, solo su prefijo. Al desinstalar
 * se guarda una tarjeta de datos huérfanos: desinstalar NO borra información.
 */

import { webStorage } from '@services/vault/storage'
import type { RegisteredExtension } from '@services/extensions/manifest'

const ORPHANS_KEY = 'leand:extensions:orphan-data'

export interface OrphanData {
  id: string
  name: string
  version: string
  namespace: string
  author?: string
  removedAt: number
}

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

export function subscribeToExtensionData(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function namespaceOf(meta: Pick<RegisteredExtension, 'id' | 'dataNamespace'>): string {
  return meta.dataNamespace || meta.id
}

/**
 * Resuelve el namespace real leyendo las claves del vault. Respeta el declarado
 * en el manifest y, si no existe o no tiene datos, infiere un prefijo emparentado
 * con el id (`geoda` → `geoda-pendientes`). El shell no conoce nombres concretos.
 */
export function inferNamespace(extensionId: string, declared?: string): string {
  const related = (prefix: string): boolean =>
    prefix === extensionId ||
    prefix.startsWith(`${extensionId}-`) ||
    extensionId.startsWith(`${prefix}-`)

  const counts = new Map<string, number>()
  for (let index = 0; index < webStorage.length; index += 1) {
    const key = webStorage.key(index)
    if (!key) continue
    const cut = key.indexOf(':')
    if (cut <= 0) continue
    const prefix = key.slice(0, cut)
    if (prefix === declared) return declared
    if (related(prefix)) counts.set(prefix, (counts.get(prefix) ?? 0) + 1)
  }

  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  return best ?? declared ?? extensionId
}

export function listOrphans(): OrphanData[] {
  try {
    const raw = webStorage.getItem(ORPHANS_KEY)
    if (raw === null) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is OrphanData =>
        !!entry &&
        typeof entry === 'object' &&
        typeof entry.id === 'string' &&
        typeof entry.name === 'string' &&
        typeof entry.namespace === 'string'
    )
  } catch {
    return []
  }
}

function saveOrphans(orphans: OrphanData[]): void {
  webStorage.setItem(ORPHANS_KEY, JSON.stringify(orphans))
  emit()
}

/** Deja la tarjeta de datos después de desinstalar. Idempotente. */
export function recordOrphan(meta: RegisteredExtension): void {
  const orphans = listOrphans().filter((entry) => entry.id !== meta.id)
  orphans.push({
    id: meta.id,
    name: meta.name,
    version: meta.version,
    namespace: namespaceOf(meta),
    author: meta.author,
    removedAt: Date.now()
  })
  saveOrphans(orphans)
}

export function forgetOrphan(id: string): void {
  saveOrphans(listOrphans().filter((entry) => entry.id !== id))
}

/** Claves del vault que pertenecen a un namespace (valor recortado). */
export function listData(namespace: string): Array<{ key: string; value: string }> {
  const out: Array<{ key: string; value: string }> = []
  const prefix = `${namespace}:`
  for (let index = 0; index < webStorage.length; index += 1) {
    const key = webStorage.key(index)
    if (!key || !key.startsWith(prefix) || key === ORPHANS_KEY) continue
    const value = webStorage.getItem(key) ?? ''
    out.push({ key, value: value.length > 160 ? `${value.slice(0, 160)}…` : value })
  }
  return out.sort((a, b) => a.key.localeCompare(b.key))
}

export function dataSize(namespace: string): number {
  const prefix = `${namespace}:`
  let bytes = 0
  for (let index = 0; index < webStorage.length; index += 1) {
    const key = webStorage.key(index)
    if (!key || !key.startsWith(prefix)) continue
    bytes += key.length + (webStorage.getItem(key)?.length ?? 0)
  }
  return bytes
}

/** Borra TODAS las claves del namespace. Devuelve cuántas se fueron. */
export function deleteData(namespace: string): number {
  const prefix = `${namespace}:`
  const doomed: string[] = []
  for (let index = 0; index < webStorage.length; index += 1) {
    const key = webStorage.key(index)
    if (key && key.startsWith(prefix)) doomed.push(key)
  }
  for (const key of doomed) webStorage.removeItem(key)
  if (doomed.length > 0) emit()
  return doomed.length
}

/** Borra datos y la tarjeta huérfana: la operación destructiva completa. */
export function deleteOrphan(id: string): number {
  const orphan = listOrphans().find((entry) => entry.id === id)
  const removed = orphan ? deleteData(orphan.namespace) : 0
  forgetOrphan(id)
  return removed
}
