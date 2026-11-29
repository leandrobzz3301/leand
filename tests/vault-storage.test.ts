// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Todo el estado persistido vive en el vault; localStorage solo guarda el
 * registro de vaults. Los bundles SEF legacy escriben en `window.localStorage`
 * directamente, así que el shell lo reemplaza por el storage del vault.
 */

import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

const native = new Map<string, string>()
const saved = new Map<string, string | null>()
let loaded: Record<string, string> = {}
let cleared = 0

const vaultBridge = {
  vault: {
    load: async () => loaded,
    save: async (key: string, value: string | null) => void saved.set(key, value),
    clear: async () => {
      cleared += 1
      saved.clear()
    }
  }
}

const nativeStorage = {
  getItem: (k: string) => native.get(k) ?? null,
  setItem: (k: string, v: string) => void native.set(k, v),
  removeItem: (k: string) => void native.delete(k),
  clear: () => native.clear(),
  key: (i: number) => [...native.keys()][i] ?? null,
  get length() {
    return native.size
  }
}

beforeEach(() => {
  vi.resetModules()
  native.clear()
  saved.clear()
  loaded = {}
  cleared = 0
  vi.stubGlobal('window', {
    __takeApi: () => vaultBridge,
    localStorage: nativeStorage
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('storage del vault', () => {
  it('reemplaza window.localStorage y escribe en el vault', async () => {
    const storage = await import('../src/renderer/src/services/vault/storage')
    expect(storage.installVaultWebStorage()).toBe(true)
    expect(window.localStorage).toBe(storage.webStorage)

    window.localStorage.setItem('geoda-pendientes:doc:tasks/x.json', '{"done":true}')
    await storage.flushVaultStorage()

    expect(saved.get('geoda-pendientes:doc:tasks/x.json')).toBe('{"done":true}')
    expect(native.size).toBe(0)
  })

  it('mantiene la semántica de Storage (Object.keys, length, iterator)', async () => {
    const storage = await import('../src/renderer/src/services/vault/storage')
    storage.installVaultWebStorage()
    loaded = { a: '1', b: '2' }
    await storage.hydrateVaultStorage()

    expect(window.localStorage.length).toBe(2)
    expect(Object.keys(window.localStorage)).toEqual(['a', 'b'])
    expect(window.localStorage.getItem('a')).toBe('1')
    expect([...window.localStorage]).toEqual([
      ['a', '1'],
      ['b', '2']
    ])

    window.localStorage.removeItem('a')
    await storage.flushVaultStorage()
    expect(saved.get('a')).toBeNull()
    expect(Object.keys(window.localStorage)).toEqual(['b'])
  })

  it('migra el estado legacy sin flag ni residuos, sin tocar el registro de vaults', async () => {
    native.set('geoda-pendientes:doc:tasks/a.json', '[{"text":"ya existía"}]')
    native.set('leand:vault-root', '/home/yo/proyecto')
    native.set('leand:vault-storage-migrated', '1')

    const storage = await import('../src/renderer/src/services/vault/storage')
    storage.installVaultWebStorage()
    await storage.migrateLegacyStorage()

    expect(saved.get('geoda-pendientes:doc:tasks/a.json')).toBe('[{"text":"ya existía"}]')
    expect(native.get('geoda-pendientes:doc:tasks/a.json')).toBeUndefined()
    expect(native.get('leand:vault-root')).toBe('/home/yo/proyecto')
    // El marker viejo desaparece: no queda deuda de la transición.
    expect(native.get('leand:vault-storage-migrated')).toBeUndefined()

    // Segunda llamada: no re-migra (idempotente por ausencia de claves).
    saved.clear()
    await storage.migrateLegacyStorage()
    expect(saved.size).toBe(0)
  })

  it('el registro de vaults NO cae en el vault', async () => {
    const storage = await import('../src/renderer/src/services/vault/storage')
    storage.installVaultWebStorage()
    const history = await import('../src/renderer/src/services/vault/history')

    history.recordVault('/home/yo/proyecto')

    expect(native.get('leand:vault-root')).toBe('/home/yo/proyecto')
    expect(native.get('leand:vaults-history')).toBeTruthy()
    expect(saved.size).toBe(0)
  })

  it('el main guarda el estado en <vault>/.leand/state.json', () => {
    const shared = src('src/shared/vault.ts')
    expect(shared).toContain("VAULT_STATE_FILE = `${VAULT_DIR}/state.json`")
    expect(shared).toContain("VAULT_INSTALLED_DIR = `${VAULT_EXTENSIONS_DIR}/installed`")
    expect(shared).toContain("VAULT_EXT_DATA_DIR = `${VAULT_EXTENSIONS_DIR}/data`")

    const ipc = src('src/main/ipc/vault.ts')
    expect(ipc).toContain('getPermissionWorkspaceRoots()[0]')
    expect(ipc).toContain('path.join(vaultRoot, VAULT_STATE_FILE)')
    expect(ipc).toContain('await fs.rename(tmp, file)')

    const host = src('src/main/extensions/hostManager.ts')
    expect(host).toContain("'.leand/extensions/data'")
    expect(host).toContain('createSafeStorageCodec(safeStorage)')
  })

  it('el arranque hidrata el vault antes del primer paint', () => {
    const main = src('src/renderer/src/main.tsx')
    expect(main.indexOf('installVaultWebStorage()')).toBeLessThan(main.indexOf('applyStartupTheme()'))
    expect(main.indexOf('await hydrateVaultStorage()')).toBeLessThan(main.indexOf('applyStartupTheme()'))
    expect(main).toContain('await setVaultRoots(active ? [active] : [])')
  })
})
