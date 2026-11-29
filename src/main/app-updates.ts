// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Actualizaciones del shell — GitHub Releases.
 *
 * Una sola lectura al arrancar (`getLatest`); el botón manual hace otra
 * comprobación puntual (`checkLatest`). La instalación la hace
 * `auto-updater.ts` con electron-updater. Si hay versión nueva se empuja
 * `onRelease` al renderer para el aviso en vivo.
 */

import { ipcMain } from 'electron'
import {
  UPDATES_IPC,
  DEFAULT_UPDATES_REPO,
  type CheckLatestRequest,
  type ReleaseInfo,
  type UpdateCheckResponse
} from '@shared/updates'
import { isNewerVersion } from '@shared/version'
import { broadcast } from './broadcast'
import { initAutoUpdater, registerUpdaterIpc } from './auto-updater'

import { t } from '@shared/i18n'
declare const __APP_VERSION__: string

/** Repo del proyecto (overrideable por entorno en tests/self-host). */
const UPDATE_REPO = process.env.LEAND_UPDATES_REPO ?? DEFAULT_UPDATES_REPO
const announced = new Set<string>()

interface RawRelease {
  tag_name?: string
  name?: string
  html_url?: string
  published_at?: string
  body?: string
  draft?: boolean
  prerelease?: boolean
}

/** JSON crudo de GitHub → contrato compartido (puro, testeable). */
export function mapRelease(raw: RawRelease | null): ReleaseInfo | null {
  if (!raw?.tag_name) return null
  const version = raw.tag_name.replace(/^v/, '')
  return {
    tag: raw.tag_name,
    version,
    name: raw.name,
    htmlUrl: raw.html_url,
    publishedAt: raw.published_at,
    body: raw.body,
    prerelease: raw.prerelease ?? false
  }
}

function toResponse(release: ReleaseInfo | null): UpdateCheckResponse {
  const currentVersion = __APP_VERSION__
  if (!release) {
    return { ok: false, currentVersion, updateAvailable: false, error: t('main.sin.release') }
  }
  const updateAvailable = isNewerVersion(release.version, currentVersion)
  if (updateAvailable && !announced.has(release.version)) {
    announced.add(release.version)
    broadcast(UPDATES_IPC.onRelease, release)
  }
  return {
    ok: true,
    currentVersion,
    latestVersion: release.version,
    updateAvailable,
    release
  }
}

/** Última release vía GitHub API. */
export async function fetchLatestRelease(repo: string = UPDATE_REPO): Promise<UpdateCheckResponse> {
  const currentVersion = __APP_VERSION__
  const cleanRepo = /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : UPDATE_REPO
  try {
    const response = await fetch(`https://api.github.com/repos/${cleanRepo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' }
    })
    if (!response.ok) {
      return {
        ok: false,
        currentVersion,
        updateAvailable: false,
        error: `GitHub API ${response.status}`
      }
    }
    const release = mapRelease((await response.json()) as RawRelease)
    if (!release) {
      return { ok: false, currentVersion, updateAvailable: false, error: t('main.release.sin.tag') }
    }
    return toResponse(release)
  } catch (error) {
    return {
      ok: false,
      currentVersion,
      updateAvailable: false,
      error: error instanceof Error ? error.message : String(error)
    }
  }
}

/** Última release conocida (una sola lectura, sin bucle). */
export async function getLatest(): Promise<UpdateCheckResponse> {
  return fetchLatestRelease()
}

export function registerUpdatesIpc(): void {
  ipcMain.handle(UPDATES_IPC.getLatest, () => getLatest())
  ipcMain.handle(UPDATES_IPC.checkLatest, (_event, request: CheckLatestRequest | undefined) =>
    fetchLatestRelease(request?.repo ?? UPDATE_REPO)
  )
  registerUpdaterIpc()
  initAutoUpdater()
}
