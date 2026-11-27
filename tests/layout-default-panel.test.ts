// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * El layout se hidrata DESPUÉS del vault y el panel inicial sale del primer
 * botón de la activity bar izquierda (sin ids hardcodeados).
 */

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

describe('panel inicial del layout', () => {
  it('el boot del layout ocurre después de hidratar el vault', () => {
    const main = src('src/renderer/src/main.tsx')
    expect(main).toContain('await hydrateVaultStorage()')
    expect(main).toContain('installDefaultPanel()')
    expect(main).toContain('bootLayout()')
    expect(main.indexOf('await hydrateVaultStorage()')).toBeLessThan(main.indexOf('installDefaultPanel()'))
    expect(main.indexOf('installDefaultPanel()')).toBeLessThan(main.indexOf('bootLayout()'))

    const context = src('src/renderer/src/features/layout/state/LayoutContext.tsx')
    expect(context).toContain('export function bootLayout(): void')
    expect(context).not.toContain('__boreal_layout_booted__?: boolean\n  }\n  if')
  })

  it('el default es el primer botón izquierdo, no un id fijo', () => {
    const panel = src('src/renderer/src/features/layout/defaultPanel.ts')
    expect(panel).toContain("getOrderedButtons('left')")
    expect(panel).toContain('evaluateWhen(button.when, getExtensionContextKey)')
    expect(panel).toContain('openPanelTab(first.target, first.panelId)')
    expect(panel).toContain('extensionsReady')
    expect(panel).toContain('hasSavedLayout')
  })

  it('un vault nuevo arranca con los cuatro slots cerrados', () => {
    const persistence = src('src/renderer/src/features/layout/persistence.ts')
    expect(persistence).toContain(
      'const closed: SlotRoots = { left: null, center: null, right: null, bottom: null }'
    )
    expect(persistence).toContain('tree: closed')
  })
})
