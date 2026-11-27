// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * `vault:save` es read-modify-write sobre un único JSON. Varios bundles SEF
 * escriben a la vez (Geoda guarda canales + pendientes en el mismo tick), así
 * que las escrituras deben serializarse para no perder claves ni colisionar
 * en el archivo temporal.
 */

import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let vaultRoot = ''
const handlers = new Map<string, (...args: unknown[]) => Promise<unknown>>()

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => Promise<unknown>) => {
      handlers.set(channel, handler)
    }
  }
}))

vi.mock('../src/main/extensions/permissions', () => ({
  getPermissionWorkspaceRoots: () => [vaultRoot]
}))

beforeEach(async () => {
  handlers.clear()
  vaultRoot = await mkdtemp(join(tmpdir(), 'leand-vault-ipc-'))
  const { registerVaultIpc } = await import('../src/main/ipc/vault')
  registerVaultIpc()
})

afterEach(async () => {
  await rm(vaultRoot, { recursive: true, force: true })
})

describe('IPC del vault', () => {
  it('serializa escrituras concurrentes sin perder claves ni dejar temporales', async () => {
    const save = handlers.get('vault:save')
    const load = handlers.get('vault:load')
    expect(save).toBeTypeOf('function')
    expect(load).toBeTypeOf('function')

    await Promise.all(
      Array.from({ length: 40 }, (_, i) => save!({} as never, `clave-${i}`, `valor-${i}`))
    )

    const state = (await load!({})) as Record<string, string>
    for (let i = 0; i < 40; i += 1) expect(state[`clave-${i}`]).toBe(`valor-${i}`)

    const dir = join(vaultRoot, '.leand')
    expect(await readdir(dir)).toEqual(['state.json'])
    expect(JSON.parse(await readFile(join(dir, 'state.json'), 'utf8'))).toEqual(state)
  })

  it('borra una clave sin afectar a las demás', async () => {
    const save = handlers.get('vault:save')
    const load = handlers.get('vault:load')
    await save!({} as never, 'a', '1')
    await save!({} as never, 'b', '2')
    await save!({} as never, 'a', null)
    expect(await load!({})).toEqual({ b: '2' })
  })
})
