// Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
// SPDX-License-Identifier: Apache-2.0
// Licencia completa en LICENSE (Apache License 2.0).

/**
 * Apariencia abre con dos vistas (Temas / Extensiones). La de extensiones
 * reutiliza UN explorador compartido con la misma lógica interna que el de
 * temas: búsqueda, filtros, orden y grilla de tarjetas.
 */

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const src = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

const APPEARANCE = 'src/renderer/src/features/settings/sections/AppearanceSection.tsx'
const BROWSER = 'src/renderer/src/features/settings/sections/ExtensionBrowser.tsx'
const CSS = 'src/renderer/src/features/settings/sections/ExtensionsSection/ExtensionsSection.module.css'

describe('tabs de Apariencia', () => {
  it('las vistas salen de un registry local, no de literales en el JSX', () => {
    const ui = src(APPEARANCE)
    expect(ui).toContain('const APPEARANCE_VIEWS')
    expect(ui).toContain("id: 'themes'")
    expect(ui).toContain("id: 'extensions'")
    expect(ui).toContain('<SegmentedTabs')
    expect(ui).toContain('APPEARANCE_VIEWS.map')
    expect(ui).toContain("view === 'extensions'")
    expect(ui).toContain('<ExtensionBrowser />')
    expect(ui).toContain('view === \'extensions\' ? styles.sectionAuto')
    expect(ui).toContain('<ExtensionTools />')
    expect(ui).toContain('t(\'settings.nav.temasYExtensiones\')')
    expect(ui).not.toContain('<h3>{t(\'settings.nav.appearance\')}</h3>')
  })

  it('usa el explorador compartido en vez de meter la sección completa', () => {
    const ui = src(APPEARANCE)
    expect(ui).toContain("import { ExtensionBrowser } from './ExtensionBrowser'")
    expect(ui).not.toContain('<ExtensionsSection />')
  })

  it('el explorador compartido replica búsqueda, filtros y grilla', () => {
    const browser = src(BROWSER)
    for (const part of [
      'styles.searchInput', 'settings.extensiones.buscar',
      'openListMenu', 'appearance.filter.creator', 'appearance.filter.extension',
      'appearance.sort.label', 'styles.grid', '<ExtensionCard',
      'contributionsText(item.id, enabled)', '<ToggleSwitch',
      'settings.desactivar', 'registerInstalledExtension(entry)',
      'unregisterInstalledExtension(entry.id)'
    ]) {
      expect(browser, part).toContain(part)
    }
  })

  it('los estilos de las tarjetas son los mismos que los de temas', () => {
    const css = src(CSS)
    for (const cls of [
      'browser', 'browserCompact', 'searchWrap', 'searchInput', 'controlsRow', 'controlButton',
      'grid', 'card', 'cardActive', 'cardName', 'cardSource', 'contributions',
      'cardMeta', 'badge', 'author', 'resetBtn'
    ]) {
      expect(css, `.${cls}`).toContain(`.${cls}`)
    }
  })

  it('Instalar .sef está en el toolbar como Restaurar tema base, sin .vsix', () => {
    const browser = src(BROWSER)
    expect(browser).toContain('styles.resetBtn')
    expect(browser).toContain("t('settings.instalar.sef')")
    expect(browser).toContain('handleInstall')
    expect(browser).not.toContain('vsix')

    const preload = src('src/preload/index.ts')
    const shared = src('src/shared/extensions.ts')
    expect(preload).not.toContain('Vsix')
    expect(shared).not.toContain('vsix')
    for (const catalog of ['es', 'en']) {
      const raw = src(`src/shared/i18n/catalogs/${catalog}/settings.json`)
      expect(raw).not.toContain('settings.instalar.vsix')
    }
  })

  it('los textos nuevos están en ambos catálogos', () => {
    for (const catalog of ['es', 'en']) {
      const keys = JSON.parse(
        src(`src/shared/i18n/catalogs/${catalog}/settings.json`)
      ) as Record<string, string>
      for (const key of [
        'settings.nav.temas', 'settings.nav.extensions', 'settings.nav.temasYExtensiones',
        'settings.extensiones.buscar', 'settings.extensiones.buscar.aria',
        'settings.desactivar', 'settings.recargar.ok', 'settings.recargar.error'
      ]) {
        expect(keys[key], `${catalog}:${key}`).toBeTruthy()
      }
    }
  })
})
