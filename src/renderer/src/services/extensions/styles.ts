// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Registro genérico de <style> aportados por tipos de extensión.
 *
 * Cada tipo declara su hoja con un id y un orden; el core NO conoce tipos:
 * `prepareContributionStyles()` los crea a todos en orden antes del primer
 * paint. El cascade es determinista sin hardcodear en `main.tsx` quién va
 * antes de quién, y un tipo nuevo sólo agrega su declaración.
 */

export interface ContributionStyleDeclaration {
  /** Id del <style> (único por tipo). */
  id: string
  /** Orden en el cascade; menor = antes. */
  order: number
}

const declarations = new Map<string, ContributionStyleDeclaration>()
const elements = new Map<string, HTMLStyleElement>()

/** Declara una hoja. Idempotente: redeclarar el mismo id actualiza su orden. */
export function registerContributionStyle(declaration: ContributionStyleDeclaration): void {
  declarations.set(declaration.id, declaration)
}

/**
 * Devuelve el <style> de un tipo, creándolo si hace falta (sin insertarlo).
 * Seguro en SSR/tests sin DOM: devuelve `null` en ese caso.
 */
export function getContributionStyleEl(id: string): HTMLStyleElement | null {
  if (typeof document === 'undefined') return null

  const cached = elements.get(id)
  if (cached) return cached

  // `tagName` en vez de `instanceof HTMLStyleElement`: algunos entornos de
  // test montan un `document` mock sin el constructor global.
  const existing = document.getElementById(id)
  if (existing && existing.tagName === 'STYLE') {
    elements.set(id, existing as HTMLStyleElement)
    return existing as HTMLStyleElement
  }

  const el = document.createElement('style')
  el.id = id
  elements.set(id, el)
  return el
}

/**
 * Inserta todas las hojas registradas, ordenadas, antes del primer paint.
 * Si otro módulo insertó una hoja antes, la reposiciona para respetar `order`.
 */
export function prepareContributionStyles(): void {
  if (typeof document === 'undefined') return

  const ordered = [...declarations.values()].sort((a, b) => a.order - b.order)
  const created: HTMLStyleElement[] = []

  for (const declaration of ordered) {
    const el = getContributionStyleEl(declaration.id)
    if (!el) continue
    if (!el.isConnected) document.head.appendChild(el)
    created.push(el)
  }

  for (let i = 1; i < created.length; i++) {
    const previous = created[i - 1]
    const current = created[i]
    if (previous.nextElementSibling !== current) previous.after(current)
  }
}

/** Sólo tests: limpia el registry sin tocar el DOM real. */
export function resetContributionStyles(): void {
  declarations.clear()
  elements.clear()
}
