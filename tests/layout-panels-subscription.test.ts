// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * El layout debe re-renderizar cuando cambia el REGISTRO DE PANELES.
 *
 * Las extensiones se registran DESPUÉS del primer render (boot diferido a
 * idle + IPC), mientras que el layout hidrata sus tabs persistidas al
 * importar el módulo: una tab restaurada puede montar su `PanelHost` antes
 * de que su panel exista. Sin la suscripción, `getPanel` devolvía null y el
 * contenido quedaba en blanco hasta que alguna mutación de `tabsStore`
 * forzara un re-render (p. ej. ocultar y volver a mostrar el panel).
 *
 * El punto único de suscripción es `PanelLayout` (ancestro de todo el
 * árbol que lee `getPanel`: contenido, títulos e íconos).
 */

import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'

vi.stubGlobal('window', {
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => {}
})

const src = (rel: string): string => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

const entry = (id: string) => ({ id, title: id, component: () => null })

describe('layout reactivo al registro de paneles', () => {
  it('subscribeToPanels notifica altas y bajas de paneles', async () => {
    const { subscribeToPanels } = await import(
      '../src/renderer/src/features/layout/registry'
    )
    const { ExtensionRegistry } = await import('../src/renderer/src/services/extensions')

    const listener = vi.fn()
    const off = subscribeToPanels(listener)

    ExtensionRegistry.registerPanel(entry('test:panel-sub'), 'test-ext')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(ExtensionRegistry.getPanel('test:panel-sub')).not.toBeNull()

    ExtensionRegistry.unregisterPanel('test:panel-sub')
    expect(listener).toHaveBeenCalledTimes(2)
    expect(ExtensionRegistry.getPanel('test:panel-sub')).toBeNull()

    // Al desuscribirse deja de enterarse.
    off()
    ExtensionRegistry.registerPanel(entry('test:panel-sub'), 'test-ext')
    expect(listener).toHaveBeenCalledTimes(2)
    ExtensionRegistry.unregisterPanel('test:panel-sub')
  })

  it('PanelLayout se suscribe al registro (punto único del árbol)', () => {
    const source = src(
      'src/renderer/src/features/layout/components/PanelLayout/PanelLayout.tsx'
    )
    expect(source).toContain('subscribeToPanels(')
    // La suscripción vive en el mismo effect que tabs/splitTree.
    expect(source).toMatch(/unsubPanels\(\)[\s\S]*}\n  \}, \[\]\)/)
  })

  it('el wrapper del feature expone la suscripción del registry', () => {
    const source = src('src/renderer/src/features/layout/registry.tsx')
    expect(source).toContain('export function subscribeToPanels')
    expect(source).toContain('ExtensionRegistry.subscribe(listener)')
  })
})
