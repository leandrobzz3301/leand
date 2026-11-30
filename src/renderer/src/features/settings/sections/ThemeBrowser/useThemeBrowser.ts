// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Estado del explorador de temas. Dueño del stream de temas, los filtros, el
 * orden, el menú de fuente y el centrado de la card activa. La vista solo
 * compone; acá está toda la lógica.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { TFunction } from '@core/i18n'
import { type FilterGroup } from '../Explorer'
import { useExplorerMenu } from '../Explorer/useExplorerMenu'
import { THEME_MODES, themeModeLabel, type ThemeModeFilter } from './themeMode'
import {
  activateTheme,
  deactivateTheme,
  getActiveThemeId,
  getFontFallbackMode,
  listRegisteredThemes,
  setFontFallbackMode,
  subscribeToThemes,
  type FontFallbackMode,
  type RegisteredThemeEntry
} from '@services/extensions'
import {
  creatorOf,
  entriesFor,
  extensionOf,
  matchesQuery,
  sortThemes
} from './helpers'
import type { ThemeSort } from './types'

export function useThemeBrowser(t: TFunction) {
  const [themes, setThemes] = useState<RegisteredThemeEntry[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [fallback, setFallback] = useState<FontFallbackMode>(() => getFontFallbackMode())
  const [query, setQuery] = useState('')
  const [creator, setCreator] = useState<string>('all')
  const [extensionFilter, setExtensionFilter] = useState<string>('all')
  const [mode, setMode] = useState<ThemeModeFilter>('all')
  const [sort, setSort] = useState<ThemeSort>('name')
  const menu = useExplorerMenu()
  const browserRef = useRef<HTMLDivElement | null>(null)
  const centeredOnActive = useRef(false)

  // Stream reactivo del ecosistema de temas: builtin, .sef instaladas en
  // runtime, activación y desinstalación — todo llega por aquí.
  const refresh = useCallback((): void => {
    setThemes(listRegisteredThemes())
    setActiveId(getActiveThemeId())
  }, [])

  useEffect(() => {
    refresh()
    return subscribeToThemes(refresh)
  }, [refresh])

  useEffect(() => subscribeToThemes(() => setFallback(getFontFallbackMode())), [])

  const handleActivate = useCallback((id: string): void => {
    if (!activateTheme(id)) return
    setActiveId(getActiveThemeId())
  }, [])

  const handleReset = useCallback((): void => {
    deactivateTheme()
    setActiveId(getActiveThemeId())
  }, [])

  const pickFallback = useCallback((next: FontFallbackMode): void => {
    setFontFallbackMode(next)
    setFallback(next)
  }, [])

  // Lista ÚNICA: builtin + temas de extensiones .sef, todos juntos. Orden
  // alfabético ESTABLE: activar un tema no mueve su card.
  const allThemes = [...themes].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  )
  const creators = entriesFor(allThemes, (theme) => creatorOf(theme, t))
  const extensions = entriesFor(allThemes, (theme) => extensionOf(theme, t))

  useEffect(() => {
    if (creator !== 'all' && !creators.some((entry) => entry.key === creator)) setCreator('all')
  }, [creator, creators])

  useEffect(() => {
    if (extensionFilter !== 'all' && !extensions.some((entry) => entry.key === extensionFilter)) {
      setExtensionFilter('all')
    }
  }, [extensionFilter, extensions])

  useEffect(() => {
    if (mode !== 'all' && !allThemes.some((theme) => theme.type === mode)) setMode('all')
  }, [mode, allThemes])

  const q = query.trim().toLowerCase()
  const visibleThemes = sortThemes(
    allThemes.filter((theme) => {
      if (creator !== 'all' && creatorOf(theme, t).key !== creator) return false
      if (extensionFilter !== 'all' && extensionOf(theme, t).key !== extensionFilter) return false
      if (mode !== 'all' && theme.type !== mode) return false
      return matchesQuery(theme, q, creatorOf(theme, t).label, extensionOf(theme, t).label)
    }),
    sort,
    t
  )

  const filterGroups: FilterGroup[] = [
    {
      label: t('appearance.filter.creator'),
      options: [
        { label: t('appearance.filter.all'), checked: creator === 'all', onClick: () => setCreator('all') },
        ...creators.map((entry) => ({
          label: entry.label,
          shortcut: String(entry.count),
          checked: creator === entry.key,
          onClick: () => setCreator(entry.key)
        }))
      ]
    },
    {
      label: t('appearance.filter.extension'),
      options: [
        {
          label: t('appearance.filter.all.extensions'),
          checked: extensionFilter === 'all',
          onClick: () => setExtensionFilter('all')
        },
        ...extensions.map((entry) => ({
          label: entry.label,
          shortcut: String(entry.count),
          checked: extensionFilter === entry.key,
          onClick: () => setExtensionFilter(entry.key)
        }))
      ]
    },
    {
      label: t('appearance.filter.mode'),
      options: [
        { label: t('appearance.filter.all'), checked: mode === 'all', onClick: () => setMode('all') },
        ...THEME_MODES.map((value) => ({
          label: themeModeLabel(value, t),
          checked: mode === value,
          onClick: () => setMode(value)
        }))
      ]
    },
    {
      label: t('appearance.sort.label'),
      options: [
        { label: t('appearance.sort.creator'), checked: sort === 'creator', onClick: () => setSort('creator') },
        { label: t('appearance.sort.version'), checked: sort === 'version', onClick: () => setSort('version') },
        { label: t('appearance.sort.name'), checked: sort === 'name', onClick: () => setSort('name') }
      ]
    }
  ]

  const activeTheme = themes.find((theme) => theme.id === activeId) ?? null
  const activeFontFamily = activeTheme?.definition.fonts?.ui?.family ?? null

  const openFallbackMenu = useCallback(
    (trigger: Element): void => {
      menu.showBelow(
        trigger,
        (['system', 'original'] as const).map((value) => ({
          label: value === 'system' ? t('common.system') : t('common.original'),
          checked: fallback === value,
          onClick: () => pickFallback(value)
        }))
      )
    },
    [fallback, menu, pickFallback, t]
  )

  // Al entrar a Ajustes el modal hace scrollTo(0), así que la primera vez se
  // centra la card activa; después el scroll es del usuario.
  useEffect(() => {
    if (centeredOnActive.current) return
    const browser = browserRef.current
    if (!browser || !activeId || visibleThemes.length === 0) return
    const card = browser.querySelector<HTMLElement>(`[data-theme-id="${CSS.escape(activeId)}"]`)
    if (!card) return
    centeredOnActive.current = true
    const box = browser.getBoundingClientRect()
    const target = card.getBoundingClientRect()
    browser.scrollTop += target.top - box.top - (browser.clientHeight - target.height) / 2
  }, [activeId, visibleThemes.length])

  return {
    query,
    setQuery,
    activeId,
    fallback,
    activeFontFamily,
    allThemes,
    visibleThemes,
    filterGroups,
    browserRef,
    menu,
    handleActivate,
    handleReset,
    openFallbackMenu
  }
}
