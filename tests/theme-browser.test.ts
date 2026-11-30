// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Comportamiento del explorador de temas: filtros, orden, muestras y render.
 * Comprueba qué hacen las piezas, no cómo están escritas.
 */

import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { t } from '@core/i18n'
import type { RegisteredThemeEntry } from '@services/extensions'
import type { ThemeDefinition } from '../src/renderer/src/services/extensions/types/themes/schema'
import { PillButton } from '../src/renderer/src/components/ui/PillButton/PillButton'
import { ExplorerShell } from '../src/renderer/src/features/settings/sections/Explorer/ExplorerShell'
import { ThemeCard } from '../src/renderer/src/features/settings/sections/ThemeBrowser/ThemeCard'
import {
  creatorOf,
  entriesFor,
  matchesQuery,
  sortThemes,
  swatchGradient
} from '../src/renderer/src/features/settings/sections/ThemeBrowser/helpers'

function theme(id: string, name: string, type: 'dark' | 'light' = 'dark'): RegisteredThemeEntry {
  return {
    id,
    name,
    type,
    extensionId: 'leand',
    isBuiltin: true,
    definition: {
      name,
      type,
      colors: { accent: '#a1ca58', text: '#ffffff', editorBg: '#111111', bg: '#000000' }
    } as unknown as ThemeDefinition
  }
}

describe('helpers del explorador de temas', () => {
  it('la búsqueda coincide con nombre, id, modo, creador y extensión', () => {
    const sample = theme('nocturna', 'Nocturna', 'dark')
    expect(matchesQuery(sample, 'noc', 'Predeterminada', 'Leand')).toBe(true)
    expect(matchesQuery(sample, 'dark', 'Predeterminada', 'Leand')).toBe(true)
    expect(matchesQuery(sample, 'predeterminada', 'Predeterminada', 'Leand')).toBe(true)
    expect(matchesQuery(sample, 'otra', 'Predeterminada', 'Leand')).toBe(false)
    expect(matchesQuery(sample, '', 'Predeterminada', 'Leand')).toBe(true)
  })

  it('agrupa y cuenta temas por creador con la etiqueta traducida', () => {
    const entries = entriesFor([theme('a', 'Alfa'), theme('b', 'Beta')], (entry) =>
      creatorOf(entry, t)
    )
    expect(entries).toEqual([{ key: 'leand', label: t('settings.leand'), count: 2 }])
  })

  it('ordena por nombre con criterio estable y respeta el modo', () => {
    const themes = [theme('z', 'Zeta', 'light'), theme('a', 'Alfa')]
    expect(sortThemes(themes, 'name', t).map((entry) => entry.name)).toEqual(['Alfa', 'Zeta'])
    expect(sortThemes(themes, 'creator', t).map((entry) => entry.name)).toEqual(['Alfa', 'Zeta'])
    expect(themes.map((entry) => entry.name)).toEqual(['Zeta', 'Alfa'])
  })

  it('las muestras usan acento, editor y fondo del tema', () => {
    const gradient = swatchGradient(theme('x', 'Ejemplo'))
    expect(gradient).toContain('#a1ca58')
    expect(gradient).toContain('color-mix(in srgb, #111111 90%')
    expect(gradient).toContain('color-mix(in srgb, #000000 70%')
  })
})

describe('render de las piezas', () => {
  it('la card pinta nombre, id y etiqueta de modo', () => {
    const html = renderToStaticMarkup(
      createElement(ThemeCard, { theme: theme('nocturna', 'Nocturna'), isActive: true, onActivate: () => {} })
    )
    expect(html).toContain('Nocturna')
    expect(html).toContain('data-theme-id="nocturna"')
    expect(html).toContain(t('appearance.theme.dark'))
  })

  it('el shell compartido mete las acciones dentro del buscador, sobre el contenido', () => {
    const html = renderToStaticMarkup(
      createElement(ExplorerShell, {
        query: 'abc',
        onQuery: () => {},
        placeholder: 'Buscar temas…',
        ariaLabel: 'Buscar temas',
        actions: 'acciones',
        children: 'contenido'
      })
    )
    expect(html).toContain('<input')
    expect(html).toContain('Buscar temas…')
    expect(html.indexOf('Buscar temas…')).toBeLessThan(html.indexOf('acciones'))
    expect(html.indexOf('acciones')).toBeLessThan(html.indexOf('contenido'))
  })

  it('la cápsula respeta la variante y el estado disabled', () => {
    const html = renderToStaticMarkup(
      createElement(PillButton, { variant: 'danger', disabled: true }, 'Borrar')
    )
    expect(html).toContain('Borrar')
    expect(html).toContain('disabled')
    expect(html).toContain('type="button"')
  })
})
