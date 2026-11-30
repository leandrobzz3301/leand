// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Cascarón compartido de las secciones de Ajustes. Dueño del margen, el ritmo
 * vertical y la cabecera: ninguna sección repite ese plato. La cabecera solo
 * se pinta si hay texto o acciones; las secciones con tabs propios no la usan.
 */

import type { JSX, ReactNode } from 'react'
import styles from './SectionShell.module.css'

export interface SectionShellProps {
  title?: string
  description?: string
  actions?: ReactNode
  /** Ocupa el alto disponible (vistas con scroller propio). */
  fill?: boolean
  className?: string
  children: ReactNode
}

export function SectionShell({
  title,
  description,
  actions,
  fill = false,
  className,
  children
}: SectionShellProps): JSX.Element {
  const hasHeader = title !== undefined || description !== undefined || actions !== undefined
  return (
    <div
      className={[styles.section, fill ? styles.fill : null, className]
        .filter(Boolean)
        .join(' ')}
    >
      {hasHeader ? (
        <div className={styles.header}>
          <div className={styles.headerText}>
            {title !== undefined ? <h3>{title}</h3> : null}
            {description !== undefined ? <p>{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </div>
  )
}
