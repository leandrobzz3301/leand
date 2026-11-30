// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0

/**
 * Logo del producto. La URL del asset vive acá, en un solo lugar: las
 * superficies que lo muestran solo piden el componente y no conocen la ruta.
 * Reutiliza el primitivo de imagen del shell en vez de repetir otro <img>.
 */

import type { JSX } from 'react'
import { FileIconImage } from '@services/fileIcons/components'

const LOGO_URL = `${import.meta.env.BASE_URL}logo/leand-studio.svg`

export interface BrandLogoProps {
  /** Tamaño en píxeles; por defecto miniatura. */
  size?: number
}

export function BrandLogo({ size = 16 }: BrandLogoProps): JSX.Element {
  return <FileIconImage src={LOGO_URL} size={size} />
}
