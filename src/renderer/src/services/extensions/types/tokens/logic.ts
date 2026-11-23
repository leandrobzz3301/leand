// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Registro de design tokens aportados por extensiones.
 *
 * La hoja `<style>` NO la crea este módulo: se declara en el registro genérico
 * (`services/extensions/styles.ts`) con un orden, y `main.tsx` prepara TODAS
 * las hojas de los tipos de extensión antes del primer paint. Así el core no
 * conoce este tipo en particular y el cascade es determinista.
 *
 * Cada nombre es una pila de capas: desinstalar una extensión retira SUS capas
 * y deja ver el valor anterior. Un conflicto entre extensiones se resuelve por
 * orden de registro salvo que la segunda pida `overrides: true`.
 */

import { TOKEN_NAME_RE, normalizeTokenValue } from './schema'
import { getContributionStyleEl, registerContributionStyle } from '../../styles'

export const TOKEN_STYLE_ID = 'sef-extension-tokens'

/** Antes que los temas: `theme.json → tokens` gana en el cascade. */
registerContributionStyle({ id: TOKEN_STYLE_ID, order: 10 })

export interface RegisteredTokenRef {
  name: string
  extensionId: string
}

interface TokenLayer extends RegisteredTokenRef {
  value: string
}

const tokens = new Map<string, TokenLayer[]>()
const listeners = new Set<() => void>()

function emit(): void {
  const sheet = getContributionStyleEl(TOKEN_STYLE_ID)
  if (sheet) {
    const lines: string[] = []
    for (const layers of tokens.values()) {
      const current = layers[layers.length - 1]
      if (current) lines.push(`  ${current.name}: ${current.value};`)
    }
    sheet.textContent = lines.length > 0 ? `:root {\n${lines.join('\n')}\n}` : ''
  }
  for (const listener of listeners) listener()
}

/** Publica los tokens de una extensión. Devuelve los refs para desregistrar. */
export function registerTokens(
  extensionId: string,
  contributions: Array<{ name: string; value: unknown; overrides?: boolean }>
): RegisteredTokenRef[] {
  const owned: RegisteredTokenRef[] = []
  let changed = false

  for (const contribution of contributions) {
    if (!TOKEN_NAME_RE.test(contribution.name)) continue
    const value = normalizeTokenValue(contribution.value)
    if (value === null) continue

    const layers = tokens.get(contribution.name) ?? []
    const top = layers[layers.length - 1]
    if (top && top.extensionId !== extensionId && !contribution.overrides) {
      console.warn(
        `[extensions/tokens] "${contribution.name}" ya lo define "${top.extensionId}"; ` +
          `usa overrides: true para reemplazarlo`
      )
      continue
    }

    const ref: RegisteredTokenRef = { name: contribution.name, extensionId }
    tokens.set(contribution.name, [...layers, { ...ref, value }])
    owned.push(ref)
    changed = true
  }

  if (changed) emit()
  return owned
}

/** Retira sólo las capas cuyo dueño coincide con el ref (restaura la anterior). */
export function unregisterTokens(owned: RegisteredTokenRef[]): void {
  let changed = false
  for (const ref of owned) {
    const layers = tokens.get(ref.name)
    if (!layers) continue
    const kept = layers.filter(
      (layer) => !(layer.extensionId === ref.extensionId && layer.name === ref.name)
    )
    if (kept.length === layers.length) continue
    if (kept.length > 0) tokens.set(ref.name, kept)
    else tokens.delete(ref.name)
    changed = true
  }
  if (changed) emit()
}

/** Valores efectivos (última capa de cada nombre). */
export function getTokenValues(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const layers of tokens.values()) {
    const current = layers[layers.length - 1]
    if (current) out[current.name] = current.value
  }
  return out
}

/** Suscripción ante cambios del registro (devtools, UI, …). */
export function subscribeToTokens(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
