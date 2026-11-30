// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Helpers puros del explorador de temas: agrupan, filtran, ordenan y arman
 * las muestras. Ninguno conoce React ni el storage.
 */

import type { TFunction } from '@core/i18n'
import { ExtensionRegistry, type RegisteredThemeEntry } from '@services/extensions'
import type { FilterEntry, ThemeSort } from './types'

export function creatorOf(theme: RegisteredThemeEntry, t: TFunction): { key: string; label: string } {
  if (theme.isBuiltin) return { key: 'leand', label: t('settings.leand') }
  const extension = ExtensionRegistry.getExtension(theme.extensionId)
  const label = extension?.author?.trim() || extension?.name || theme.extensionId
  return { key: label.toLocaleLowerCase(), label }
}

export function extensionOf(theme: RegisteredThemeEntry, t: TFunction): { key: string; label: string } {
  if (theme.isBuiltin) return { key: 'leand', label: t('settings.leand') }
  const extension = ExtensionRegistry.getExtension(theme.extensionId)
  return { key: theme.extensionId, label: extension?.name ?? theme.extensionId }
}

export function versionOf(theme: RegisteredThemeEntry): string {
  return ExtensionRegistry.getExtension(theme.extensionId)?.version ?? ''
}

/** Cuenta temas por creador o extensión, con etiqueta ya traducida. */
export function entriesFor(
  themes: RegisteredThemeEntry[],
  of: (theme: RegisteredThemeEntry) => { key: string; label: string }
): FilterEntry[] {
  const map = new Map<string, FilterEntry>()
  for (const theme of themes) {
    const info = of(theme)
    const entry = map.get(info.key)
    if (entry) entry.count += 1
    else map.set(info.key, { ...info, count: 1 })
  }
  return [...map.values()].sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
  )
}

export function matchesQuery(
  theme: RegisteredThemeEntry,
  query: string,
  creatorLabel: string,
  extensionLabel: string
): boolean {
  if (!query) return true
  return [theme.name, theme.id, theme.type, creatorLabel, extensionLabel].some((field) =>
    field.toLowerCase().includes(query)
  )
}

export function sortThemes(
  themes: RegisteredThemeEntry[],
  sort: ThemeSort,
  t: TFunction
): RegisteredThemeEntry[] {
  const byName = (a: RegisteredThemeEntry, b: RegisteredThemeEntry): number =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  return [...themes].sort((a, b) => {
    if (sort === 'creator') {
      return (
        creatorOf(a, t).label.localeCompare(creatorOf(b, t).label, undefined, {
          sensitivity: 'base'
        }) || byName(a, b)
      )
    }
    if (sort === 'version') {
      return (
        versionOf(b).localeCompare(versionOf(a), undefined, {
          numeric: true,
          sensitivity: 'base'
        }) || byName(a, b)
      )
    }
    return byName(a, b)
  })
}

/** Tres franjas diagonales con acento, editor y fondo del tema. */
export function swatchGradient(theme: RegisteredThemeEntry): string {
  const colors = theme.definition.colors
  const isTransparent = (value: string | undefined): boolean =>
    !value || value.trim().toLowerCase() === 'transparent'
  const accent = colors.accent ?? '#888'
  const text = colors.text ?? 'var(--color-text)'
  const editor = !isTransparent(colors.editorBg)
    ? colors.editorBg!
    : !isTransparent(colors.surface)
      ? colors.surface!
      : '#222'
  const background = !isTransparent(colors.bg)
    ? colors.bg!
    : (colors.surfaceRaised ?? colors.surface ?? '#000')
  const middle = `color-mix(in srgb, ${editor} 90%, ${text} 10%)`
  const base = `color-mix(in srgb, ${background} 70%, ${text} 30%)`
  return `linear-gradient(135deg,
    ${accent} 0%,
    ${accent} 33.333%,
    ${middle} 33.333%,
    ${middle} 66.666%,
    ${base} 66.666%,
    ${base} 100%)`
}
