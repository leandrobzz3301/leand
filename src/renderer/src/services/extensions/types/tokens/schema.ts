// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Tipo 'tokens' — contrato declarativo de design tokens.
 *
 * El shell NO conoce tokens de ninguna extensión: publica un mecanismo por el
 * cual cualquier paquete aporta custom properties al cascade. Es el análogo
 * declarativo a `contributes.themes`, pero para la capa estructural
 * (espaciado, tipografía, z-index, sombras) que históricamente vivía hardcodeada
 * en `tokens.css` del producto.
 *
 * Un token es DATA: nombre CSS, valor y tipo semántico opcional. Los temas
 * pueden overridear cualquier token con un mapa `tokens` en theme.json; el
 * valor del tema gana porque su <style> se emite después del de extensiones.
 */

/** Custom property CSS: `--foo`, `--bar`, … */
export const TOKEN_NAME_RE = /^--[a-z][a-z0-9-]*$/i

/** Tipos semánticos: hoy sólo documentan; el validador de valor es común. */
export const TOKEN_TYPES = ['color', 'dimension', 'number', 'string', 'shadow'] as const
export type TokenType = (typeof TOKEN_TYPES)[number]

export interface TokenContribution {
  /** Nombre de la custom property (debe empezar con `--`). */
  name: string
  /** Valor CSS. Puede referenciar otros tokens con `var(--otro)`. */
  value: string
  /** Pista semántica para herramientas/documentación. */
  type?: TokenType
  /**
   * Permite reemplazar un token ya publicado por otra extensión. Sin esto,
   * el primero registrado gana y el conflicto se reporta por consola.
   */
  overrides?: boolean
}

const MAX_VALUE_LENGTH = 512

/** Rechaza css capaz de salir de una declaración de custom property. */
const UNSAFE_VALUE_RE = /[{};]|<\/style|@import|expression\s*\(|javascript:|url\s*\(/i

/**
 * Normaliza un valor de token a string CSS, o `null` si no es seguro.
 * Acepta números finitos (útil para z-index / opacity).
 */
export function normalizeTokenValue(value: unknown): string | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : null
  }
  if (typeof value !== 'string') return null
  const clean = value.trim().replace(/[\r\n\t]+/g, ' ')
  if (!clean || clean.length > MAX_VALUE_LENGTH) return null
  if (UNSAFE_VALUE_RE.test(clean)) return null
  return clean
}

/** Parsea `contributes.tokens[]` del manifest. Entradas rotas se descartan. */
export function parseTokenContributions(raw: unknown): TokenContribution[] | null {
  if (!Array.isArray(raw)) return null
  const out: TokenContribution[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const entry = item as Partial<TokenContribution>
    if (typeof entry.name !== 'string' || !TOKEN_NAME_RE.test(entry.name)) {
      console.warn('[extensions/tokens] nombre inválido (debe ser --kebab-case):', entry.name)
      continue
    }
    const value = normalizeTokenValue(entry.value)
    if (value === null) {
      console.warn(`[extensions/tokens] valor inválido para "${entry.name}":`, entry.value)
      continue
    }
    out.push({
      name: entry.name,
      value,
      type: TOKEN_TYPES.includes(entry.type as TokenType) ? (entry.type as TokenType) : undefined,
      overrides: entry.overrides === true
    })
  }
  return out.length > 0 ? out : null
}

/**
 * Mapa `tokens` de un theme.json: override de valores ya declarados por
 * extensiones. Devuelve `undefined` si el tema no aporta ninguno.
 */
export function normalizeThemeTokens(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const out: Record<string, string> = {}
  for (const [name, rawValue] of Object.entries(raw as Record<string, unknown>)) {
    if (!TOKEN_NAME_RE.test(name)) {
      console.warn('[extensions/themes] token con nombre inválido:', name)
      continue
    }
    const value = normalizeTokenValue(rawValue)
    if (value === null) {
      console.warn(`[extensions/themes] valor inválido para token "${name}":`, rawValue)
      continue
    }
    out[name] = value
  }
  return Object.keys(out).length > 0 ? out : undefined
}
