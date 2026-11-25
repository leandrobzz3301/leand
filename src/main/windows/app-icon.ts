// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

import { existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Ruta del icono de app: en dev vive en assets/ del repo; empaquetada,
 * en resources. undefined si no existe (BrowserWindow lo acepta).
 */
export function getAppIcon(): string | undefined {
  const devPath = join(__dirname, '../../assets/leand-studio-b.png')
  if (existsSync(devPath)) return devPath
  const prodPath = join(process.resourcesPath, 'assets/leand-studio-b.png')
  if (existsSync(prodPath)) return prodPath
  return undefined
}
