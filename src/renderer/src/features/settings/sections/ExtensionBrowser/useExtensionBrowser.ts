// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Estado y acciones del explorador de extensiones. La vista solo consume este
 * hook y compone piezas; aquí vive el ciclo de vida de los datos y del menú.
 */

import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import type { ContextMenuItem } from '@ui'
import type { InstalledExtensionInfo } from '@shared/extensions'
import { api } from '@services/api'
import { pickOption } from '@services/modals'
import {
  ExtensionRegistry,
  getDisabledExtensions,
  enableExtension,
  disableExtension,
  subscribeToEnabled,
  registerInstalledExtension,
  registerBuiltinExtensionById
} from '@services/extensions'
import { unregisterInstalledExtension } from '@services/extensions/loader/installed'
import {
  deleteData,
  deleteOrphan,
  inferNamespace,
  listData,
  listOrphans,
  recordOrphan,
  subscribeToExtensionData
} from '@services/extensionData'
import { t } from '@core/i18n'
import { activateIconThemes, errorText, groupBy, visibleItems, creatorOf } from './helpers'
import { useExplorerMenu } from '../Explorer/useExplorerMenu'
import type { Item, Sort, Status } from './types'

export function useExtensionBrowser() {
  const [items, setItems] = useState<Item[]>([])
  const [installed, setInstalled] = useState<InstalledExtensionInfo[]>([])
  const [, setEnabledTick] = useState(0)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  const [query, setQuery] = useState('')
  const [creator, setCreator] = useState('all')
  const [sort, setSort] = useState<Sort>('name')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())
  const menu = useExplorerMenu()

  const refresh = useCallback((): void => {
    const registered = ExtensionRegistry.getExtensions()
    const disabled = getDisabledExtensions()
      .filter((meta) => !registered.some((entry) => entry.id === meta.id))
    const base: Item[] = [...registered, ...disabled]
      .filter((entry) => !(entry.isBuiltin || entry.hidden))
      .map((entry) => ({
        id: entry.id,
        name: entry.name,
        version: entry.version ?? '',
        author: entry.author,
        isBuiltin: entry.isBuiltin,
        hidden: entry.hidden
      }))
    const known = new Set(base.map((entry) => entry.id))
    const orphans: Item[] = listOrphans()
      .filter((entry) => !known.has(entry.id))
      .map((entry) => ({
        id: entry.id,
        name: entry.name,
        version: entry.version,
        author: entry.author,
        isBuiltin: false,
        orphan: true,
        namespace: entry.namespace
      }))
    setItems([...base, ...orphans])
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

  useEffect(() => {
    refresh()
    void refreshInstalled()
    const offEnabled = subscribeToEnabled(refresh)
    const offData = subscribeToExtensionData(refresh)
    return () => {
      offEnabled()
      offData()
    }
  }, [refresh, refreshInstalled])

  const handleToggle = useCallback(async (item: Item, next: boolean): Promise<void> => {
    setBusy(true)
    setStatus(null)
    try {
      if (next) {
        enableExtension(item.id)
        if (item.isBuiltin) {
          if (!(await registerBuiltinExtensionById(item.id))) {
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
        disableExtension(item)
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
      recordOrphan(ExtensionRegistry.getExtension(entry.id) ?? {
        ...entry,
        isBuiltin: false,
        dataNamespace: entry.id
      })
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

  const toggleDetails = useCallback((item: Item): void => {
    setExpandedIds((current) => {
      const next = new Set(current)
      if (next.has(item.id)) next.delete(item.id)
      else next.add(item.id)
      return next
    })
  }, [])

  const closeDetails = useCallback((id: string): void => {
    setExpandedIds((current) => {
      const next = new Set(current)
      next.delete(id)
      return next
    })
  }, [])

  const deleteItemData = useCallback(async (item: Item): Promise<void> => {
    const namespace = inferNamespace(
      item.id,
      item.namespace ?? ExtensionRegistry.getExtension(item.id)?.dataNamespace
    )
    const count = listData(namespace).length
    const label = t('settings.extension.datos.eliminar')
    const choice = await pickOption(
      t('settings.extension.datos.confirmar', { count, name: item.name }),
      [
        { id: 'cancel', label: t('settings.extension.cancelar') },
        { id: 'delete', label, danger: true }
      ]
    )
    if (choice !== 'delete') return
    if (item.orphan) deleteOrphan(item.id)
    else deleteData(namespace)
    closeDetails(item.id)
    refresh()
  }, [refresh, closeDetails])

  const openDetailsMenu = useCallback((event: MouseEvent<HTMLButtonElement>, item: Item): void => {
    const entries: ContextMenuItem[] = []
    const entry = installed.find((candidate) => candidate.id === item.id)
    if (entry) {
      entries.push({ label: t('common.recargar'), onClick: () => void handleReload(entry) })
      entries.push({ label: t('settings.desinstalar'), danger: true, onClick: () => void handleUninstall(entry) })
    }
    entries.push({
      label: t('settings.extension.datos.eliminar'),
      danger: true,
      onClick: () => void deleteItemData(item)
    })
    menu.showBelow(event.currentTarget, entries)
  }, [installed, handleReload, handleUninstall, deleteItemData, menu.showBelow])

  const creators = groupBy(creatorOf, items)
  const visible = visibleItems(items, query, creator, sort)

  return {
    items: visible,
    installed,
    busy,
    status,
    query,
    setQuery,
    creator,
    setCreator,
    sort,
    setSort,
    creators,
    expandedIds,
    toggleDetails,
    closeDetails,
    menu,
    handleToggle,
    handleInstall,
    openDetailsMenu,
    deleteItemData
  }
}
