// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * StorageService — API de alto nivel para el estado persistente del cascarón.
 *
 * Solo layout, onboarding, idioma y keymap. El estado de cada extensión se
 * guarda en el storage que el Extension Host le asigna, nunca aquí.
 */

import { lsGet, lsSet, lsClear } from './localStorage'
import { STORAGE_KEYS } from './schema'
import type { OnboardingStatus } from './schema'
import type { LocalePreference } from '@shared/i18n'

// ── Layout ──────────────────────────────────────────────────────────────────

export function readLayoutSlotsRaw(): unknown {
  return lsGet(STORAGE_KEYS.LAYOUT_SLOTS)
}

export function writeLayoutSlotsRaw(data: unknown): void {
  lsSet(STORAGE_KEYS.LAYOUT_SLOTS, data)
}

// ── Idioma de la interfaz (i18n) ────────────────────────────────────────────

function isValidLocalePreference(value: unknown): value is LocalePreference {
  return value === 'system' || value === 'es' || value === 'en'
}

export function getPersistedLocalePreference(): LocalePreference {
  try {
    const raw = lsGet(STORAGE_KEYS.I18N_LOCALE)
    const parsed: unknown = typeof raw === 'string' && raw.length > 0 ? JSON.parse(raw) : undefined
    if (isValidLocalePreference(parsed)) return parsed
  } catch {
    // caer al default
  }
  return 'system'
}

export function persistLocalePreference(preference: LocalePreference): void {
  lsSet(STORAGE_KEYS.I18N_LOCALE, JSON.stringify(preference))
}

// ── Keymap ──────────────────────────────────────────────────────────────────

export function getPersistedKeymapPreset(): string {
  try {
    const raw = lsGet(STORAGE_KEYS.KEYMAP_PRESET)
    return typeof raw === 'string' && raw.length > 0 ? raw : 'leand'
  } catch {
    return 'leand'
  }
}

export function persistKeymapPreset(preset: string): void {
  lsSet(STORAGE_KEYS.KEYMAP_PRESET, preset)
}

export type KeymapOverrides = Record<string, string | null>

export function getPersistedKeymapOverrides(): KeymapOverrides {
  try {
    const raw = lsGet(STORAGE_KEYS.KEYMAP_OVERRIDES)
    const parsed: unknown = typeof raw === 'string' && raw.length > 0 ? JSON.parse(raw) : {}
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const out: KeymapOverrides = {}
    for (const [command, combo] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof combo === 'string' && combo.trim().length > 0) out[command] = combo
      else if (combo === null) out[command] = null
    }
    return out
  } catch {
    return {}
  }
}

export function persistKeymapOverrides(overrides: KeymapOverrides): void {
  lsSet(STORAGE_KEYS.KEYMAP_OVERRIDES, JSON.stringify(overrides))
}

// ── Configuración inicial (onboarding) ──────────────────────────────────────

export function getPersistedOnboardingStatus(): OnboardingStatus | null {
  const raw = lsGet<unknown>(STORAGE_KEYS.ONBOARDING_STATUS)
  return raw === 'running' || raw === 'done' ? raw : null
}

export function persistOnboardingStatus(status: OnboardingStatus): void {
  lsSet(STORAGE_KEYS.ONBOARDING_STATUS, status)
}

export function getPersistedOnboardingStep(): number {
  const raw = lsGet<unknown>(STORAGE_KEYS.ONBOARDING_STEP)
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0) return 0
  return raw
}

export function persistOnboardingStep(index: number): void {
  lsSet(STORAGE_KEYS.ONBOARDING_STEP, Math.max(0, Math.floor(index)))
}

// ── Telemetría (privacidad) ─────────────────────────────────────────────────

export function getPersistedTelemetryEnabled(): boolean {
  return lsGet<unknown>(STORAGE_KEYS.TELEMETRY_ENABLED) === true
}

export function persistTelemetryEnabled(enabled: boolean): void {
  lsSet(STORAGE_KEYS.TELEMETRY_ENABLED, enabled)
}

export function getPersistedTelemetryAskedAt(): number | null {
  const raw = lsGet<unknown>(STORAGE_KEYS.TELEMETRY_ASKED_AT)
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null
}

export function markTelemetryAsked(at: number = Date.now()): void {
  lsSet(STORAGE_KEYS.TELEMETRY_ASKED_AT, at)
}

// ── Sistema (bandeja) ────────────────────────────────────────────────────────

/** Default: cerrar de verdad. Ocultar en bandeja es opt-in. */
export function getPersistedHideOnClose(): boolean {
  return lsGet<unknown>(STORAGE_KEYS.SYSTEM_HIDE_ON_CLOSE) === true
}

export function persistHideOnClose(value: boolean): void {
  lsSet(STORAGE_KEYS.SYSTEM_HIDE_ON_CLOSE, value)
}

// ── Utilidades globales ──────────────────────────────────────────────────────

export function clearAllStorage(): void {
  lsClear()
}
