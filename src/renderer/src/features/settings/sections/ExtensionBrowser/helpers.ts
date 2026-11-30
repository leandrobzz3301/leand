// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/** Helpers puros del explorador: sin estado, sin React y sin DOM. */

import { t } from '@core/i18n'
import { ExtensionRegistry } from '@services/extensions'
import { listFileIconThemes, setActiveFileIconTheme } from '@services/fileIcons'
import { listProductIconThemes, setActiveProductIconTheme } from '@services/productIcons'
import { listThemes } from '@services/extensions/types/themes/logic'
import type { FilterEntry, Item, Sort } from './types'

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Aplica los temas de iconos que una extensión pueda aportar al instalarla. */
export function activateIconThemes(extensionId: string): string[] {
  const applied: string[] = []
  const fileTheme = listFileIconThemes().find((theme) => theme.extensionId === extensionId)
  if (fileTheme && setActiveFileIconTheme(fileTheme.id)) {
    applied.push(`iconos de archivos: ${fileTheme.name}`)
  }
  const productTheme = listProductIconThemes().find((theme) => theme.extensionId === extensionId)
  if (productTheme && setActiveProductIconTheme(productTheme.id)) {
    applied.push(`iconos UI: ${productTheme.name}`)
  }
  return applied
}

/** Lo que la extensión aporta al shell, desde los registries, no desde literales. */
export function contributionsText(item: Item, enabled: boolean): string {
  if (item.orphan) return t('settings.extension.huerfano')
  if (!enabled) return t('settings.desactivada.activala.para.aplicar.sus')

  const counts = ExtensionRegistry.getContributionCount(item.id)
  const themes = listThemes().filter((theme) => theme.extensionId === item.id).length
  const fileIcons = listFileIconThemes().filter((theme) => theme.extensionId === item.id).length
  const productIcons = listProductIconThemes().filter((theme) => theme.extensionId === item.id).length
  const bits: string[] = []
  if (counts.panels > 0) bits.push(t('settings.contribuciones.paneles', { count: counts.panels }))
  if (counts.activityBar > 0) bits.push(t('settings.contribuciones.botones', { count: counts.activityBar }))
  if (counts.centerTabs > 0) bits.push(t('settings.contribuciones.tabs', { count: counts.centerTabs }))
  if (themes > 0) bits.push(t('settings.contribuciones.temas', { count: themes }))
  if (fileIcons > 0) bits.push(t('settings.contribuciones.iconos.archivo', { count: fileIcons }))
  if (productIcons > 0) bits.push(t('settings.contribuciones.iconos.ui', { count: productIcons }))
  return bits.length > 0 ? bits.join(' · ') : t('settings.sin.contribuciones')
}

export function creatorOf(item: Item): FilterEntry {
  if (item.isBuiltin) return { key: 'leand', label: t('settings.leand'), count: 1 }
  const label = item.author?.trim() || item.name
  return { key: label.toLocaleLowerCase(), label, count: 1 }
}

export function groupBy(pick: (item: Item) => FilterEntry, items: Item[]): FilterEntry[] {
  const map = new Map<string, FilterEntry>()
  for (const item of items) {
    const info = pick(item)
    const current = map.get(info.key)
    if (current) current.count += 1
    else map.set(info.key, { ...info })
  }
  return [...map.values()].sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
  )
}

export function visibleItems(
  items: Item[],
  query: string,
  creator: string,
  sort: Sort
): Item[] {
  const q = query.trim().toLowerCase()
  return items
    .filter((item) => {
      if (creator !== 'all' && creatorOf(item).key !== creator) return false
      if (!q) return true
      return [item.name, item.id, creatorOf(item).label]
        .some((field) => field.toLowerCase().includes(q))
    })
    .sort((a, b) => {
      const byName = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      if (sort === 'version') {
        return a.version.localeCompare(b.version, undefined, { numeric: true, sensitivity: 'base' }) || byName
      }
      return byName
    })
}
