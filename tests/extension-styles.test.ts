// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Hojas de estilo de contribuciones.
 *
 * El core no conoce tipos: cada uno declara un id y un orden. Estos tests
 * prueban que el orden del cascade lo decide `order`, NO el orden en que los
 * módulos se registran (que depende del bundle y del boot).
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  prepareContributionStyles,
  registerContributionStyle,
  resetContributionStyles
} from '../src/renderer/src/services/extensions/styles'

function mockDocument(): string[] {
  const appended: string[] = []
  const children: Array<Record<string, unknown>> = []

  const head = {
    children,
    appendChild(el: Record<string, unknown>) {
      children.push(el)
      appended.push(el.id as string)
      el.isConnected = true
      children.forEach((child, i) => {
        child.nextElementSibling = children[i + 1] ?? null
      })
    }
  }

  vi.stubGlobal('document', {
    head,
    createElement: (tag: string) => ({
      tagName: tag.toUpperCase(),
      id: '',
      textContent: '',
      isConnected: false,
      nextElementSibling: null,
      after: () => {}
    }),
    getElementById: () => null
  })

  return appended
}

describe('extensiones — hojas de estilo', () => {
  afterEach(() => {
    resetContributionStyles()
    vi.unstubAllGlobals()
  })

  it('inserta en orden de prioridad, no en orden de registro', () => {
    const appended = mockDocument()

    // Registro deliberadamente invertido.
    registerContributionStyle({ id: 'z-ultimo', order: 20 })
    registerContributionStyle({ id: 'a-primero', order: 10 })

    prepareContributionStyles()

    expect(appended).toEqual(['a-primero', 'z-ultimo'])
  })

  it('es idempotente: preparar dos veces no duplica hojas', () => {
    const appended = mockDocument()
    registerContributionStyle({ id: 'unica', order: 1 })

    prepareContributionStyles()
    prepareContributionStyles()

    expect(appended).toEqual(['unica'])
  })

  it('sin DOM no explota (SSR / tests de lógica pura)', () => {
    vi.stubGlobal('document', undefined)
    registerContributionStyle({ id: 'ssr', order: 1 })
    expect(() => prepareContributionStyles()).not.toThrow()
  })
})
