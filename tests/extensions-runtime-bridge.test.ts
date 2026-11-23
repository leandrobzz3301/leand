// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Tests del puente de runtime de los bundles `.sef`:
 * `services/extensions/runtime/bridge.ts`.
 *
 * Una extensión declarativa aporta comandos a la paleta. El cascarón no tiene
 * registry de tools: quien quiera un agente lo escribe dentro de su extensión.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { commandRegistry } from '../src/renderer/src/services/commands/registry'
import {
  withExtensionOwner,
  registerPaletteCommand,
  disposeRuntimeHandlers
} from '../src/renderer/src/services/extensions/runtime/bridge'

const OWNER = 'canvas'
const OTHER = 'otra-extension'

function clearRegistry(): void {
  for (const command of commandRegistry.list()) commandRegistry.unregister(command.id)
}

describe('puente de runtime de extensiones', () => {
  beforeEach(() => {
    clearRegistry()
    disposeRuntimeHandlers(OWNER)
    disposeRuntimeHandlers(OTHER)
  })

  it('registra un comando de paleta en nombre del dueño, con namespace', async () => {
    const ran: string[] = []
    await withExtensionOwner(OWNER, async () => {
      registerPaletteCommand({
        id: 'clear',
        title: 'Canvas: vaciar el lienzo',
        run: () => {
          ran.push('clear')
        }
      })
    })

    const registered = commandRegistry.get(`${OWNER}:clear`)
    expect(registered).not.toBeNull()
    expect(registered?.title).toBe('Canvas: vaciar el lienzo')

    await registered?.run()
    expect(ran).toEqual(['clear'])
  })

  it('dos extensiones pueden registrar el mismo id sin pisarse', async () => {
    await withExtensionOwner(OWNER, async () => {
      registerPaletteCommand({ id: 'open', title: 'Abrir (Canvas)', run: () => {} })
    })
    await withExtensionOwner(OTHER, async () => {
      registerPaletteCommand({ id: 'open', title: 'Abrir (Otra)', run: () => {} })
    })
    expect(commandRegistry.get(`${OWNER}:open`)?.title).toBe('Abrir (Canvas)')
    expect(commandRegistry.get(`${OTHER}:open`)?.title).toBe('Abrir (Otra)')
  })

  it('desregistrar deja limpia la paleta', async () => {
    await withExtensionOwner(OWNER, async () => {
      registerPaletteCommand({ id: 'abrir', title: 'Canvas: abrir', run: () => {} })
    })
    expect(commandRegistry.get(`${OWNER}:abrir`)).not.toBeNull()

    disposeRuntimeHandlers(OWNER)
    expect(commandRegistry.get(`${OWNER}:abrir`)).toBeNull()
  })

  it('sin dueño no registra nada (el contrato es el top-level del bundle)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      registerPaletteCommand({ id: 'tarde', title: 'Tarde', run: () => {} })
      expect(commandRegistry.get(`${OWNER}:tarde`)).toBeNull()
      expect(warn).toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })
})
