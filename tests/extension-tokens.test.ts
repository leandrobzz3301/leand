// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Design tokens declarados por extensiones.
 *
 * El shell no conoce nombres concretos: cualquiera puede aportar custom
 * properties, los temas pueden overridearlas y desinstalar limpia dueños.
 * Los nombres de acá son neutros a propósito: ningún producto vive en core.
 */

import { describe, expect, it } from 'vitest'
import {
  normalizeTokenValue,
  parseTokenContributions,
  normalizeThemeTokens
} from '../src/renderer/src/services/extensions/types/tokens/schema'
import {
  getTokenValues,
  registerTokens,
  subscribeToTokens,
  unregisterTokens
} from '../src/renderer/src/services/extensions/types/tokens/logic'

const SPACE = '--demo-space'
const Z = '--demo-layer'

describe('extensiones — design tokens', () => {
  it('parsea contribuciones válidas y descarta las inseguras', () => {
    const parsed = parseTokenContributions([
      { name: SPACE, value: '6px', type: 'dimension' },
      { name: Z, value: 50 },
      { name: 'sin-guiones', value: '6px' },
      { name: '--malo', value: 'red; background: url(x)' },
      { name: '--largo', value: 'x'.repeat(600) },
      null
    ])

    expect(parsed).not.toBeNull()
    expect(parsed?.map((token) => token.name)).toEqual([SPACE, Z])
    expect(parsed?.[0]).toMatchObject({ value: '6px', type: 'dimension' })
    expect(parsed?.[1].value).toBe('50')
  })

  it('normaliza valores permitiendo var() pero no declaraciones inyectadas', () => {
    expect(normalizeTokenValue('  var(--color-accent)  ')).toBe('var(--color-accent)')
    expect(normalizeTokenValue('0 6px 18px rgba(0, 0, 0, 0.35)')).toBe(
      '0 6px 18px rgba(0, 0, 0, 0.35)'
    )
    expect(normalizeTokenValue('1px} body{display:none')).toBeNull()
    expect(normalizeTokenValue(Number.NaN)).toBeNull()
  })

  it('normaliza el mapa tokens de un theme.json', () => {
    expect(normalizeThemeTokens({ [SPACE]: '8px', '--invalido': 'a;b', otro: '4px' })).toEqual({
      [SPACE]: '8px'
    })
  })

  it('registra, reporta conflictos y retira sólo los tokens propios', () => {
    const first = registerTokens('ext-a', [
      { name: SPACE, value: '6px' },
      { name: Z, value: '50' }
    ])
    const changes: number[] = []
    const stop = subscribeToTokens(() => changes.push(1))
    const second = registerTokens('ext-b', [
      { name: SPACE, value: '8px' },
      { name: SPACE, value: '8px', overrides: true }
    ])

    expect(getTokenValues()[SPACE]).toBe('8px')
    expect(second).toHaveLength(1)
    expect(changes.length).toBeGreaterThan(0)

    unregisterTokens(second)
    expect(getTokenValues()[SPACE]).toBe('6px')

    unregisterTokens(first)
    expect(getTokenValues()).toEqual({})
    stop()
  })
})
