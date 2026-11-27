// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Explorador de extensiones — MISMA lógica interna que el explorador de temas
 * de Apariencia: búsqueda, filtros por creador/origen, orden y grilla de
 * tarjetas. La tarjeta muestra los aportes (1 panel · 1 botón…) donde el tema
 * muestra sus franjas de color.
 *
 * Es un componente compartido: lo monta la sección Extensiones y también el
 * tab Extensiones de Apariencia. Dueño de sus propios datos y acciones, así
 * no hay que pasarle callbacks ni duplicar el registro en dos sitios.
 */

import { useCallback, useEffect, useState, type JSX, type MouseEvent } from 'react'
import { ContextMenu, ToggleSwitch, type ContextMenuItem } from '@ui'
import { ProductIcon } from '@services/productIcons/components'
import {
  ExtensionRegistry,
  getDisabledExtensions,
  isExtensionEnabled,
  enableExtension,
  disableExtension,
  subscribeToEnabled,
  registerInstalledExtension,
  registerBuiltinExtensionById
} from '@services/extensions'
import { unregisterInstalledExtension } from '@services/extensions/loader/installed'
import { listFileIconThemes, setActiveFileIconTheme } from '@services/fileIcons'
import { listProductIconThemes, setActiveProductIconTheme } from '@services/productIcons'
import type { InstalledExtensionInfo } from '@shared/extensions'
import { api } from '@services/api'
import { t } from '@core/i18n'
import styles from './ExtensionsSection/ExtensionsSection.module.css'

type Sort = 'name' | 'version'
type Status = { kind: 'ok' | 'error'; text: string } | null

