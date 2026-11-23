// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Lectura de archivos de paquetes instalados (userData/extensions).
 *
 * El puente genérico `api.fs` ya NO existe: el shell sólo presta el FS
 * enjaulado de extensiones (`api.extensions.fsFor`), que está limitado al
 * workspace y no puede leer el propio paquete. Para cargar una `.sef`
 * instalada hace falta un canal explícito del shell. Si no está, la carga
 * falla con un mensaje claro en vez de fingir que el paquete está vacío.
 */

import { api } from '@services/api'

export interface PackageFileReadResult {
  success: boolean
  content?: string
  error?: string
}

type PackageReader = (path: string) => Promise<PackageFileReadResult>

/** Canal esperado del shell (añadir a `api.extensions` en preload/shared). */
interface PackageReaderHost {
  readPackageFile?: PackageReader
}

export function readPackageFile(path: string): Promise<PackageFileReadResult> {
  const host = api.extensions as unknown as PackageReaderHost
  if (typeof host.readPackageFile !== 'function') {
    return Promise.reject(
      new Error(
        `unsupported: lectura de paquetes instalados (${path}) — falta el canal ` +
          '`extensions.readPackageFile` del shell para userData/extensions'
      )
    )
  }
  return host.readPackageFile.call(api.extensions, path)
}
