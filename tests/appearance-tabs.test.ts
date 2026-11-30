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
const BROWSER_DIR = 'src/renderer/src/features/settings/sections/ExtensionBrowser'
const browserSource = (file: string): string => src(`${BROWSER_DIR}/${file}`)
const CSS = 'src/renderer/src/features/settings/sections/ExtensionsSection/ExtensionsSection.module.css'
const EXPLORER_CSS = 'src/renderer/src/features/settings/sections/Explorer/Explorer.module.css'
const PILL_CSS = 'src/renderer/src/components/ui/PillButton/PillButton.module.css'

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
    expect(ui).toContain('t(\'settings.nav.temasYExtensiones\')')
    expect(ui).not.toContain('<h3>{t(\'settings.nav.appearance\')}</h3>')
  })

  it('Apariencia solo elige entre los dos exploradores modulares', () => {
    const ui = src(APPEARANCE)
    expect(ui).toContain("import { ThemeBrowser } from './ThemeBrowser'")
    expect(ui).toContain('<ThemeBrowser />')
    expect(ui).toContain('<ExtensionBrowser />')
    expect(ui).not.toContain('ExplorerShell')
    expect(ui).not.toContain('defaultTheme')
    const module = src('src/renderer/src/features/settings/sections/ThemeBrowser/index.ts')
    expect(module).toContain('useThemeBrowser')
    expect(module).toContain('ThemeCard')
  })

  it('usa el explorador compartido en vez de meter la sección completa', () => {
    const ui = src(APPEARANCE)
    expect(ui).toContain("import { ExtensionBrowser } from './ExtensionBrowser'")
    expect(ui).not.toContain('<ExtensionsSection />')
  })

  it('el explorador compartido replica búsqueda, filtros y grilla', () => {
    const browser = [
      browserSource('ExtensionBrowser.tsx'),
      src(EXPLORER_CSS),
      browserSource('ExtensionCard.tsx'),
      browserSource('helpers.ts'),
      browserSource('useExtensionBrowser.ts')
    ].join('\n')
    for (const part of [
      'searchInput', 'settings.extensiones.buscar',
      'ExplorerShell', 'FilterButton', 'showBelow', 'appearance.filter.creator',
      'appearance.sort.label', 'styles.grid', '<ExtensionCard',
      'contributionsText(', '<ToggleSwitch',
      'settings.desactivar', 'registerInstalledExtension(entry)',
      'unregisterInstalledExtension(entry.id)'
    ]) {
      expect(browser, part).toContain(part)
    }
  })

  it('Temas filtra por modo reutilizando las etiquetas claro/oscuro de la card', () => {
    const ui = src('src/renderer/src/features/settings/sections/ThemeBrowser/useThemeBrowser.ts')
    const mode = src('src/renderer/src/features/settings/sections/ThemeBrowser/themeMode.ts')
    for (const part of [
      "t('appearance.filter.mode')", 'THEME_MODES.map', 'themeModeLabel(',
      'theme.type !== mode', 'setMode('
    ]) {
      expect(ui, part).toContain(part)
    }
    expect(ui).not.toContain("t('appearance.theme.light')")
    expect(mode).toContain("light: 'appearance.theme.light'")
    expect(mode).toContain("dark: 'appearance.theme.dark'")
    for (const catalog of ['es', 'en']) {
      const raw = src(`src/shared/i18n/catalogs/${catalog}/appearance.json`)
      expect(raw).toContain('appearance.filter.mode')
    }
  })

  it('los estilos de las tarjetas son los mismos que los de temas', () => {
    const css = src(CSS) + src(EXPLORER_CSS) + src(PILL_CSS)
    for (const cls of [
      'browser', 'browserCompact', 'searchWrap', 'searchInput', 'controlsRow',
      'grid', 'card', 'cardName', 'cardMeta', 'button', 'primary', 'danger'
    ]) {
      expect(css, `.${cls}`).toContain(`.${cls}`)
    }
  })

  it('Instalar .sef está en el toolbar como Restaurar tema base, sin .vsix', () => {
    const toolbar = browserSource('ExtensionBrowser.tsx')
    expect(toolbar).toContain('PillButton')
    expect(toolbar).toContain("t('settings.instalar.sef')")
    expect(toolbar).toContain('handleInstall')
    expect(toolbar).not.toContain('vsix')
    expect(browserSource('useExtensionBrowser.ts')).toContain('handleInstall')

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

