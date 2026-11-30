// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Botón cápsula del shell. Reutilizado por Ajustes y por el explorador
 * compartido: un solo lugar para padding, radio, tipografía y estados.
 */

import type { ButtonHTMLAttributes, JSX } from 'react'
import styles from './PillButton.module.css'

export interface PillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'danger'
}

export function PillButton({
  variant = 'default',
  className,
  type = 'button',
  ...rest
}: PillButtonProps): JSX.Element {
  return (
    <button
      type={type}
      className={[styles.button, styles[variant], className].filter(Boolean).join(' ')}
      {...rest}
    />
  )
}
