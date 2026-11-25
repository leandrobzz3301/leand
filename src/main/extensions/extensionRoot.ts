// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Raíz de las extensiones del usuario.
 *
 * Antes el mismo `path.join(app.getPath('userData'), 'extensions')` estaba
 * repetido en cinco módulos. Acá está la ÚNICA fuente de verdad: el default
 * del sistema y un override opcional configurado desde Ajustes → Extensiones.
 */

import { app } from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { t } from '@shared/i18n'

const OVERRIDE_FILE = path.join(app.getPath('userData'), 'extensions-dir.json')

let cached: string | null | undefined

export function getDefaultExtensionsRoot(): string {
  return path.join(app.getPath('userData'), 'extensions')
}

function readOverride(): string | null {
  try {
    const parsed = JSON.parse(fs.readFileSync(OVERRIDE_FILE, 'utf-8')) as { dir?: unknown }
    return typeof parsed.dir === 'string' && parsed.dir.length > 0 && path.isAbsolute(parsed.dir)
      ? path.normalize(parsed.dir)
      : null
  } catch {
    return null
  }
}

export function getExtensionsRoot(): string {
  if (cached === undefined) cached = readOverride()
  return cached ?? getDefaultExtensionsRoot()
}

/** Persiste el override (o lo borra) de forma atómica. */
function saveOverride(dir: string | null): void {
  if (dir === null) {
    try {
      fs.unlinkSync(OVERRIDE_FILE)
    } catch {
      // No existía: nada que borrar.
    }
  } else {
    const tmp = `${OVERRIDE_FILE}.${process.pid}.tmp`
    fs.writeFileSync(tmp, JSON.stringify({ dir }), { mode: 0o600 })
    fs.renameSync(tmp, OVERRIDE_FILE)
  }
  cached = dir
}

export function setExtensionsRoot(dir: string): void {
  if (typeof dir !== 'string' || dir.trim() === '' || !path.isAbsolute(dir)) {
    throw new Error(t('settings.extensiones.carpeta.invalida'))
  }
  saveOverride(path.normalize(dir))
}

export function resetExtensionsRoot(): void {
  saveOverride(null)
}
