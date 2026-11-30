// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/** Contenedor y barra del explorador, compartidos por Temas y Extensiones. */

import type { JSX, ReactNode, RefObject } from 'react'
import styles from './Explorer.module.css'

export interface ExplorerShellProps {
  query: string
  onQuery: (value: string) => void
  placeholder: string
  ariaLabel: string
  actions?: ReactNode
  compact?: boolean
  containerRef?: RefObject<HTMLDivElement | null>
  children: ReactNode
}

export function ExplorerShell({
  query,
  onQuery,
  placeholder,
  ariaLabel,
  actions,
  compact = false,
  containerRef,
  children
}: ExplorerShellProps): JSX.Element {
  return (
    <div
      ref={containerRef}
      className={[styles.browser, compact ? styles.browserCompact : null]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.searchWrap}>
        <input
          className={styles.searchInput}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          spellCheck={false}
        />
        {actions ? <div className={styles.controlsRow}>{actions}</div> : null}
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  )
}
