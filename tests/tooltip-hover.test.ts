// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Tooltip del cascarón: si el puntero está ENCIMA, el tooltip se queda quieto.
 * El contenido es para leer: si el puntero entra, no se oculta solo.
 */

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

const HOST = 'src/renderer/src/services/tooltips/TooltipHost.tsx'
const INDEX = 'src/renderer/src/services/tooltips/index.ts'

describe('tooltip: quieto bajo el puntero', () => {
  const src = read(HOST)

  it('el hide normal NO oculta si el puntero está encima', () => {
    expect(src).toContain('hoveredRef.current = true')
    expect(src).toContain('if (hoveredRef.current) return')
  })

  it('entrar al tooltip cancela el timer de ocultar', () => {
    expect(src).toContain('onPointerEnter')
    expect(src).toContain('clearHideTimer()')
  })

  it('salir del tooltip lo oculta', () => {
    expect(src).toContain('onPointerLeave')
  })

  it('hay un hide forzado para scroll/click', () => {
    expect(src).toContain('HIDE_FORCE_EVENT')
    expect(src).toContain("window.addEventListener('scroll', onScroll, true)")
  })

  it('scrollear DENTRO del tooltip no lo mata', () => {
    // El scroll no burbujea: el listener va en capture, así que sin mirar el
    // target el scroll interno del tooltip lo mataba.
    expect(src).toContain('ref.current?.contains(target)')
  })

  it('la rueda sobre el tooltip no scrollea el editor', () => {
    expect(src).toContain("addEventListener('wheel'")
    expect(src).toContain('event.stopPropagation()')
  })

  it('el tooltip se pone AL LADO del puntero, no debajo', () => {
    expect(src).toContain('tooltip.clientX + gap')
    expect(src).toContain('tooltip.clientY + gap')
  })

  it('el cascarón no trae pipeline de markdown en el tooltip', () => {
    expect(src).not.toContain('@features/chat')
    expect(src).not.toContain('Markdown')
  })

  it('la API pública expone show/hide/force-hide', () => {
    const api = read(INDEX)
    expect(api).toContain('showTooltip')
    expect(api).toContain('hideTooltip')
    expect(api).toContain('hideTooltipForce')
  })
})
