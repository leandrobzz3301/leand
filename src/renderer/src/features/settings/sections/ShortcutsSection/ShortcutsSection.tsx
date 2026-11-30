// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Ajustes → Atajos.
 *
 * Todo sale de los COMANDOS: la lista es `listKeybindings()` (título YA
 * traducido, combo efectivo, si tiene override y su combo de fábrica) y cada
 * cambio se aplica con `setCommandKeybinding`.
 *
 * La UI sigue el lenguaje del resto del cascarón: buscador sticky, filas
 * planas sobre la superficie. Cada comando declara su atajo de fábrica.
 */

import { useCallback, useEffect, useMemo, useState, type JSX } from 'react'
import { LoadingButton } from '@ui'
import { commandRegistry } from '@services/commands'
import { eventToCombo } from '@services/shortcuts'
import {
  listKeybindings,
  resetCommandKeybinding,
  setCommandKeybinding,
  type KeybindingRow
} from '@services/keybindings'
import { SectionShell } from '../SectionShell'
import styles from './ShortcutsSection.module.css'

import { t } from '@core/i18n'

export function ShortcutsSection(): JSX.Element {
  const [rows, setRows] = useState<KeybindingRow[]>(() => listKeybindings())
  const [query, setQuery] = useState('')
  const [capturing, setCapturing] = useState<string | null>(null)

  const refresh = useCallback((): void => {
    setRows(listKeybindings())
  }, [])

  // El registry emite al re-registrar cualquier comando (rebind o reset).
  useEffect(() => commandRegistry.subscribe(refresh), [refresh])

  // Captura: fase CAPTURE + stopPropagation para que el atajo global no se
  // ejecute mientras se está grabando.
  useEffect(() => {
    if (!capturing) return
    const onKey = (event: KeyboardEvent): void => {
      event.preventDefault()
      event.stopPropagation()
      if (event.key === 'Escape') {
        setCapturing(null)
        return
      }
      if (event.key === 'Backspace' || event.key === 'Delete') {
        setCommandKeybinding(capturing, null)
        setCapturing(null)
        refresh()
        return
      }
      const combo = eventToCombo(event)
      if (!combo) return
      setCommandKeybinding(capturing, combo)
      setCapturing(null)
      refresh()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [capturing, refresh])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (row) =>
        row.title.toLowerCase().includes(q) ||
        row.command.toLowerCase().includes(q) ||
        (row.category ?? '').toLowerCase().includes(q)
    )
  }, [rows, query])

  return (
    <SectionShell
      title={t('settings.nav.shortcuts')}
      description={t('settings.atajos.hint')}
      fill
    >
      <div className={styles.listWrap}>
        <div className={styles.list}>
          <div className={styles.searchWrap}>
            <input
              type="search"
              className={styles.searchInput}
              placeholder={t('settings.atajos.buscar')}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <p className={styles.empty}>{t('settings.atajos.buscar')}</p>
          ) : (
            filtered.map((row) => {
              const isCapturing = capturing === row.command
              return (
                <div key={row.command} className={styles.row}>
                  <div className={styles.rowMain}>
                    <div className={styles.rowTop}>
                      <span className={styles.serverName}>{row.title}</span>
                      <code
                        className={[styles.combo, isCapturing ? styles.comboCapturing : null]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {isCapturing
                          ? t('settings.atajos.capturando')
                          : row.combo
                            ? row.display
                            : t('settings.atajos.sin.atajo')}
                      </code>
                    </div>
                    <span className={styles.rowMeta}>
                      {row.category ? `${row.category} · ` : ''}
                      {row.command}
                    </span>
                  </div>
                  <div className={styles.rowActions}>
                    <LoadingButton
                      loading={isCapturing}
                      loadingLabel={t('settings.atajos.capturando')}
                      onClick={() => setCapturing(isCapturing ? null : row.command)}
                    >
                      {t('settings.atajos.cambiar')}
                    </LoadingButton>
                    <LoadingButton
                      loading={false}
                      disabled={!row.overridden}
                      onClick={() => {
                        resetCommandKeybinding(row.command)
                        refresh()
                      }}
                    >
                      {t('settings.atajos.reiniciar')}
                    </LoadingButton>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </SectionShell>
  )
}