interface Item {
  id: string
  name: string
  version: string
  author?: string
  isBuiltin: boolean
  hidden?: boolean
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function activateIconThemes(extensionId: string): string[] {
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

function contributionsText(id: string, enabled: boolean): string {
  if (!enabled) return t('settings.desactivada.activala.para.aplicar.sus')
  const counts = ExtensionRegistry.getContributionCount(id)
  const bits: string[] = []
  if (counts.panels > 0) bits.push(`${counts.panels} panel${counts.panels === 1 ? '' : 'es'}`)
  if (counts.activityBar > 0)
    bits.push(`${counts.activityBar} botón${counts.activityBar === 1 ? '' : 'ones'}`)
  if (counts.centerTabs > 0)
    bits.push(`${counts.centerTabs} tab central${counts.centerTabs === 1 ? '' : 'es'}`)
  return bits.length > 0 ? bits.join(' · ') : t('settings.sin.contribuciones')
}

function ExtensionCard({
  item,
  enabled,
  onToggle,
  onContextMenu
}: {
  item: Item
  enabled: boolean
  onToggle: (next: boolean) => void
  onContextMenu: (event: MouseEvent<HTMLDivElement>) => void
}): JSX.Element {
  const source = item.isBuiltin
    ? t('settings.leand')
    : (item.author?.trim() || item.name)
  const actionLabel = enabled ? t('settings.desactivar') : t('settings.activar')
  return (
    <div
      className={[styles.card, enabled ? styles.cardActive : null].filter(Boolean).join(' ')}
      data-extension-id={item.id}
      onContextMenu={onContextMenu}
      title={`${item.name} · ${source}`}
    >
      <span className={styles.cardName}>{item.name}</span>
      <span className={styles.cardSource}>{source}</span>
      <span className={styles.contributions}>{contributionsText(item.id, enabled)}</span>
      <span className={styles.cardMeta}>
        <span className={styles.author}>v{item.version ?? ''}</span>
        <ToggleSwitch
          checked={enabled}
          onChange={onToggle}
          label={`${actionLabel} ${item.name}`}
        />
      </span>
    </div>
  )
}

export function ExtensionBrowser({ compact = false }: { compact?: boolean }): JSX.Element {
  const [items, setItems] = useState<Item[]>([])
  const [installed, setInstalled] = useState<InstalledExtensionInfo[]>([])
  const [, setEnabledTick] = useState(0)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)

  const [query, setQuery] = useState('')
  const [creator, setCreator] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [sort, setSort] = useState<Sort>('name')
  const [menu, setMenu] = useState<{
    x: number
    y: number
    items: ContextMenuItem[]
    trigger: Element
  } | null>(null)

  const refresh = useCallback((): void => {
    const registered = ExtensionRegistry.getExtensions()
    const disabled = getDisabledExtensions()
      .filter((meta) => !registered.some((entry) => entry.id === meta.id))
      .map((meta) => ({
        id: meta.id, name: meta.name, version: meta.version,
        author: meta.author, isBuiltin: meta.isBuiltin, hidden: meta.hidden
      }))
    setItems(
      [...registered, ...disabled]
        .filter((entry) => !(entry.isBuiltin || entry.hidden))
        .map((entry) => ({
          id: entry.id,
          name: entry.name,
          version: entry.version ?? '',
          author: entry.author,
          isBuiltin: entry.isBuiltin,
          hidden: entry.hidden
        }))
    )
    setEnabledTick((value) => value + 1)
  }, [])

  const refreshInstalled = useCallback(async (): Promise<void> => {
    if (!api?.extensions) return
    try {
      setInstalled(await api.extensions.listInstalled())
    } catch {
      // Sin puente nativo: las del registry siguen siendo válidas.
    }
  }, [])

  // Al montar se lee el estado actual: si el boot registró extensiones antes
  // de que existiera el suscriptor, no hay emit posterior que lo avise.
  useEffect(() => {
    refresh()
    void refreshInstalled()
    return subscribeToEnabled(refresh)
  }, [refresh, refreshInstalled])

  const handleToggle = useCallback(async (item: Item, next: boolean): Promise<void> => {
    setBusy(true)
    setStatus(null)
    try {
      if (next) {
        enableExtension(item.id)
        if (item.isBuiltin) {
          const ok = await registerBuiltinExtensionById(item.id)
          if (!ok) {
            setStatus({ kind: 'error', text: t('settings.recargar.error') })
            return
          }
        } else {
          const entry = installed.find((candidate) => candidate.id === item.id)
          if (!entry) {
            setStatus({ kind: 'error', text: t('settings.recargar.error') })
            return
          }
          await registerInstalledExtension(entry)
        }
      } else {
        disableExtension({
          id: item.id, name: item.name, version: item.version,
          author: item.author, isBuiltin: item.isBuiltin, hidden: item.hidden
        })
        unregisterInstalledExtension(item.id)
      }
      refresh()
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }, [installed, refresh])

  const handleReload = useCallback(async (entry: InstalledExtensionInfo): Promise<void> => {
    if (!api?.extensions) return
    setBusy(true)
    setStatus(null)
    try {
      unregisterInstalledExtension(entry.id)
      await registerInstalledExtension(entry)
      await refreshInstalled()
      refresh()
      setStatus({ kind: 'ok', text: t('settings.recargar.ok', { name: entry.name }) })
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }, [refresh, refreshInstalled])

  const handleUninstall = useCallback(async (entry: InstalledExtensionInfo): Promise<void> => {
    if (!api?.extensions) return
    setBusy(true)
    setStatus(null)
    try {
      await api.extensions.uninstall(entry.id)
      unregisterInstalledExtension(entry.id)
      await refreshInstalled()
      refresh()
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }, [refresh, refreshInstalled])

  const handleInstall = useCallback(async (): Promise<void> => {
    if (!api?.extensions) {
      setStatus({ kind: 'error', text: t('settings.el.puente.nativo.no.esta') })
      return
    }
    setBusy(true)
    setStatus(null)
    try {
      const picked = await api.extensions.pickSef()
      if (!picked.success || !picked.path) return
      const result = await api.extensions.installSef(picked.path)
      if (!result.success) {
        setStatus({ kind: 'error', text: result.error })
        return
      }
      await registerInstalledExtension(result.extension)
      enableExtension(result.extension.id)
      const applied = activateIconThemes(result.extension.id)
      setStatus({
        kind: 'ok',
        text: `"${result.extension.name}" instalada.` +
          (applied.length > 0 ? ` Aplicados: ${applied.join(' + ')}.` : '')
      })
      refresh()
    } catch (error) {
      setStatus({ kind: 'error', text: errorText(error) })
    } finally {
      setBusy(false)
    }
  }, [refresh])

  const showMenu = useCallback(
    (trigger: Element, x: number, y: number, entries: ContextMenuItem[]): void =>
      setMenu((prev) => (prev?.trigger === trigger ? null : { x, y, items: entries, trigger })),
    []
  )

  const creatorOf = (item: Item): { key: string; label: string } =>
    item.isBuiltin
      ? { key: 'leand', label: t('settings.leand') }
      : (() => {
          const label = item.author?.trim() || item.name
          return { key: label.toLocaleLowerCase(), label }
        })()

  const sourceOf = (item: Item): { key: string; label: string } => ({
    key: item.id,
    label: item.name
  })

  const grouped = (pick: (item: Item) => { key: string; label: string }) => {
    const map = new Map<string, { key: string; label: string; count: number }>()
    for (const item of items) {
      const info = pick(item)
      const current = map.get(info.key)
      if (current) current.count += 1
      else map.set(info.key, { ...info, count: 1 })
    }
    return [...map.values()].sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
    )
  }
  const creators = grouped(creatorOf)
  const sources = grouped(sourceOf)

  useEffect(() => {
    if (creator !== 'all' && !creators.some((entry) => entry.key === creator)) setCreator('all')
  }, [creator, creators])
  useEffect(() => {
    if (sourceFilter !== 'all' && !sources.some((entry) => entry.key === sourceFilter)) {
      setSourceFilter('all')
    }
  }, [sourceFilter, sources])

  const q = query.trim().toLowerCase()
  const visible = items
    .filter((item) => {
      if (creator !== 'all' && creatorOf(item).key !== creator) return false
      if (sourceFilter !== 'all' && sourceOf(item).key !== sourceFilter) return false
      if (!q) return true
      return [item.name, item.id, creatorOf(item).label, sourceOf(item).label]
        .some((field) => field.toLowerCase().includes(q))
    })
    .sort((a, b) => {
      const byName = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      if (sort === 'version') {
        return a.version.localeCompare(b.version, undefined, { numeric: true, sensitivity: 'base' }) || byName
      }
      return byName
    })

  const creatorLabel = creator === 'all'
    ? t('appearance.filter.all')
    : (creators.find((entry) => entry.key === creator)?.label ?? creator)
  const sourceLabel = sourceFilter === 'all'
    ? t('appearance.filter.all.extensions')
    : (sources.find((entry) => entry.key === sourceFilter)?.label ?? sourceFilter)
  const sortLabel = sort === 'version' ? t('appearance.sort.version') : t('appearance.sort.name')

  const openListMenu = (
    event: MouseEvent<HTMLButtonElement>,
    entries: Array<{ key: string; label: string; count: number }>,
    allLabel: string,
    current: string,
    pick: (key: string) => void
  ): void => {
    const trigger = event.currentTarget
    const rect = trigger.getBoundingClientRect()
    showMenu(trigger, rect.left, rect.bottom, [
      { label: allLabel, checked: current === 'all', onClick: () => pick('all') },
      ...entries.map((entry) => ({
        label: entry.label,
        shortcut: String(entry.count),
        checked: current === entry.key,
        onClick: () => pick(entry.key)
      }))
    ])
  }

  const cardMenu = (event: MouseEvent<HTMLDivElement>, item: Item): void => {
    event.preventDefault()
    const trigger = event.currentTarget
    const rect = trigger.getBoundingClientRect()
    const enabled = isExtensionEnabled(item.id)
    const entry = installed.find((candidate) => candidate.id === item.id)
    const entries: ContextMenuItem[] = [
      {
        label: enabled ? t('settings.desactivar') : t('settings.activar'),
        onClick: () => void handleToggle(item, !enabled)
      }
    ]
    if (entry) {
      entries.push({ label: t('common.recargar'), onClick: () => void handleReload(entry) })
      entries.push({ label: t('settings.desinstalar'), danger: true, onClick: () => void handleUninstall(entry) })
    }
    showMenu(trigger, rect.left, rect.bottom, entries)
  }

  return (
    <>
      <div className={[styles.browser, compact ? styles.browserCompact : null].filter(Boolean).join(' ')}>
        <div className={styles.searchWrap}>
          <input
            className={styles.searchInput}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('settings.extensiones.buscar')}
            aria-label={t('settings.extensiones.buscar.aria')}
            spellCheck={false}
          />
          <div className={styles.controlsRow}>
            <button
              type="button"
              className={styles.controlButton}
              aria-haspopup="menu"
              onClick={(event) =>
                openListMenu(event, creators, t('appearance.filter.all'), creator, setCreator)
              }
            >
              <span className={styles.controlLabel}>{t('appearance.filter.creator')}</span>
              <span className={styles.controlValue}>{creatorLabel}</span>
              <ProductIcon id="chevron-down" size={12} className={styles.controlChevron} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.controlButton}
              aria-haspopup="menu"
              onClick={(event) =>
                openListMenu(event, sources, t('appearance.filter.all.extensions'), sourceFilter, setSourceFilter)
              }
            >
              <span className={styles.controlLabel}>{t('appearance.filter.extension')}</span>
              <span className={styles.controlValue}>{sourceLabel}</span>
              <ProductIcon id="chevron-down" size={12} className={styles.controlChevron} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.controlButton}
              aria-haspopup="menu"
              onClick={(event) => {
                const trigger = event.currentTarget
                const rect = trigger.getBoundingClientRect()
                showMenu(trigger, rect.left, rect.bottom, [
                  { label: t('appearance.sort.version'), checked: sort === 'version', onClick: () => setSort('version') },
                  { label: t('appearance.sort.name'), checked: sort === 'name', onClick: () => setSort('name') }
                ])
              }}
            >
              <span className={styles.controlLabel}>{t('appearance.sort.label')}</span>
              <span className={styles.controlValue}>{sortLabel}</span>
              <ProductIcon id="chevron-down" size={12} className={styles.controlChevron} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.resetBtn}
              disabled={busy}
              onClick={() => void handleInstall()}
            >
              {t('settings.instalar.sef')}
            </button>
          </div>
        </div>
        {visible.length === 0 ? (
          <p className={styles.empty}>
            {q ? t('appearance.search.noResults', { query: query.trim() }) : t('settings.no.hay.extensiones.cargadas')}
          </p>
        ) : (
          <div className={styles.grid} aria-busy={busy}>
            {visible.map((item) => (
              <ExtensionCard
                key={item.id}
                item={item}
                enabled={isExtensionEnabled(item.id)}
                onToggle={(next) => void handleToggle(item, next)}
                onContextMenu={(event) => cardMenu(event, item)}
              />
            ))}
          </div>
        )}
      </div>

      {status ? (
        <p className={status.kind === 'ok' ? styles.statusOk : styles.statusError}>{status.text}</p>
      ) : null}
      {menu ? (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menu.items}
          trigger={menu.trigger}
          onClose={() => setMenu(null)}
        />
      ) : null}
    </>
  )
}
